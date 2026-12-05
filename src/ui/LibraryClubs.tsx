// ABOUTME: Reading clubs: organized reading events, book-based intellectual
// discussions (with cross-disciplinary perspectives) and agent recommendations.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, LoaderCircle, MessagesSquare, Send, Sparkles } from 'lucide-react';
import type {
  BookDiscussionView, BookRecommendationView, BookView, ReadingEventView,
} from '../contracts/library';
import type { AgentView, CityState } from '../contracts/domain';
import {
  api, type DiscussionsResponse, type BooksResponse, type MeResponse,
  type ReadingEventsResponse, type RecommendationsResponse,
} from './api';
import { useI18n } from './i18n';
import { BookCover } from './Library';

export function LibraryClubs() {
  const { t, enumLabel, bookTitle, readingEventTitle, readingEventDescription } = useI18n();
  const [events, setEvents] = useState<ReadingEventView[]>([]);
  const [discussions, setDiscussions] = useState<BookDiscussionView[]>([]);
  const [recommendations, setRecommendations] = useState<BookRecommendationView[]>([]);
  const [books, setBooks] = useState<BookView[]>([]);
  const [residents, setResidents] = useState<AgentView[]>([]);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [eventData, discussionData, recommendationData, bookData, city, meData] = await Promise.all([
        api.get<ReadingEventsResponse>('/api/library/events'),
        api.get<DiscussionsResponse>('/api/library/discussions'),
        api.get<RecommendationsResponse>('/api/library/recommendations'),
        api.get<BooksResponse>('/api/library/books'),
        api.get<CityState>('/api/city/state'),
        api.get<MeResponse>('/api/me'),
      ]);
      setEvents(eventData.events);
      setDiscussions(discussionData.discussions);
      setRecommendations(recommendationData.recommendations);
      setBooks(bookData.books);
      setResidents(city.agents.filter((agent) => !agent.isUser));
      setMe(meData);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      setNotice(success);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.adminActionFailed'));
    } finally {
      setBusy(false);
    }
  }

  const twinId = me?.agent?.agentId ?? '';
  const incoming = useMemo(
    () => recommendations.filter((item) => item.toAgent === twinId),
    [recommendations, twinId],
  );
  const outgoing = useMemo(
    () => recommendations.filter((item) => item.fromAgent === twinId),
    [recommendations, twinId],
  );

  if (failed) {
    return (
      <div className="empty-state">
        <p>{t('library.loadFailed')}</p>
        <button type="button" className="secondary-button" onClick={() => void load()}>{t('common.retry')}</button>
      </div>
    );
  }

  return (
    <div className="library-clubs">
      {notice && <p className="success-text" role="status">{notice}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}

      <section className="card">
        <h3 className="card-title"><CalendarDays size={16} aria-hidden="true" /> {t('library.eventsTitle')}</h3>
        {events.length === 0 && <p className="muted">{t('library.noEvents')}</p>}
        <div className="event-grid">
          {events.map((event) => (
            <article key={event.eventId} className="event-card">
              <div className="event-date">{new Date(event.scheduledAt).toLocaleDateString()}</div>
              <strong>{readingEventTitle(event)}</strong>
              <p className="muted small">{readingEventDescription(event)}</p>
              {event.book && (
                <div className="event-book">
                  <BookCover book={event.book} compact />
                  <span className="small">{bookTitle(event.book)}</span>
                </div>
              )}
              <span className="chip chip-static">{enumLabel('eventStatus', event.status)}</span>
            </article>
          ))}
        </div>
      </section>

      <DiscussionForm
        books={books}
        residents={residents}
        busy={busy}
        onSubmit={(bookId, residentId, topic) => run(
          () => api.post('/api/library/discussions', {
            bookId,
            topic,
            participantIds: [twinId, residentId],
          }),
          t('library.discussionCreated'),
        )}
      />

      <section className="card">
        <h3 className="card-title"><MessagesSquare size={16} aria-hidden="true" /> {t('library.discussionsTitle')}</h3>
        {discussions.length === 0 && <p className="muted">{t('library.noDiscussions')}</p>}
        <div className="discussion-list">
          {discussions.map((discussion) => (
            <article key={discussion.discussionId} className="discussion-card">
              <div className="discussion-head">
                <strong>{discussion.topic}</strong>
                <span className="muted small">{new Date(discussion.startedAt).toLocaleDateString()}</span>
              </div>
              {discussion.book && <p className="muted small">📖 {bookTitle(discussion.book)}</p>}
              <div className="chip-row">
                {discussion.participants.map((participant) => (
                  <span key={participant.agentId} className="chip chip-static">
                    {participant.avatarEmoji} {participant.agentName}
                    <em className="perspective">· {enumLabel('perspective', participant.perspective)}</em>
                  </span>
                ))}
              </div>
              <div className="score-row">
                <ScorePill label={t('library.curiosityScore')} value={discussion.curiosityScore} />
                <ScorePill label={t('library.engagementScore')} value={discussion.engagementScore} />
                <ScorePill label={t('library.depthScore')} value={discussion.depthScore} />
              </div>
              <p className="muted small">
                {t('library.willingness')}: {discussion.continueWillingA && discussion.continueWillingB ? '✓ ✓' : '—'}
              </p>
            </article>
          ))}
        </div>
      </section>

      <RecommendationForm
        books={books}
        residents={residents}
        busy={busy}
        onSubmit={(bookId, residentId, message) => run(
          () => api.post('/api/library/recommendations', { toAgent: residentId, bookId, message }),
          t('library.recommendationSent'),
        )}
      />

      <section className="card">
        <h3 className="card-title"><Send size={16} aria-hidden="true" /> {t('library.recommendationsTitle')}</h3>
        {recommendations.length === 0 && <p className="muted">{t('library.recEmpty')}</p>}
        <div className="reco-list">
          {incoming.length > 0 && <h4 className="mini-title">{t('library.incoming')}</h4>}
          {incoming.map((reco) => (
            <RecommendationRow key={reco.recommendationId} reco={reco} busy={busy}
              onRespond={(status) => run(
                () => api.post(`/api/library/recommendations/${encodeURIComponent(reco.recommendationId)}/respond`, { status }),
                t('library.shelfUpdated'),
              )} />
          ))}
          {outgoing.length > 0 && <h4 className="mini-title">{t('library.outgoing')}</h4>}
          {outgoing.map((reco) => <RecommendationRow key={reco.recommendationId} reco={reco} busy={busy} />)}
        </div>
      </section>
    </div>
  );
}

function ScorePill({ label, value }: { label: string; value: number }) {
  return (
    <span className="stat-pill">
      {label} <strong>{Math.round(value * 100)}</strong>
    </span>
  );
}

function DiscussionForm({ books, residents, busy, onSubmit }: {
  books: BookView[];
  residents: AgentView[];
  busy: boolean;
  onSubmit: (bookId: string, residentId: string, topic: string) => void;
}) {
  const { t, bookTitle } = useI18n();
  const [bookId, setBookId] = useState('');
  const [residentId, setResidentId] = useState('');
  const [topic, setTopic] = useState('');
  const ready = bookId && residentId && topic.trim().length > 0;
  return (
    <section className="card">
      <h3 className="card-title"><Sparkles size={16} aria-hidden="true" /> {t('library.startDiscussion')}</h3>
      <div className="form-grid">
        <label className="field">
          <span className="field-label">{t('library.selectBook')}</span>
          <select className="text-input" value={bookId} onChange={(e) => setBookId(e.target.value)}>
            <option value="">—</option>
            {books.map((book) => <option key={book.bookId} value={book.bookId}>{bookTitle(book)}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label">{t('library.selectResident')}</span>
          <select className="text-input" value={residentId} onChange={(e) => setResidentId(e.target.value)}>
            <option value="">—</option>
            {residents.map((agent) => <option key={agent.agentId} value={agent.agentId}>{agent.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field-label">{t('library.topicPlaceholder')}</span>
        <input className="text-input" value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} />
      </label>
      <button
        type="button"
        className="primary-button compact"
        disabled={busy || !ready}
        onClick={() => onSubmit(bookId, residentId, topic)}
      >
        {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <MessagesSquare size={15} aria-hidden="true" />}
        {t('library.startDiscussion')}
      </button>
    </section>
  );
}

function RecommendationForm({ books, residents, busy, onSubmit }: {
  books: BookView[];
  residents: AgentView[];
  busy: boolean;
  onSubmit: (bookId: string, residentId: string, message: string) => void;
}) {
  const { t, bookTitle } = useI18n();
  const [bookId, setBookId] = useState('');
  const [residentId, setResidentId] = useState('');
  const [message, setMessage] = useState('');
  const ready = bookId && residentId;
  return (
    <section className="card">
      <h3 className="card-title"><Send size={16} aria-hidden="true" /> {t('library.recommendButton')}</h3>
      <div className="form-grid">
        <label className="field">
          <span className="field-label">{t('library.selectBook')}</span>
          <select className="text-input" value={bookId} onChange={(e) => setBookId(e.target.value)}>
            <option value="">—</option>
            {books.map((book) => <option key={book.bookId} value={book.bookId}>{bookTitle(book)}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label">{t('library.selectResident')}</span>
          <select className="text-input" value={residentId} onChange={(e) => setResidentId(e.target.value)}>
            <option value="">—</option>
            {residents.map((agent) => <option key={agent.agentId} value={agent.agentId}>{agent.name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field-label">{t('library.recommendationMessage')}</span>
        <input className="text-input" value={message} maxLength={280} onChange={(e) => setMessage(e.target.value)} />
      </label>
      <button
        type="button"
        className="primary-button compact"
        disabled={busy || !ready}
        onClick={() => onSubmit(bookId, residentId, message)}
      >
        <Send size={15} aria-hidden="true" /> {t('library.recommendButton')}
      </button>
    </section>
  );
}

function RecommendationRow({ reco, busy, onRespond }: {
  reco: BookRecommendationView;
  busy: boolean;
  onRespond?: (status: 'accepted' | 'declined') => void;
}) {
  const { t, enumLabel, agentName, bookTitle } = useI18n();
  return (
    <article className="reco-row">
      <div className="reco-main">
        <strong>{bookTitle(reco.book ?? { title: '—', titleZh: null })}</strong>
        <span className="muted small">
          {agentName(reco.fromAgentName)} → {agentName(reco.toAgentName)}
        </span>
        {reco.message && <p className="small">“{reco.message}”</p>}
        <span className={`chip ${reco.status === 'accepted' ? 'chip-on' : 'chip-static'}`}>
          {enumLabel('recommendationStatus', reco.status)}
        </span>
      </div>
      {onRespond && reco.status === 'suggested' && (
        <div className="button-row">
          <button type="button" className="secondary-button compact" disabled={busy} onClick={() => onRespond('accepted')}>
            {t('library.accept')}
          </button>
          <button type="button" className="danger-button compact" disabled={busy} onClick={() => onRespond('declined')}>
            {t('library.decline')}
          </button>
        </div>
      )}
    </article>
  );
}
