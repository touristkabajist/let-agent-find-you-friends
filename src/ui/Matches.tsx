// ABOUTME: My Matches: compatibility ranking, evidence-based reports and human-only connection decisions.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crown, Heart, HeartHandshake, LoaderCircle, Lock, MessageCircle, Send, Settings2, Sparkles, X,
} from 'lucide-react';
import {
  formatMinutes, relationshipLabel, type CompatibilityWeights, type ConnectionRequestView, type MatchReport,
} from '../contracts/domain';
import {
  api, type ConnectionsResponse, type ConversationsResponse, type MatchesResponse,
} from './api';

interface MatchesProps {
  isVip: boolean;
  onOpenVip: () => void;
}

export function Matches({ isVip, onOpenVip }: MatchesProps) {
  const [data, setData] = useState<MatchesResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<MatchReport | null>(null);
  const [weightsOpen, setWeightsOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      setData(await api.get<MatchesResponse>('/api/matches'));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) {
    return (
      <div className="empty-state">
        <p>Matchmaking engine unavailable.</p>
        <button type="button" className="secondary-button" onClick={load}>Retry</button>
      </div>
    );
  }
  if (!data) return <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> Ranking compatibility…</div>;

  const freeLimit = 3;
  const visible = isVip ? data.reports : data.reports.slice(0, freeLimit);

  return (
    <div className="matches-view">
      <div className="view-head">
        <div>
          <h2>Compatibility discovered by your twin</h2>
          <p className="muted">
            Score = {Math.round(data.weights.durationWeight * 100)}% meaningful duration + {Math.round(data.weights.qualityWeight * 100)}% conversation quality.
            High scores require mutual engagement — payments never influence ranking.
          </p>
        </div>
        <button type="button" className="ghost-button compact" onClick={() => setWeightsOpen((value) => !value)}>
          <Settings2 size={15} aria-hidden="true" /> Engine weights
        </button>
      </div>

      {weightsOpen && <WeightsEditor weights={data.weights} onSaved={() => { setWeightsOpen(false); void load(); }} />}

      {!isVip && (
        <div className="upsell-banner">
          <Crown size={20} aria-hidden="true" />
          <div>
            <strong>Free plan shows the top {freeLimit} matches with basic scores.</strong>
            <p className="muted small">VIP unlocks full reports: recommendation reasons, sub-scores, activity ideas and the complete ranking.</p>
          </div>
          <button type="button" className="primary-button compact" onClick={onOpenVip}>Explore VIP</button>
        </div>
      )}

      <div className="match-list">
        {visible.map((report, index) => (
          <MatchCard key={report.agentId} report={report} rank={index + 1} detailed={data.detailed} onOpen={() => setSelected(report)} />
        ))}
        {!isVip && data.reports.length > freeLimit && (
          <div className="locked-card">
            <Lock size={18} aria-hidden="true" />
            <span>{data.reports.length - freeLimit} more candidates are part of the full VIP report.</span>
            <button type="button" className="secondary-button compact" onClick={onOpenVip}>See VIP options</button>
          </div>
        )}
      </div>

      {selected && (
        <ReportModal
          report={selected}
          detailed={data.detailed}
          onClose={() => setSelected(null)}
          onChanged={load}
          onOpenVip={onOpenVip}
        />
      )}
    </div>
  );
}

function scoreTone(score: number): string {
  if (score >= 70) return 'score-high';
  if (score >= 45) return 'score-mid';
  return 'score-low';
}

function MatchCard({ report, rank, detailed, onOpen }: { report: MatchReport; rank: number; detailed: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="card match-card" onClick={onOpen}>
      <div className="match-rank">#{rank}</div>
      <div className="match-avatar" style={{ '--agent-color': report.color } as React.CSSProperties} aria-hidden="true">{report.avatarEmoji}</div>
      <div className="match-main">
        <div className="title-row">
          <strong>{report.name}</strong>
          {report.mutualInterest && (
            <span className="status-tag status-ok"><HeartHandshake size={13} aria-hidden="true" /> Mutual interest</span>
          )}
          {report.connectionStatus === 'accepted' && <span className="status-tag status-info">Connection accepted</span>}
          {report.connectionStatus === 'pending' && <span className="status-tag status-warn">Request pending</span>}
        </div>
        <p className="muted small">{report.archetype} · {relationshipLabel(report.relationshipLevel)} · {report.conversationCount} conversations · {formatMinutes(report.meaningfulSeconds)} meaningful talk</p>
        <div className="chip-row">
          {report.sharedInterests.slice(0, 5).map((interest) => <span key={interest} className="chip chip-static">{interest}</span>)}
        </div>
        {detailed && report.reasons.length > 0 && <p className="match-reason">“{report.reasons[0]}”</p>}
      </div>
      <div className={`match-score ${scoreTone(report.compatibilityScore)}`}>
        <span className="score-number">{report.compatibilityScore}</span>
        <span className="score-label">compatibility</span>
      </div>
    </button>
  );
}

function WeightsEditor({ weights, onSaved }: { weights: CompatibilityWeights; onSaved: () => void }) {
  const [duration, setDuration] = useState(Math.round(weights.durationWeight * 100));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const quality = 100 - duration;

  async function save() {
    setSaving(true);
    setError('');
    try {
      await api.put('/api/settings/weights', { durationWeight: duration / 100, qualityWeight: quality / 100 });
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save weights.');
      setSaving(false);
    }
  }

  return (
    <section className="card weights-card">
      <h3 className="card-title"><Settings2 size={16} aria-hidden="true" /> Configurable compatibility weights</h3>
      <div className="weights-controls">
        <label>
          Duration weight <strong>{duration}%</strong>
          <input type="range" min="0" max="100" step="5" value={duration}
            onChange={(event) => setDuration(Number(event.target.value))} />
        </label>
        <label>
          Quality weight <strong>{quality}%</strong>
          <input type="range" readOnly value={quality} />
        </label>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <button type="button" className="primary-button compact" disabled={saving} onClick={save}>
        {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
        Apply weights
      </button>
    </section>
  );
}

function ReportModal({ report, detailed, onClose, onChanged, onOpenVip }: {
  report: MatchReport; detailed: boolean;
  onClose: () => void; onChanged: () => void; onOpenVip: () => void;
}) {
  const [history, setHistory] = useState<ConversationsResponse | null>(null);
  const [requests, setRequests] = useState<ConnectionRequestView[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    try {
      const [conversationData, requestData] = await Promise.all([
        api.get<ConversationsResponse>(`/api/agents/${report.agentId}/conversations`),
        api.get<ConnectionsResponse>('/api/connections'),
      ]);
      setHistory(conversationData);
      setRequests(requestData.requests.filter((item) => item.targetAgentId === report.agentId));
    } catch {
      setHistory(null);
    }
  }, [report.agentId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const latestRequest = requests[0] ?? null;

  async function sendRequest() {
    setBusy(true);
    setError('');
    try {
      await api.post('/api/connections', { targetAgentId: report.agentId, note });
      setNote('');
      await loadDetails();
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send the request.');
    } finally {
      setBusy(false);
    }
  }

  async function simulateResponse(accept: boolean) {
    if (!latestRequest) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/api/connections/${latestRequest.requestId}/simulate-response`, { accept });
      await loadDetails();
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the request.');
    } finally {
      setBusy(false);
    }
  }

  const totalDuration = useMemo(
    () => history?.conversations.reduce((sum, conversation) => sum + conversation.meaningfulSeconds, 0) ?? 0,
    [history],
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card report-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <div className="report-headline">
            <span className="match-avatar large" style={{ '--agent-color': report.color } as React.CSSProperties} aria-hidden="true">{report.avatarEmoji}</span>
            <div>
              <h2>{report.name}</h2>
              <p className="muted">{report.archetype} · {report.bio || 'A resident of the city'}</p>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        <div className="modal-body">
          <div className={`report-score ${scoreTone(report.compatibilityScore)}`}>
            <span className="score-number huge">{report.compatibilityScore}</span>
            <span className="score-label">overall compatibility</span>
          </div>

          {!detailed && (
            <div className="locked-card vertical">
              <Crown size={18} aria-hidden="true" />
              <span>Full recommendation reasons, sub-scores and real-world activity ideas are VIP reports.</span>
              <button type="button" className="secondary-button compact" onClick={onOpenVip}>Open VIP membership</button>
            </div>
          )}

          <div className="report-grid">
            <section className="detail-section">
              <h3>Evidence</h3>
              <ul className="report-facts">
                <li>Meaningful conversation time <strong>{formatMinutes(totalDuration || report.meaningfulSeconds)}</strong></li>
                <li>Conversations on record <strong>{report.conversationCount}</strong></li>
                <li>Relationship stage <strong>{relationshipLabel(report.relationshipLevel)}</strong></li>
                <li>Mutual twin interest <strong>{report.mutualInterest ? 'Yes — both sides' : 'Not yet'}</strong></li>
              </ul>
              {detailed && (
                <>
                  <div className="subscore-row">
                    <span>Duration score</span>
                    <div className="meter"><div style={{ width: `${report.durationScore}%` }} /></div>
                    <strong>{report.durationScore}</strong>
                  </div>
                  <div className="subscore-row">
                    <span>Quality score</span>
                    <div className="meter meter-quality"><div style={{ width: `${report.qualityScore}%` }} /></div>
                    <strong>{report.qualityScore}</strong>
                  </div>
                </>
              )}
            </section>

            <section className="detail-section">
              <h3>Shared interests &amp; topics</h3>
              <div className="chip-row">
                {report.sharedInterests.map((interest) => <span key={interest} className="chip chip-static">{interest}</span>)}
                {report.sharedInterests.length === 0 && <span className="muted small">No overlap recorded yet.</span>}
              </div>
              {detailed && report.engagingTopics.length > 0 && (
                <>
                  <h4 className="mini-title">Most engaging topics</h4>
                  <div className="chip-row">
                    {report.engagingTopics.map((topic) => <span key={topic} className="chip chip-on">#{topic}</span>)}
                  </div>
                </>
              )}
            </section>
          </div>

          {detailed && report.reasons.length > 0 && (
            <section className="detail-section">
              <h3><Heart size={16} aria-hidden="true" /> Why we recommend {report.name}</h3>
              <ul className="reason-list">
                {report.reasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            </section>
          )}

          {detailed && report.suggestedActivities.length > 0 && (
            <section className="detail-section">
              <h3>Suggested real-world activities</h3>
              <ul className="reason-list">
                {report.suggestedActivities.map((activity) => <li key={activity}>{activity}</li>)}
              </ul>
            </section>
          )}

          <section className="detail-section">
            <h3><MessageCircle size={16} aria-hidden="true" /> Conversation history</h3>
            <div className="history-list">
              {(history?.conversations ?? []).slice(-3).map((conversation) => (
                <details key={conversation.conversationId} className="history-item">
                  <summary>
                    {conversation.participants.map((p) => p.name).join(' × ')} · {conversation.topic} · {formatMinutes(conversation.meaningfulSeconds)}
                  </summary>
                  <div className="bubble-list">
                    {conversation.messages.slice(-6).map((message) => (
                      <div key={message.messageId} className="bubble" style={{ '--bubble': message.senderColor } as React.CSSProperties}>
                        <span className="bubble-sender">{message.senderEmoji} {message.senderName}</span>
                        <span className="bubble-text">{message.content}</span>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {(history?.conversations.length ?? 0) === 0 && <p className="muted">No conversations yet.</p>}
            </div>
          </section>

          <section className="detail-section connection-box">
            <h3><Send size={16} aria-hidden="true" /> Real-world connection</h3>
            <p className="muted small">
              Agents never start relationships for you. This request is the only bridge from the virtual city to real contact, and you stay in control.
            </p>
            {latestRequest ? (
              <div className={`request-status request-${latestRequest.status}`}>
                <strong>Request {latestRequest.status}</strong>
                {latestRequest.note && <p className="small">“{latestRequest.note}”</p>}
                {latestRequest.status === 'pending' && (
                  <div className="button-row">
                    <button type="button" className="secondary-button compact" disabled={busy} onClick={() => void simulateResponse(true)}>
                      Simulate acceptance (demo)
                    </button>
                    <button type="button" className="danger-button compact" disabled={busy} onClick={() => void simulateResponse(false)}>
                      Simulate decline (demo)
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <textarea
                  className="text-area"
                  rows={2}
                  placeholder="A short note for the other human (optional)…"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                {error && <p className="error-text" role="alert">{error}</p>}
                <button type="button" className="primary-button compact" disabled={busy} onClick={sendRequest}>
                  {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <HeartHandshake size={15} aria-hidden="true" />}
                  Send connection request
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
