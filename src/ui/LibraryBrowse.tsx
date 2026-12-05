// ABOUTME: Knowledge Library browsing: discipline/subdiscipline tree filters,
// title/author search, difficulty filter, featured shelf and the book detail modal.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Search, Star } from 'lucide-react';
import type { BookView, DisciplineView, ReadingDifficulty } from '../contracts/library';
import { api, type BooksResponse, type TaxonomyResponse } from './api';
import { useI18n } from './i18n';
import { BookCover, BookDetailModal, VerificationBadge } from './Library';

interface BrowseProps {
  shelfVersion: number;
  onShelfChanged: () => void;
}

const DIFFICULTIES: ReadingDifficulty[] = ['introductory', 'intermediate', 'advanced'];

export function LibraryBrowse({ shelfVersion, onShelfChanged }: BrowseProps) {
  const { t, lang, enumLabel, bookTitle, disciplineName } = useI18n();
  const [taxonomy, setTaxonomy] = useState<DisciplineView[]>([]);
  const [books, setBooks] = useState<BookView[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [disciplineId, setDisciplineId] = useState<string | null>(null);
  const [subdisciplineId, setSubdisciplineId] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<string | null>(null);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.get<TaxonomyResponse>('/api/library/taxonomy')
      .then((response) => setTaxonomy(response.taxonomy))
      .catch(() => setTaxonomy([]));
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const params = new URLSearchParams();
      if (disciplineId) params.set('discipline', disciplineId);
      if (subdisciplineId) params.set('subdiscipline', subdisciplineId);
      if (difficulty) params.set('difficulty', difficulty);
      if (featuredOnly) params.set('featured', '1');
      if (query.trim()) params.set('q', query.trim());
      const response = await api.get<BooksResponse>(`/api/library/books?${params.toString()}`);
      setBooks(response.books);
    } catch {
      setFailed(true);
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [disciplineId, subdisciplineId, difficulty, featuredOnly, query]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks, shelfVersion]);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => setQuery(searchInput), 300);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [searchInput]);

  const activeDiscipline = useMemo(
    () => taxonomy.find((item) => item.disciplineId === disciplineId) ?? null,
    [taxonomy, disciplineId],
  );

  const featuredBooks = useMemo(
    () => books.filter((book) => book.featured).slice(0, 6),
    [books],
  );

  function pickDiscipline(id: string | null) {
    setDisciplineId(id);
    setSubdisciplineId(null);
  }

  return (
    <div className="library-browse">
      <div className="browse-layout">
        <aside className="taxonomy-panel card" aria-label={t('library.formTaxonomy')}>
          <h3 className="card-title">{t('library.allDisciplines')}</h3>
          <button
            type="button"
            className={`taxonomy-row ${disciplineId === null ? 'taxonomy-on' : ''}`}
            onClick={() => pickDiscipline(null)}
          >
            <span aria-hidden="true">📚</span> {t('library.allDisciplines')}
          </button>
          {taxonomy.map((discipline) => (
            <div key={discipline.disciplineId}>
              <button
                type="button"
                className={`taxonomy-row ${disciplineId === discipline.disciplineId ? 'taxonomy-on' : ''}`}
                style={{ '--disc': discipline.color } as React.CSSProperties}
                onClick={() => pickDiscipline(discipline.disciplineId)}
              >
                <span aria-hidden="true">{discipline.icon}</span>
                <span className="taxonomy-name">{disciplineName(discipline)}</span>
                <span className="taxonomy-count">{discipline.bookCount}</span>
              </button>
              {disciplineId === discipline.disciplineId && (
                <div className="subtaxonomy">
                  {discipline.subdisciplines.filter((sub) => sub.bookCount > 0).map((sub) => (
                    <button
                      key={sub.subdisciplineId}
                      type="button"
                      className={`subtaxonomy-row ${subdisciplineId === sub.subdisciplineId ? 'taxonomy-on' : ''}`}
                      onClick={() => setSubdisciplineId(subdisciplineId === sub.subdisciplineId ? null : sub.subdisciplineId)}
                    >
                      {lang === 'zh' ? sub.nameZh : sub.nameEn}
                      <span className="taxonomy-count">{sub.bookCount}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>

        <section className="browse-main">
          <div className="browse-toolbar">
            <label className="search-box">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="text-input"
                placeholder={t('library.searchPlaceholder')}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </label>
            <div className="chip-picker">
              <button
                type="button"
                className={`chip ${featuredOnly ? 'chip-on' : ''}`}
                onClick={() => setFeaturedOnly(!featuredOnly)}
              >
                <Star size={13} aria-hidden="true" /> {t('library.featuredOnly')}
              </button>
              <button
                type="button"
                className={`chip ${difficulty === null ? 'chip-on' : ''}`}
                onClick={() => setDifficulty(null)}
              >
                {t('library.allDifficulties')}
              </button>
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`chip ${difficulty === level ? 'chip-on' : ''}`}
                  onClick={() => setDifficulty(difficulty === level ? null : level)}
                >
                  {enumLabel('libraryDifficulty', level)}
                </button>
              ))}
            </div>
          </div>

          {activeDiscipline && (
            <div className="active-discipline">
              <span className="disc-dot" style={{ background: activeDiscipline.color }} aria-hidden="true" />
              <strong>{disciplineName(activeDiscipline)}</strong>
              <span className="muted small">· {activeDiscipline.bookCount}</span>
            </div>
          )}

          {featuredBooks.length > 0 && !featuredOnly && !query && (
            <section className="featured-shelf">
              <h3 className="card-title"><Star size={15} aria-hidden="true" /> {t('library.featuredBadge')}</h3>
              <div className="featured-strip">
                {featuredBooks.map((book) => (
                  <button key={book.bookId} type="button" className="featured-card" onClick={() => setSelected(book.bookId)}>
                    <BookCover book={book} compact />
                    <strong>{bookTitle(book)}</strong>
                  </button>
                ))}
              </div>
            </section>
          )}

          {loading ? (
            <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> {t('common.loading')}</div>
          ) : failed ? (
            <div className="empty-state">
              <p>{t('library.loadFailed')}</p>
              <button type="button" className="secondary-button" onClick={() => void loadBooks()}>{t('common.retry')}</button>
            </div>
          ) : books.length === 0 ? (
            <div className="empty-state"><p>{t('library.emptyResults')}</p></div>
          ) : (
            <>
              <p className="muted small books-count">{t('library.booksCount', { n: books.length })}</p>
              <div className="book-grid">
                {books.map((book) => (
                  <button key={book.bookId} type="button" className="card book-card" onClick={() => setSelected(book.bookId)}>
                    <BookCover book={book} />
                    <div className="book-card-body">
                      <strong className="book-card-title">{bookTitle(book)}</strong>
                      <span className="muted small book-card-author">{book.authors.join(', ')}</span>
                      <div className="book-card-meta">
                        <span className="chip chip-static">{enumLabel('libraryDifficulty', book.readingDifficulty)}</span>
                        <VerificationBadge status={book.verificationStatus} />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {selected && (
        <BookDetailModal
          bookId={selected}
          onClose={() => setSelected(null)}
          onChanged={() => {
            void loadBooks();
            onShelfChanged();
          }}
        />
      )}
    </div>
  );
}
