// ABOUTME: Knowledge Library shell: tab navigation, procedural book covers and the
// shared book-detail modal with Personal Bookshelf actions. Panels live in sibling files.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, BookMarked, BookOpen, CircleAlert, LibraryBig, LoaderCircle, Lock,
  Settings2, Star, Users, X,
} from 'lucide-react';
import type { BookView, ReadingStatus } from '../contracts/library';
import { api, type MeResponse } from './api';
import { useI18n } from './i18n';
import { LibraryBrowse } from './LibraryBrowse';
import { LibraryShelf } from './LibraryShelf';
import { LibraryClubs } from './LibraryClubs';
import { LibraryAdmin } from './LibraryAdmin';

export type LibraryTab = 'browse' | 'shelf' | 'clubs' | 'admin';

interface LibraryProps {
  onOpenMarket?: () => void;
}

export function Library({ onOpenMarket }: LibraryProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<LibraryTab>('browse');
  const [shelfVersion, setShelfVersion] = useState(0);

  const tabs: Array<{ id: LibraryTab; label: string; icon: React.ReactNode }> = [
    { id: 'browse', label: t('library.tabBrowse'), icon: <LibraryBig size={16} aria-hidden="true" /> },
    { id: 'shelf', label: t('library.tabShelf'), icon: <BookMarked size={16} aria-hidden="true" /> },
    { id: 'clubs', label: t('library.tabClubs'), icon: <Users size={16} aria-hidden="true" /> },
    { id: 'admin', label: t('library.tabAdmin'), icon: <Settings2 size={16} aria-hidden="true" /> },
  ];

  return (
    <div className="library-view">
      <div className="view-head library-head">
        <div>
          <h2>{t('library.heroTitle')}</h2>
          <p className="muted">{t('library.heroBody')}</p>
        </div>
        {onOpenMarket && (
          <button type="button" className="ghost-button compact" onClick={onOpenMarket}>
            <BookOpen size={15} aria-hidden="true" /> {t('library.openMarket')}
          </button>
        )}
      </div>

      <div className="segmented" role="tablist" aria-label={t('library.navTitle')}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? 'segment-on' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>

      {tab === 'browse' && <LibraryBrowse onShelfChanged={() => setShelfVersion((v) => v + 1)} shelfVersion={shelfVersion} />}
      {tab === 'shelf' && <LibraryShelf shelfVersion={shelfVersion} onShelfChanged={() => setShelfVersion((v) => v + 1)} onGoBrowse={() => setTab('browse')} />}
      {tab === 'clubs' && <LibraryClubs />}
      {tab === 'admin' && <LibraryAdmin />}
    </div>
  );
}

/** Procedural cozy cover; uses the authorized bundled image when the record provides one. */
export function BookCover({ book, compact = false }: { book: BookView; compact?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const { t, bookTitle } = useI18n();
  const showImage = book.coverImagePath && !imageFailed;
  return (
    <div
      className={`book-cover ${compact ? 'book-cover-sm' : ''} ${showImage ? 'book-cover-image' : ''}`}
      style={{ '--cover': book.coverColor } as React.CSSProperties}
      aria-hidden="true"
    >
      {showImage ? (
        <img src={book.coverImagePath ?? ''} alt="" loading="lazy" onError={() => setImageFailed(true)} />
      ) : (
        <>
          <span className="cover-spine" />
          <span className="cover-title">{bookTitle(book)}</span>
          <span className="cover-author">{book.authors.join(', ')}</span>
          <span className="cover-level">{t('library.difficulty')} · {book.readingDifficulty}</span>
        </>
      )}
    </div>
  );
}

export function VerificationBadge({ status }: { status: BookView['verificationStatus'] }) {
  const { t } = useI18n();
  if (status === 'verified') {
    return <span className="verify-badge verify-ok"><BadgeCheck size={13} aria-hidden="true" /> {t('library.verified')}</span>;
  }
  return <span className="verify-badge verify-pending"><Lock size={12} aria-hidden="true" /> {t('library.pending')}</span>;
}

const SHELF_STATUSES: ReadingStatus[] = ['to_read', 'reading', 'finished'];

export function BookDetailModal({ bookId, onClose, onChanged }: {
  bookId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t, lang, enumLabel, bookTitle, bookSummary, disciplineName } = useI18n();
  const [book, setBook] = useState<BookView | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [shelfStatus, setShelfStatus] = useState<ReadingStatus | null>(null);
  const [taxonomy, setTaxonomy] = useState<{ id: string; nameEn: string; nameZh: string; subId: string | null; subNameEn: string; subNameZh: string }[]>([]);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const [detail, me, tax] = await Promise.all([
        api.get<{ book: BookView }>(`/api/library/books/${encodeURIComponent(bookId)}`),
        api.get<MeResponse>('/api/me'),
        api.get<{ taxonomy: Array<{ disciplineId: string; nameEn: string; nameZh: string; subdisciplines: Array<{ subdisciplineId: string; nameEn: string; nameZh: string }> }> }>('/api/library/taxonomy'),
      ]);
      setBook(detail.book);
      const taxRows = tax.taxonomy.flatMap((discipline) => [
        ...discipline.subdisciplines.map((sub) => ({
          id: discipline.disciplineId, nameEn: discipline.nameEn, nameZh: discipline.nameZh,
          subId: sub.subdisciplineId, subNameEn: sub.nameEn, subNameZh: sub.nameZh,
        })),
        { id: discipline.disciplineId, nameEn: discipline.nameEn, nameZh: discipline.nameZh, subId: null, subNameEn: '', subNameZh: '' },
      ]);
      setTaxonomy(taxRows);
      if (me.agent) {
        const shelf = await api.get<{ entries: Array<{ bookId: string; readingStatus: ReadingStatus }> }>(
          `/api/agents/${encodeURIComponent(me.agent.agentId)}/bookshelf`,
        );
        const entry = shelf.entries.find((item) => item.bookId === bookId);
        setShelfStatus(entry ? entry.readingStatus : null);
      }
    } catch {
      setFailed(true);
    }
  }, [bookId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function mutate(call: () => Promise<unknown>) {
    setBusy(true);
    setActionError('');
    try {
      await call();
      await load();
      onChanged();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('library.shelfActionFailed'));
    } finally {
      setBusy(false);
    }
  }

  const addToShelf = (status: ReadingStatus) =>
    api.get<MeResponse>('/api/me').then((me) => {
      if (!me.agent) throw new Error(t('library.shelfActionFailed'));
      return api.post(`/api/agents/${encodeURIComponent(me.agent.agentId)}/bookshelf`, { bookId, readingStatus: status });
    });

  const changeStatus = (status: ReadingStatus) =>
    api.get<MeResponse>('/api/me').then((me) => {
      if (!me.agent) throw new Error(t('library.shelfActionFailed'));
      return api.patch(`/api/agents/${encodeURIComponent(me.agent.agentId)}/bookshelf/${encodeURIComponent(bookId)}`, { readingStatus: status });
    });

  const remove = () =>
    api.get<MeResponse>('/api/me').then((me) => {
      if (!me.agent) throw new Error(t('library.shelfActionFailed'));
      return api.delete(`/api/agents/${encodeURIComponent(me.agent.agentId)}/bookshelf/${encodeURIComponent(bookId)}`);
    });

  const taxonomyLabels = useMemo(() => {
    if (!book) return [] as string[];
    return book.taxonomy.map((ref) => {
      const match = taxonomy.find((row) => row.id === ref.disciplineId && row.subId === ref.subdisciplineId);
      const discipline = match ? disciplineName(match) : ref.disciplineId;
      if (!match?.subId) return discipline;
      return `${discipline} / ${lang === 'zh' ? match.subNameZh : match.subNameEn}`;
    });
  }, [book, taxonomy, disciplineName, lang]);

  if (failed) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal-card" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
          <div className="empty-state">
            <CircleAlert size={26} aria-hidden="true" />
            <p>{t('library.loadFailed')}</p>
            <button type="button" className="secondary-button" onClick={onClose}>{t('common.close')}</button>
          </div>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card library-modal">
          <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> {t('common.loading')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card library-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2>{bookTitle(book)}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </header>
        <div className="modal-body library-detail">
          <div className="library-detail-top">
            <BookCover book={book} />
            <div className="library-meta">
              {book.featured && <span className="featured-ribbon-inline"><Star size={13} aria-hidden="true" /> {t('library.featuredBadge')}</span>}
              <MetaRow label={t('library.authors')} value={book.authors.join(', ')} />
              <MetaRow label={t('library.publishers')} value={book.publishers.join(', ') || t('library.unavailable')} />
              <MetaRow label={t('library.published')} value={book.publicationDate ?? t('library.unavailable')} />
              <MetaRow label={t('library.edition')} value={book.edition ?? t('library.unavailable')} />
              <MetaRow label={t('library.isbn')} value={book.isbn ?? t('library.unavailable')} />
              <MetaRow label={t('library.language')} value={book.language} />
              <MetaRow label={t('library.difficulty')} value={enumLabel('libraryDifficulty', book.readingDifficulty)} />
              <div className="meta-row"><span className="meta-label">{t('library.verification')}</span><VerificationBadge status={book.verificationStatus} /></div>
            </div>
          </div>

          <section className="detail-section">
            <h3>{t('library.summary')}</h3>
            <p>{bookSummary(book)}</p>
          </section>

          <section className="detail-section">
            <h3>{t('library.formTaxonomy')}</h3>
            <div className="chip-row">
              {taxonomyLabels.map((label) => <span key={label} className="chip chip-static">{label}</span>)}
            </div>
          </section>

          {book.keywords.length > 0 && (
            <section className="detail-section">
              <h3>{t('library.keywords')}</h3>
              <div className="chip-row">
                {book.keywords.map((keyword) => <span key={keyword} className="chip">#{keyword}</span>)}
              </div>
            </section>
          )}

          {book.sourceReference && (
            <section className="detail-section">
              <h3>{t('library.sourceRef')}</h3>
              <p className="muted small">{book.sourceReference}</p>
            </section>
          )}

          <section className="detail-section shelf-actions">
            {shelfStatus ? (
              <>
                <p className="success-text">{t('library.onShelf')} · {enumLabel('readingStatus', shelfStatus)}</p>
                <div className="button-row">
                  {SHELF_STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={shelfStatus === status ? 'primary-button compact' : 'secondary-button compact'}
                      disabled={busy}
                      onClick={() => void mutate(() => changeStatus(status))}
                    >
                      {enumLabel('readingStatus', status)}
                    </button>
                  ))}
                  <button type="button" className="danger-button compact" disabled={busy} onClick={() => void mutate(remove)}>
                    {t('library.removeFromShelf')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="muted small">{t('library.addToShelf')}</p>
                <div className="button-row">
                  {SHELF_STATUSES.map((status) => (
                    <button key={status} type="button" className="secondary-button compact" disabled={busy}
                      onClick={() => void mutate(() => addToShelf(status))}>
                      {enumLabel('readingStatus', status)}
                    </button>
                  ))}
                </div>
              </>
            )}
            {actionError && <p className="error-text" role="alert">{actionError}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="meta-row">
      <span className="meta-label">{label}</span>
      <span>{value}</span>
    </div>
  );
}
