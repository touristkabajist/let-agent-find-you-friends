// ABOUTME: Local admin console for the Knowledge Library: book record editor,
// bibliographic verification, featured curation, JSON import and taxonomy management.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, LoaderCircle, Plus, ShieldCheck, Star, UploadCloud,
} from 'lucide-react';
import type {
  BookView, DisciplineView, ReadingDifficulty,
} from '../contracts/library';
import { api, type BooksResponse, type TaxonomyResponse } from './api';
import { useI18n } from './i18n';
import { BookCover, VerificationBadge } from './Library';

const DIFFICULTIES: ReadingDifficulty[] = ['introductory', 'intermediate', 'advanced'];
const PALETTE = ['#6f9b8a', '#6f86c9', '#d9a84e', '#b5844f', '#d9835f', '#e58fb0', '#c07cd6', '#5f9ea0'];

interface TaxonomyRow {
  disciplineId: string;
  subdisciplineId: string | null;
}

export function LibraryAdmin() {
  const { t, enumLabel, bookTitle, disciplineName } = useI18n();
  const [books, setBooks] = useState<BookView[]>([]);
  const [taxonomy, setTaxonomy] = useState<DisciplineView[]>([]);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<BookView | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState('');

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [bookData, taxData] = await Promise.all([
        api.get<BooksResponse>('/api/library/books'),
        api.get<TaxonomyResponse>('/api/library/taxonomy'),
      ]);
      setBooks(bookData.books);
      setTaxonomy(taxData.taxonomy);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function action(bookId: string, call: () => Promise<unknown>, success: string) {
    setBusyId(bookId);
    setError('');
    try {
      await call();
      setNotice(success);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.adminActionFailed'));
    } finally {
      setBusyId(null);
    }
  }

  async function runImport() {
    setError('');
    setImportResult('');
    let records: unknown;
    try {
      records = JSON.parse(importText);
    } catch {
      setError(t('library.adminActionFailed'));
      return;
    }
    try {
      const result = await api.post<{ imported: number; failures: Array<{ index: number; reason: string }> }>(
        '/api/library/admin/import',
        { records: Array.isArray(records) ? records : [records] },
      );
      setImportResult(t('library.importResult', { ok: result.imported, fail: result.failures.length }));
      setImportText('');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.adminActionFailed'));
    }
  }

  const sortedBooks = useMemo(
    () => [...books].sort((a, b) => Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title)),
    [books],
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
    <div className="library-admin">
      <section className="card">
        <h3 className="card-title"><ShieldCheck size={16} aria-hidden="true" /> {t('library.adminTitle')}</h3>
        <p className="muted small">{t('library.adminHint')}</p>
        {notice && <p className="success-text" role="status">{notice}</p>}
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="admin-book-table" role="table" aria-label={t('library.adminTitle')}>
          {sortedBooks.map((book) => (
            <div key={book.bookId} className="admin-book-row" role="row">
              <BookCover book={book} compact />
              <div className="admin-book-main">
                <strong>{bookTitle(book)}</strong>
                <span className="muted small">{book.authors.join(', ')} · {book.publishers.join(', ') || '—'} · {book.publicationDate ?? '—'}</span>
                <div className="chip-row">
                  <VerificationBadge status={book.verificationStatus} />
                  {book.featured && <span className="chip chip-on"><Star size={12} aria-hidden="true" /> {t('library.featuredBadge')}</span>}
                </div>
              </div>
              <div className="admin-book-actions">
                <button
                  type="button"
                  className="secondary-button compact"
                  disabled={busyId === book.bookId}
                  onClick={() => void action(book.bookId,
                    () => api.post(`/api/library/admin/books/${encodeURIComponent(book.bookId)}/verify`,
                      { status: book.verificationStatus === 'verified' ? 'pending' : 'verified' }),
                    t('library.bookVerified'))}
                >
                  <BadgeCheck size={14} aria-hidden="true" />
                  {book.verificationStatus === 'verified' ? t('library.unverify') : t('library.verify')}
                </button>
                <button
                  type="button"
                  className="ghost-button compact"
                  disabled={busyId === book.bookId}
                  onClick={() => void action(book.bookId,
                    () => api.post(`/api/library/admin/books/${encodeURIComponent(book.bookId)}/feature`,
                      { featured: !book.featured }),
                    t('library.featureUpdated'))}
                >
                  <Star size={14} aria-hidden="true" />
                  {book.featured ? t('library.unfeature') : t('library.feature')}
                </button>
                <button type="button" className="ghost-button compact" disabled={busyId === book.bookId} onClick={() => setEditing(book)}>
                  {t('library.editBook')}
                </button>
              </div>
            </div>
          ))}
          {books.length === 0 && <div className="loading-state"><LoaderCircle size={20} className="spin" aria-hidden="true" /> {t('common.loading')}</div>}
        </div>
        <button type="button" className="primary-button compact" onClick={() => setShowCreate(true)}>
          <Plus size={15} aria-hidden="true" /> {t('library.addBook')}
        </button>
      </section>

      <section className="card">
        <h3 className="card-title"><UploadCloud size={16} aria-hidden="true" /> {t('library.importTitle')}</h3>
        <p className="muted small">{t('library.importHint')}</p>
        <textarea
          className="text-area import-area"
          rows={6}
          value={importText}
          onChange={(event) => setImportText(event.target.value)}
          placeholder='[{"title":"...","authors":["..."],"summary":"...","summaryZh":"...","readingDifficulty":"intermediate","taxonomy":[{"disciplineId":"disc_nat_sci"}]}]'
        />
        <button type="button" className="secondary-button compact" disabled={!importText.trim()} onClick={() => void runImport()}>
          {t('library.importButton')}
        </button>
        {importResult && <p className="success-text" role="status">{importResult}</p>}
      </section>

      <TaxonomyManager taxonomy={taxonomy} onChanged={() => void load()} disciplineName={disciplineName} t={t} />

      {(showCreate || editing) && (
        <BookForm
          taxonomy={taxonomy}
          book={editing}
          onClose={() => { setShowCreate(false); setEditing(null); }}
          onSaved={() => { setShowCreate(false); setEditing(null); void load(); }}
        />
      )}
    </div>
  );
}

function TaxonomyManager({ taxonomy, onChanged, disciplineName, t }: {
  taxonomy: DisciplineView[];
  onChanged: () => void;
  disciplineName: (d: Pick<DisciplineView, 'nameEn' | 'nameZh'>) => string;
  t: (key: string) => string;
}) {
  const [kind, setKind] = useState<'discipline' | 'subdiscipline'>('discipline');
  const [parentId, setParentId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameZh, setNameZh] = useState('');
  const [icon, setIcon] = useState('📚');
  const [color, setColor] = useState(PALETTE[0]);
  const [error, setError] = useState('');

  async function save() {
    setError('');
    try {
      await api.post('/api/library/admin/disciplines', {
        kind,
        parentId: kind === 'subdiscipline' ? parentId : null,
        nameEn,
        nameZh,
        icon,
        color,
      });
      setNameEn('');
      setNameZh('');
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.adminActionFailed'));
    }
  }

  return (
    <section className="card">
      <h3 className="card-title">{t('library.taxonomyManager')}</h3>
      <div className="chip-picker">
        <button type="button" className={`chip ${kind === 'discipline' ? 'chip-on' : ''}`} onClick={() => setKind('discipline')}>{t('library.addDiscipline')}</button>
        <button type="button" className={`chip ${kind === 'subdiscipline' ? 'chip-on' : ''}`} onClick={() => setKind('subdiscipline')}>{t('library.addSubdiscipline')}</button>
      </div>
      <div className="form-grid">
        {kind === 'subdiscipline' && (
          <label className="field">
            <span className="field-label">{t('library.parentDiscipline')}</span>
            <select className="text-input" value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">—</option>
              {taxonomy.map((d) => <option key={d.disciplineId} value={d.disciplineId}>{disciplineName(d)}</option>)}
            </select>
          </label>
        )}
        <label className="field">
          <span className="field-label">{t('library.nameEn')}</span>
          <input className="text-input" value={nameEn} maxLength={80} onChange={(e) => setNameEn(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t('library.nameZh')}</span>
          <input className="text-input" value={nameZh} maxLength={80} onChange={(e) => setNameZh(e.target.value)} />
        </label>
        {kind === 'discipline' && (
          <>
            <label className="field">
              <span className="field-label">{t('library.icon')}</span>
              <input className="text-input" value={icon} maxLength={8} onChange={(e) => setIcon(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formCoverColor')}</span>
              <select className="text-input" value={color} onChange={(e) => setColor(e.target.value)}>
                {PALETTE.map((shade) => <option key={shade} value={shade}>{shade}</option>)}
              </select>
            </label>
          </>
        )}
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <button
        type="button"
        className="primary-button compact"
        disabled={!nameEn.trim() || !nameZh.trim() || (kind === 'subdiscipline' && !parentId)}
        onClick={() => void save()}
      >
        {t('library.disciplineSaved')}
      </button>
      <div className="taxonomy-tree">
        {taxonomy.map((discipline) => (
          <div key={discipline.disciplineId} className="taxonomy-tree-disc">
            <strong>{discipline.icon} {disciplineName(discipline)} <span className="muted small">· {discipline.bookCount}</span></strong>
            <span className="muted small">{discipline.subdisciplines.map((s) => s.nameEn).join(' · ')}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function BookForm({ taxonomy, book, onClose, onSaved }: {
  taxonomy: DisciplineView[];
  book: BookView | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, enumLabel, disciplineName } = useI18n();
  const [form, setForm] = useState(() => {
    const rows: TaxonomyRow[] = book
      ? book.taxonomy.map((ref) => ({ disciplineId: ref.disciplineId, subdisciplineId: ref.subdisciplineId }))
      : [{ disciplineId: taxonomy[0]?.disciplineId ?? '', subdisciplineId: null }];
    return {
      title: book?.title ?? '',
      titleZh: book?.titleZh ?? '',
      edition: book?.edition ?? '',
      language: book?.language ?? 'en',
      publicationDate: book?.publicationDate ?? '',
      isbn: book?.isbn ?? '',
      summary: book?.summary ?? '',
      summaryZh: book?.summaryZh ?? '',
      description: book?.description ?? '',
      readingDifficulty: (book?.readingDifficulty ?? 'intermediate') as ReadingDifficulty,
      coverColor: book?.coverColor ?? PALETTE[0],
      keywords: book?.keywords.join(', ') ?? '',
      sourceReference: book?.sourceReference ?? '',
      authors: book?.authors.join(', ') ?? '',
      publishers: book?.publishers.join(', ') ?? '',
      taxonomyRows: rows,
    };
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const splitList = (value: string): string[] =>
    value.split(',').map((item) => item.trim()).filter(Boolean);

  async function save() {
    setBusy(true);
    setError('');
    const payload = {
      title: form.title,
      titleZh: form.titleZh.trim() || null,
      edition: form.edition.trim() || null,
      language: form.language.trim() || 'en',
      publicationDate: form.publicationDate.trim() || null,
      isbn: form.isbn.trim() || null,
      summary: form.summary,
      summaryZh: form.summaryZh,
      description: form.description.trim() || null,
      readingDifficulty: form.readingDifficulty,
      coverColor: form.coverColor,
      keywords: splitList(form.keywords),
      sourceReference: form.sourceReference.trim() || null,
      authors: splitList(form.authors),
      publishers: splitList(form.publishers),
      taxonomy: form.taxonomyRows.filter((row) => row.disciplineId),
    };
    try {
      if (book) {
        await api.put(`/api/library/admin/books/${encodeURIComponent(book.bookId)}`, payload);
      } else {
        await api.post('/api/library/admin/books', payload);
      }
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('library.adminActionFailed'));
      setBusy(false);
    }
  }

  const setRow = (index: number, patch: Partial<TaxonomyRow>) => {
    setForm((current) => ({
      ...current,
      taxonomyRows: current.taxonomyRows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card library-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2>{book ? t('library.editBook') : t('library.addBook')}</h2>
        </header>
        <div className="modal-body">
          <div className="form-grid">
            <label className="field">
              <span className="field-label">{t('library.formTitle')}</span>
              <input className="text-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formTitleZh')}</span>
              <input className="text-input" value={form.titleZh} onChange={(e) => setForm({ ...form, titleZh: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formAuthors')}</span>
              <input className="text-input" value={form.authors} onChange={(e) => setForm({ ...form, authors: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formPublishers')}</span>
              <input className="text-input" value={form.publishers} onChange={(e) => setForm({ ...form, publishers: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formDate')}</span>
              <input className="text-input" value={form.publicationDate} onChange={(e) => setForm({ ...form, publicationDate: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formIsbn')}</span>
              <input className="text-input" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formEdition')}</span>
              <input className="text-input" value={form.edition} onChange={(e) => setForm({ ...form, edition: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formDifficulty')}</span>
              <select className="text-input" value={form.readingDifficulty} onChange={(e) => setForm({ ...form, readingDifficulty: e.target.value as ReadingDifficulty })}>
                {DIFFICULTIES.map((level) => <option key={level} value={level}>{enumLabel('libraryDifficulty', level)}</option>)}
              </select>
            </label>
          </div>
          <label className="field">
            <span className="field-label">{t('library.formSummary')}</span>
            <textarea className="text-area" rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">{t('library.formSummaryZh')}</span>
            <textarea className="text-area" rows={3} value={form.summaryZh} onChange={(e) => setForm({ ...form, summaryZh: e.target.value })} />
          </label>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">{t('library.formKeywords')}</span>
              <input className="text-input" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{t('library.formCoverColor')}</span>
              <select className="text-input" value={form.coverColor} onChange={(e) => setForm({ ...form, coverColor: e.target.value })}>
                {PALETTE.map((shade) => <option key={shade} value={shade}>{shade}</option>)}
              </select>
            </label>
          </div>
          <label className="field">
            <span className="field-label">{t('library.formSource')}</span>
            <input className="text-input" value={form.sourceReference} onChange={(e) => setForm({ ...form, sourceReference: e.target.value })} />
          </label>

          <div className="taxonomy-form">
            <span className="field-label">{t('library.formTaxonomy')}</span>
            {form.taxonomyRows.map((row, index) => (
              <div key={index} className="taxonomy-form-row">
                <select
                  className="text-input"
                  value={row.disciplineId}
                  onChange={(e) => setRow(index, { disciplineId: e.target.value, subdisciplineId: null })}
                >
                  {taxonomy.map((d) => <option key={d.disciplineId} value={d.disciplineId}>{disciplineName(d)}</option>)}
                </select>
                <select
                  className="text-input"
                  value={row.subdisciplineId ?? ''}
                  onChange={(e) => setRow(index, { subdisciplineId: e.target.value || null })}
                >
                  <option value="">{t('library.allSubdisciplines')}</option>
                  {taxonomy.find((d) => d.disciplineId === row.disciplineId)?.subdisciplines.map((sub) => (
                    <option key={sub.subdisciplineId} value={sub.subdisciplineId}>{sub.nameEn}</option>
                  ))}
                </select>
                {form.taxonomyRows.length > 1 && (
                  <button type="button" className="ghost-button compact" onClick={() => setForm({ ...form, taxonomyRows: form.taxonomyRows.filter((_, i) => i !== index) })}>
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="ghost-button compact"
              onClick={() => setForm({ ...form, taxonomyRows: [...form.taxonomyRows, { disciplineId: taxonomy[0]?.disciplineId ?? '', subdisciplineId: null }] })}
            >
              <Plus size={14} aria-hidden="true" /> {t('library.addTaxonomy')}
            </button>
          </div>

          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="button-row">
            <button type="button" className="primary-button" disabled={busy} onClick={() => void save()}>
              {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : t('common.save')}
            </button>
            <button type="button" className="ghost-button" onClick={onClose}>{t('common.cancel')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
