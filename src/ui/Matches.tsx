// ABOUTME: My Matches: five-dimension DKG compatibility ranking, evidence-based
// reports and human-only connection decisions.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen, Crown, Heart, HeartHandshake, LoaderCircle, Lock, MessageCircle, Network, Send, Settings2, Sparkles, X,
} from 'lucide-react';
import {
  type ConnectionRequestView, type DynamicWeights, type MatchReport,
} from '../contracts/domain';
import type { DynamicComponentScore } from '../contracts/knowledge-graph';
import type { DisciplineView } from '../contracts/library';
import {
  api, type ConnectionsResponse, type ConversationsResponse, type MatchesResponse, type TaxonomyResponse,
} from './api';
import { useI18n } from './i18n';

interface MatchesProps {
  isVip: boolean;
  onOpenVip: () => void;
}

const WEIGHT_FIELDS = [
  { key: 'readingWeight', labelKey: 'matches.readingWeight' },
  { key: 'knowledgeStructureWeight', labelKey: 'matches.knowledgeStructureWeight' },
  { key: 'cognitiveWeight', labelKey: 'matches.cognitiveWeight' },
  { key: 'conversationWeight', labelKey: 'matches.conversationWeight' },
  { key: 'sharedInterestsWeight', labelKey: 'matches.sharedInterestsWeight' },
] as const;

type WeightKey = (typeof WEIGHT_FIELDS)[number]['key'];

export function Matches({ isVip, onOpenVip }: MatchesProps) {
  const { t } = useI18n();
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
        <p>{t('matches.engineFailed')}</p>
        <button type="button" className="secondary-button" onClick={load}>{t('common.retry')}</button>
      </div>
    );
  }
  if (!data) return <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> {t('matches.ranking')}</div>;

  const freeLimit = 3;
  const visible = isVip ? data.reports : data.reports.slice(0, freeLimit);
  const weightPct = (key: WeightKey): number => Math.round(data.weights[key] * 100);

  return (
    <div className="matches-view">
      <div className="view-head">
        <div>
          <h2>{t('matches.title')}</h2>
          <p className="muted">
            {t('matches.formula', {
              r: weightPct('readingWeight'),
              k: weightPct('knowledgeStructureWeight'),
              c: weightPct('cognitiveWeight'),
              q: weightPct('conversationWeight'),
              i: weightPct('sharedInterestsWeight'),
            })}
          </p>
        </div>
        <button type="button" className="ghost-button compact" onClick={() => setWeightsOpen((value) => !value)}>
          <Settings2 size={15} aria-hidden="true" /> {t('matches.weightsButton')}
        </button>
      </div>

      {weightsOpen && <WeightsEditor weights={data.weights} onSaved={() => { setWeightsOpen(false); void load(); }} />}

      {!data.knowledgeMatchingEnabled && (
        <div className="upsell-banner">
          <Network size={20} aria-hidden="true" />
          <div>
            <strong>{t('matches.knowledgeOffNote')}</strong>
          </div>
        </div>
      )}

      {!isVip && (
        <div className="upsell-banner">
          <Crown size={20} aria-hidden="true" />
          <div>
            <strong>{t('matches.freeBanner', { n: freeLimit })}</strong>
            <p className="muted small">{t('matches.freeBannerBody')}</p>
          </div>
          <button type="button" className="primary-button compact" onClick={onOpenVip}>{t('matches.exploreVip')}</button>
        </div>
      )}

      <div className="match-list">
        {visible.map((report, index) => (
          <MatchCard key={report.agentId} report={report} rank={index + 1} detailed={data.detailed} onOpen={() => setSelected(report)} />
        ))}
        {!isVip && data.reports.length > freeLimit && (
          <div className="locked-card">
            <Lock size={18} aria-hidden="true" />
            <span>{t('matches.locked', { n: data.reports.length - freeLimit })}</span>
            <button type="button" className="secondary-button compact" onClick={onOpenVip}>{t('matches.seeVip')}</button>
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

function DynamicBreakdown({ report }: { report: MatchReport }) {
  const { t, enumLabel } = useI18n();
  const dynamic = report.dynamic;
  if (!dynamic) return null;

  const rows: Array<{ label: string; component: DynamicComponentScore }> = [
    { label: t('matches.componentReading'), component: dynamic.components.reading },
    { label: t('matches.componentKnowledgeStructure'), component: dynamic.components.knowledgeStructure },
    { label: t('matches.componentCognitive'), component: dynamic.components.cognitive },
    { label: t('matches.componentConversation'), component: dynamic.components.conversation },
    { label: t('matches.componentSharedInterests'), component: dynamic.components.sharedInterests },
  ];

  return (
    <section className="detail-section">
      <h3><Network size={16} aria-hidden="true" /> {t('matches.breakdownTitle')}</h3>
      {!dynamic.knowledgeDimensionsActive && (
        <p className="muted small">{t('matches.knowledgeOffNote')}</p>
      )}
      <div className="match-type-row">
        <span className="status-tag status-info">{t('matches.matchTypeLabel')}: {enumLabel('matchType', dynamic.matchType)}</span>
        <span className="muted small">{t('matches.similarityScore')} <strong>{dynamic.similarityScore}</strong></span>
        <span className="muted small">{t('matches.complementarityScore')} <strong>{dynamic.complementarityScore}</strong></span>
      </div>
      {rows.map(({ label, component }) => (
        <div key={label} className="subscore-row" title={component.hasEvidence ? undefined : t('matches.noEvidence')}>
          <span>{label}</span>
          {component.hasEvidence ? (
            <>
              <div className="meter"><div style={{ width: `${component.score}%` }} /></div>
              <strong>{component.score}</strong>
            </>
          ) : (
            <em className="muted small">{t('matches.noEvidence')}</em>
          )}
        </div>
      ))}
      <p className="muted small">{t('matches.experimentalNote')}</p>
    </section>
  );
}

function KnowledgeSection({ report }: { report: MatchReport }) {
  const { t, disciplineName } = useI18n();
  const [taxonomy, setTaxonomy] = useState<DisciplineView[]>([]);
  const knowledge = report.knowledge;

  useEffect(() => {
    if (!knowledge) return;
    api.get<TaxonomyResponse>('/api/library/taxonomy')
      .then((response) => setTaxonomy(response.taxonomy))
      .catch(() => setTaxonomy([]));
  }, [knowledge]);

  if (!knowledge) return null;
  const nameFor = (id: string) => {
    const match = taxonomy.find((item) => item.disciplineId === id);
    return match ? disciplineName(match) : id;
  };
  const hasEvidence = knowledge.shelfSizeA + knowledge.shelfSizeB > 0 || knowledge.discussionCount > 0;

  return (
    <section className="detail-section knowledge-section">
      <h3><BookOpen size={16} aria-hidden="true" /> {t('library.knowledgeTitle')}</h3>
      {!hasEvidence ? (
        <p className="muted small">{t('library.noKnowledge')}</p>
      ) : (
        <>
          <div className={`report-score knowledge-score ${scoreTone(knowledge.knowledgeScore)}`}>
            <span className="score-number">{knowledge.knowledgeScore}</span>
            <span className="score-label">{t('library.knowledgeScore')}</span>
          </div>
          <p className="muted small">{t('library.knowledgeIndependent')}</p>
          <ul className="report-facts">
            <li>{t('library.sharedBooks')} <strong>{knowledge.sharedBookIds.length}</strong></li>
            <li>{t('library.discussionDepth')} <strong>{Math.round(knowledge.discussionDepth * 100)}/100</strong></li>
            <li>{t('library.openness')} <strong>{Math.round(knowledge.opennessScore * 100)}/100</strong></li>
          </ul>
          {knowledge.sharedDisciplineIds.length > 0 && (
            <>
              <h4 className="mini-title">{t('library.sharedDisciplines')}</h4>
              <div className="chip-row">
                {knowledge.sharedDisciplineIds.map((id) => <span key={id} className="chip chip-static">{nameFor(id)}</span>)}
              </div>
            </>
          )}
          {knowledge.complementaryDisciplineIds.length > 0 && (
            <>
              <h4 className="mini-title">{t('library.complementary')}</h4>
              <div className="chip-row">
                {knowledge.complementaryDisciplineIds.map((id) => <span key={id} className="chip">{nameFor(id)}</span>)}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

function MatchCard({ report, rank, detailed, onOpen }: { report: MatchReport; rank: number; detailed: boolean; onOpen: () => void }) {
  const { t, relationship, archetypeLabel, agentName, reasonText, interestLabel, duration, enumLabel } = useI18n();
  return (
    <button type="button" className="card match-card" onClick={onOpen}>
      <div className="match-rank">#{rank}</div>
      <div className="match-avatar" style={{ '--agent-color': report.color } as React.CSSProperties} aria-hidden="true">{report.avatarEmoji}</div>
      <div className="match-main">
        <div className="title-row">
          <strong>{agentName(report.name)}</strong>
          {detailed && report.dynamic && (
            <span className="status-tag status-info">{enumLabel('matchType', report.dynamic.matchType)}</span>
          )}
          {report.mutualInterest && (
            <span className="status-tag status-ok"><HeartHandshake size={13} aria-hidden="true" /> {t('matches.mutualInterest')}</span>
          )}
          {report.connectionStatus === 'accepted' && <span className="status-tag status-info">{t('matches.connectionAccepted')}</span>}
          {report.connectionStatus === 'pending' && <span className="status-tag status-warn">{t('matches.requestPending')}</span>}
        </div>
        <p className="muted small">{t('matches.cardMeta', {
          archetype: archetypeLabel(report.archetype),
          relationship: relationship(report.relationshipLevel),
          n: report.conversationCount,
          duration: duration(report.meaningfulSeconds),
        })}</p>
        <div className="chip-row">
          {report.sharedInterests.slice(0, 5).map((interest) => <span key={interest} className="chip chip-static">{interestLabel(interest)}</span>)}
        </div>
        {detailed && report.reasons.length > 0 && <p className="match-reason">“{reasonText(report.reasons[0])}”</p>}
      </div>
      <div className={`match-score ${scoreTone(report.compatibilityScore)}`}>
        <span className="score-number">{report.compatibilityScore}</span>
        <span className="score-label">{t('matches.compatibility')}</span>
      </div>
    </button>
  );
}

function WeightsEditor({ weights, onSaved }: { weights: DynamicWeights; onSaved: () => void }) {
  const { t } = useI18n();
  const [percent, setPercent] = useState<Record<WeightKey, number>>(() => {
    const initial = {} as Record<WeightKey, number>;
    for (const field of WEIGHT_FIELDS) initial[field.key] = Math.round(weights[field.key] * 100);
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const total = WEIGHT_FIELDS.reduce((sum, field) => sum + percent[field.key], 0);

  async function save() {
    if (total === 0) {
      setError(t('matches.weightsSumError'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {} as DynamicWeights;
      for (const field of WEIGHT_FIELDS) payload[field.key] = percent[field.key] / total;
      await api.put('/api/settings/weights', payload);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('matches.weightsFailed'));
      setSaving(false);
    }
  }

  return (
    <section className="card weights-card">
      <h3 className="card-title"><Settings2 size={16} aria-hidden="true" /> {t('matches.weightsTitle')}</h3>
      <div className="weights-controls">
        {WEIGHT_FIELDS.map((field) => (
          <label key={field.key}>
            {t(field.labelKey)} <strong>{percent[field.key]}%</strong>
            <input
              type="range" min="0" max="100" step="5"
              value={percent[field.key]}
              onChange={(event) => setPercent((current) => ({ ...current, [field.key]: Number(event.target.value) }))}
            />
          </label>
        ))}
      </div>
      <p className="muted small">{total}% — {total === 100 ? '✓' : t('matches.weightsSumError')}</p>
      {error && <p className="error-text" role="alert">{error}</p>}
      <button type="button" className="primary-button compact" disabled={saving || total === 0} onClick={save}>
        {saving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
        {t('matches.applyWeights')}
      </button>
    </section>
  );
}

function ReportModal({ report, detailed, onClose, onChanged, onOpenVip }: {
  report: MatchReport; detailed: boolean;
  onClose: () => void; onChanged: () => void; onOpenVip: () => void;
}) {
  const { t, relationship, archetypeLabel, interestLabel, agentName, topicLabel, reasonText, activityText, profileText, duration } = useI18n();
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
      setError(caught instanceof Error ? caught.message : t('matches.sendFailed'));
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
      setError(caught instanceof Error ? caught.message : t('matches.responseFailed'));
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
              <h2>{agentName(report.name)}</h2>
              <p className="muted">{archetypeLabel(report.archetype)} · {profileText(report.bio) || t('matches.residentFallback')}</p>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </header>

        <div className="modal-body">
          <div className={`report-score ${scoreTone(report.compatibilityScore)}`}>
            <span className="score-number huge">{report.compatibilityScore}</span>
            <span className="score-label">{t('matches.overallScore')}</span>
          </div>

          {!detailed && (
            <div className="locked-card vertical">
              <Crown size={18} aria-hidden="true" />
              <span>{t('matches.vipLocked')}</span>
              <button type="button" className="secondary-button compact" onClick={onOpenVip}>{t('matches.openVip')}</button>
            </div>
          )}

          {detailed && <DynamicBreakdown report={report} />}

          <div className="report-grid">
            <section className="detail-section">
              <h3>{t('matches.evidence')}</h3>
              <ul className="report-facts">
                <li>{t('matches.meaningfulTime')} <strong>{duration(totalDuration || report.meaningfulSeconds)}</strong></li>
                <li>{t('matches.conversationsRecord')} <strong>{report.conversationCount}</strong></li>
                <li>{t('matches.relationshipStage')} <strong>{relationship(report.relationshipLevel)}</strong></li>
                <li>{t('matches.mutualTwin')} <strong>{report.mutualInterest ? t('matches.mutualYes') : t('matches.mutualNo')}</strong></li>
              </ul>
              {detailed && (
                <>
                  <div className="subscore-row">
                    <span>{t('matches.durationScore')}</span>
                    <div className="meter"><div style={{ width: `${report.durationScore}%` }} /></div>
                    <strong>{report.durationScore}</strong>
                  </div>
                  <div className="subscore-row">
                    <span>{t('matches.qualityScore')}</span>
                    <div className="meter meter-quality"><div style={{ width: `${report.qualityScore}%` }} /></div>
                    <strong>{report.qualityScore}</strong>
                  </div>
                </>
              )}
            </section>

            <section className="detail-section">
              <h3>{t('matches.sharedTitle')}</h3>
              <div className="chip-row">
                {report.sharedInterests.map((interest) => <span key={interest} className="chip chip-static">{interestLabel(interest)}</span>)}
                {report.sharedInterests.length === 0 && <span className="muted small">{t('matches.noOverlap')}</span>}
              </div>
              {detailed && report.engagingTopics.length > 0 && (
                <>
                  <h4 className="mini-title">{t('matches.engagingTopics')}</h4>
                  <div className="chip-row">
                    {report.engagingTopics.map((topic) => <span key={topic} className="chip chip-on">#{topicLabel(topic)}</span>)}
                  </div>
                </>
              )}
            </section>
          </div>

          {detailed && report.reasons.length > 0 && (
            <section className="detail-section">
              <h3><Heart size={16} aria-hidden="true" /> {t('matches.whyTitle', { name: agentName(report.name) })}</h3>
              <ul className="reason-list">
                {report.reasons.map((reason) => <li key={reason}>{reasonText(reason)}</li>)}
              </ul>
            </section>
          )}

          {detailed && report.suggestedActivities.length > 0 && (
            <section className="detail-section">
              <h3>{t('matches.activitiesTitle')}</h3>
              <ul className="reason-list">
                {report.suggestedActivities.map((activity) => <li key={activity}>{activityText(activity)}</li>)}
              </ul>
            </section>
          )}

          {detailed && report.knowledge && <KnowledgeSection report={report} />}

          <section className="detail-section">
            <h3><MessageCircle size={16} aria-hidden="true" /> {t('matches.historyTitle')}</h3>
            <div className="history-list">
              {(history?.conversations ?? []).slice(-3).map((conversation) => (
                <details key={conversation.conversationId} className="history-item">
                  <summary>
                    {conversation.participants.map((p) => agentName(p.name)).join(' × ')} · {topicLabel(conversation.topic)} · {duration(conversation.meaningfulSeconds)}
                  </summary>
                  <div className="bubble-list">
                    {conversation.messages.slice(-6).map((message) => (
                      <div key={message.messageId} className="bubble" style={{ '--bubble': message.senderColor } as React.CSSProperties}>
                        <span className="bubble-sender">{message.senderEmoji} {agentName(message.senderName)}</span>
                        <span className="bubble-text">{message.content}</span>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {(history?.conversations.length ?? 0) === 0 && <p className="muted">{t('matches.noHistory')}</p>}
            </div>
          </section>

          <section className="detail-section connection-box">
            <h3><Send size={16} aria-hidden="true" /> {t('matches.connectionTitle')}</h3>
            <p className="muted small">{t('matches.connectionBody')}</p>
            {latestRequest ? (
              <div className={`request-status request-${latestRequest.status}`}>
                <strong>{t('matches.requestStatus', { status: latestRequest.status })}</strong>
                {latestRequest.note && <p className="small">“{latestRequest.note}”</p>}
                {latestRequest.status === 'pending' && (
                  <div className="button-row">
                    <button type="button" className="secondary-button compact" disabled={busy} onClick={() => void simulateResponse(true)}>
                      {t('matches.simulateAccept')}
                    </button>
                    <button type="button" className="danger-button compact" disabled={busy} onClick={() => void simulateResponse(false)}>
                      {t('matches.simulateDecline')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <textarea
                  className="text-area"
                  rows={2}
                  placeholder={t('matches.notePlaceholder')}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                {error && <p className="error-text" role="alert">{error}</p>}
                <button type="button" className="primary-button compact" disabled={busy} onClick={sendRequest}>
                  {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <HeartHandshake size={15} aria-hidden="true" />}
                  {t('matches.sendRequest')}
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
