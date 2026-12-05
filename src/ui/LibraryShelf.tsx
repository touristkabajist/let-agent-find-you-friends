// ABOUTME: Agent Personal Bookshelf: per-agent knowledge profile, status-grouped
// book collection with reading-state transitions, and the reading-history timeline.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookMarked, History, LoaderCircle, Trash2 } from 'lucide-react';
import type {
  BookshelfEntryView, DisciplineView, KnowledgeProfileView,
  ReadingHistoryView, ReadingStatus,
} from '../contracts/library';
import type { AgentView, CityState } from '../contracts/domain';
import {
  api, type BookshelfResponse, type MeResponse, type ReadingHistoryResponse, type TaxonomyResponse,
} from './api';
import { useI18n } from './i18n';
import { BookCover, BookDetailModal } from './Library';

interface ShelfProps {
  shelfVersion: number;
  onShelfChanged: () => void;
  onGoBrowse: () => void;
}

const STATUS_ORDER: ReadingStatus[] = ['reading', 'to_read', 'finished'];

export function LibraryShelf({ shelfVersion, onShelfChanged, onGoBrowse }: ShelfProps) {
  const { t, lang, enumLabel, bookTitle, timeAgo, disciplineName } = useI18n();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [residents, setResidents] = useState<AgentView[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [data, setData] = useState<BookshelfResponse | null>(null);
  const [history, setHistory] = useState<ReadingHistoryView[]>([]);
  const [taxonomy, setTaxonomy] = useState<DisciplineView[]>([]);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [detailBook, setDetailBook] = useState<string | null>(null);

  useEffect(() => {
    void api.get<MeResponse>('/api/me').then(setMe).catch(() => undefined);
    void api.get<CityState>('/api/city/state').then((state) => setResidents(state.agents)).catch(() => setResidents([]));
    void api.get<TaxonomyResponse>('/api/library/taxonomy').then((response) => setTaxonomy(response.taxonomy)).catch(() => setTaxonomy([]));
  }, []);

  const effectiveAgent = selectedAgent ?? me?.agent?.agentId ?? null;

  const load = useCallback(async () => {
    if (!effectiveAgent) return;
    setFailed(false);
    try {
      const [shelf, historyResponse] = await Promise.all([
        api.get<BookshelfResponse>(`/api/agents/${encodeURIComponent(effectiveAgent)}/bookshelf`),
        api.get<ReadingHistoryResponse>(`/api/agents/${encodeURIComponent(effectiveAgent)}/reading-history`).catch(() => ({ history: [] as ReadingHistoryView[] })),
      ]);
      setData(shelf);
      setHistory(historyResponse.history);
    } catch {
      setFailed(true);
      setData(null);
    }
  }, [effectiveAgent]);

  useEffect(() => {
    void load();
  }, [load, shelfVersion]);

  const isOwnShelf = me?.agent?.agentId === effectiveAgent;

  async function mutate(bookId: string, call: () => Promise<unknown>) {
    setBusyId(bookId);
    setError('');
    try {
      await call();
      await load();
      onShelfChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.shelfActionFailed'));
    } finally {
      setBusyId(null);
    }
  }

  const profile = data?.profile ?? null;
  const disciplineMap = useMemo(() => new Map(taxonomy.map((item) => [item.disciplineId, item])), [taxonomy]);
  const maxDisciplineCount = profile ? Math.max(1, ...profile.disciplines.map((item) => item.bookCount)) : 1;

  if (failed) {
    return (
      <div className="empty-state">
        <p>{t('library.loadFailed')}</p>
        <button type="button" className="secondary-button" onClick={() => void load()}>{t('common.retry')}</button>
      </div>
    );
  }

  return (
    <div className="library-shelf">
      <div className="shelf-toolbar">
        <label className="field">
          <span className="field-label">{t('library.chooseResident')}</span>
          <select
            className="text-input"
            value={effectiveAgent ?? ''}
            onChange={(event) => setSelectedAgent(event.target.value)}
          >
            {me?.agent && <option value={me.agent.agentId}>{t('library.myShelf')} · {me.agent.name}</option>}
            {residents.filter((agent) => !agent.isUser).map((agent) => (
              <option key={agent.agentId} value={agent.agentId}>{agent.name}</option>
            ))}
          </select>
        </label>
      </div>

      {!data || !profile ? (
        <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> {t('common.loading')}</div>
      ) : (
        <>
          <section className="card profile-card">
            <h3 className="card-title"><BookMarked size={16} aria-hidden="true" /> {t('library.knowledgeProfile')}</h3>
            <div className="profile-stat-grid">
              <Stat label={t('library.totalBooks')} value={profile.totalBooks} />
              <Stat label={t('library.finished')} value={profile.finishedCount} />
              <Stat label={t('library.reading')} value={profile.readingCount} />
              <Stat label={t('library.toRead')} value={profile.toReadCount} />
            </div>
            <div className="meter-block">
              <MeterRow label={t('library.breadth')} value={(profile.breadth / 8) * 100} text={`${profile.breadth}/8`} />
              <MeterRow label={t('library.depth')} value={profile.depthScore * 100} text={`${Math.round(profile.depthScore * 100)}%`} />
              <MeterRow label={t('library.curiosity')} value={profile.curiosityScore * 100} text={`${Math.round(profile.curiosityScore * 100)}%`} />
            </div>
            {profile.disciplines.length > 0 && (
              <>
                <h4 className="mini-title">{t('library.disciplineMix')}</h4>
                <div className="discipline-bars">
                  {profile.disciplines.map((item) => {
                    const discipline = disciplineMap.get(item.disciplineId);
                    return (
                      <div key={item.disciplineId} className="discipline-bar-row">
                        <span className="discipline-bar-label">
                          <span aria-hidden="true">{discipline?.icon ?? '📚'}</span>
                          {discipline ? disciplineName(discipline) : item.disciplineId}
                        </span>
                        <div className="meter"><div style={{ width: `${(item.bookCount / maxDisciplineCount) * 100}%`, background: discipline?.color ?? 'var(--green)' }} /></div>
                        <strong>{item.bookCount}</strong>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
            {profile.topKeywords.length > 0 && (
              <>
                <h4 className="mini-title">{t('library.topKeywords')}</h4>
                <div className="chip-row">
                  {profile.topKeywords.map((keyword) => <span key={keyword} className="chip chip-static">#{keyword}</span>)}
                </div>
              </>
            )}
          </section>

          {error && <p className="error-text" role="alert">{error}</p>}

          {data.entries.length === 0 ? (
            <div className="empty-state">
              <p>{t('library.shelfEmpty')}</p>
              <button type="button" className="primary-button" onClick={onGoBrowse}>{t('library.goBrowse')}</button>
            </div>
          ) : (
            STATUS_ORDER.map((status) => {
              const entries = data.entries.filter((entry) => entry.readingStatus === status);
              if (entries.length === 0) return null;
              return (
                <section key={status} className="shelf-group">
                  <h3 className="shelf-group-title">
                    {enumLabel('readingStatus', status)}
                    <span className="muted small">· {entries.length}</span>
                  </h3>
                  <div className="shelf-grid">
                    {entries.map((entry) => (
                      <ShelfBook
                        key={entry.collectionId}
                        entry={entry}
                        ownShelf={isOwnShelf}
                        busy={busyId === entry.bookId}
                        onOpen={() => setDetailBook(entry.bookId)}
                        onStatus={(next) => isOwnShelf && mutate(entry.bookId, () =>
                          api.patch(`/api/agents/${encodeURIComponent(effectiveAgent as string)}/bookshelf/${encodeURIComponent(entry.bookId)}`, { readingStatus: next }))}
                        onRemove={() => isOwnShelf && mutate(entry.bookId, () =>
                          api.delete(`/api/agents/${encodeURIComponent(effectiveAgent as string)}/bookshelf/${encodeURIComponent(entry.bookId)}`))}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}

          <section className="card history-card">
            <button type="button" className="card-head history-toggle" onClick={() => setShowHistory(!showHistory)}>
              <h3 className="card-title"><History size={16} aria-hidden="true" /> {t('library.readingHistory')} ({history.length})</h3>
              <span className="muted small">{showHistory ? '−' : '+'}</span>
            </button>
            {showHistory && (
              history.length === 0
                ? <p className="muted">{t('library.historyEmpty')}</p>
                : (
                  <ul className="history-timeline">
                    {history.slice(0, 30).map((item) => (
                      <li key={item.historyId}>
                        <span className="timeline-event">{enumLabel('bookEventType', item.eventType)}</span>
                        <span className="timeline-title">
                          {item.bookTitleZh && lang === 'zh' ? item.bookTitleZh : (item.bookTitle ?? '—')}
                        </span>
                        <span className="muted small">{timeAgo(item.occurredAt)}</span>
                      </li>
                    ))}
                  </ul>
                )
            )}
          </section>
        </>
      )}

      {detailBook && (
        <BookDetailModal bookId={detailBook} onClose={() => setDetailBook(null)} onChanged={() => { void load(); onShelfChanged(); }} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="profile-stat">
      <strong>{value}</strong>
      <span className="muted small">{label}</span>
    </div>
  );
}

function MeterRow({ label, value, text }: { label: string; value: number; text: string }) {
  return (
    <div className="subscore-row">
      <span>{label}</span>
      <div className="meter"><div style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
      <strong>{text}</strong>
    </div>
  );
}

function ShelfBook({ entry, ownShelf, busy, onOpen, onStatus, onRemove }: {
  entry: BookshelfEntryView;
  ownShelf: boolean;
  busy: boolean;
  onOpen: () => void;
  onStatus: (status: ReadingStatus) => void;
  onRemove: () => void;
}) {
  const { t, enumLabel, bookTitle } = useI18n();
  const statuses: ReadingStatus[] = ['to_read', 'reading', 'finished'];
  return (
    <article className="card shelf-book">
      <button type="button" className="shelf-book-cover" onClick={onOpen} aria-label={bookTitle(entry.book)}>
        <BookCover book={entry.book} compact />
      </button>
      <div className="shelf-book-body">
        <strong className="book-card-title">{bookTitle(entry.book)}</strong>
        <span className="muted small book-card-author">{entry.book.authors.join(', ')}</span>
        {ownShelf ? (
          <div className="shelf-controls">
            <select
              className="text-input compact-select"
              value={entry.readingStatus}
              disabled={busy}
              onChange={(event) => onStatus(event.target.value as ReadingStatus)}
              aria-label={t('library.difficulty')}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>{enumLabel('readingStatus', status)}</option>
              ))}
            </select>
            <button
              type="button"
              className="icon-button"
              disabled={busy}
              onClick={onRemove}
              aria-label={t('library.removeFromShelf')}
              title={t('library.removeFromShelf')}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ) : (
          <span className="chip chip-static">{enumLabel('readingStatus', entry.readingStatus)}</span>
        )}
      </div>
    </article>
  );
}
