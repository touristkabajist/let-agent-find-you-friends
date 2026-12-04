// ABOUTME: MBTI-style four-dimension personality assessment card. Two entry paths:
// the 16-question Likert quiz (contracts/mbti.ts original bilingual bank) and a
// manual customizer that picks one of the 16 types or sets integer first-pole
// percentages on four sliders, with a live type preview. Both paths persist via
// the same settings-backed result shape, so the result view never branches.

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarClock, LoaderCircle, RefreshCw, Save, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  MBTI_DIMENSIONS, MBTI_POLE_LABELS, MBTI_QUESTIONS, MBTI_SCALE_VALUES, MBTI_TYPES,
  mbtiTypeFromPercents,
  type MbtiPole,
} from '../contracts/mbti';
import { api, type MbtiHistoryEntry, type MbtiResponse, type MbtiResult, type WeeklyRunSummary } from './api';
import { useI18n } from './i18n';

type Phase = 'idle' | 'quiz' | 'submitting' | 'custom';

const SCALE_LABEL_KEYS = [
  'mbti.scale0', 'mbti.scale1', 'mbti.scale2', 'mbti.scale3',
  'mbti.scale4', 'mbti.scale5', 'mbti.scale6',
] as const;

const NEUTRAL_PERCENTS = [50, 50, 50, 50];

export function MbtiTest() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<MbtiResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [percents, setPercents] = useState<number[]>(NEUTRAL_PERCENTS);
  const [customSaving, setCustomSaving] = useState(false);
  const [history, setHistory] = useState<MbtiHistoryEntry[]>([]);
  const [weeklyRunning, setWeeklyRunning] = useState(false);
  const [weeklyNotice, setWeeklyNotice] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const [response, historyResponse] = await Promise.all([
        api.get<MbtiResponse>('/api/mbti'),
        api.get<{ history: MbtiHistoryEntry[] }>('/api/mbti/history'),
      ]);
      setData(response);
      setHistory(historyResponse.history);
      setAnswers(Array.from({ length: response.questionCount }, () => null));
      if (response.result) setPercents(extractPercents(response.result));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startQuiz() {
    setAnswers(Array.from({ length: MBTI_QUESTIONS.length }, () => null));
    setIndex(0);
    setError('');
    setNotice('');
    setPhase('quiz');
  }

  function startCustom() {
    setPercents(data?.result ? extractPercents(data.result) : NEUTRAL_PERCENTS);
    setError('');
    setNotice('');
    setPhase('custom');
  }

  function choose(value: number) {
    setAnswers((current) => current.map((item, i) => (i === index ? value : item)));
  }

  async function submitQuiz() {
    if (answers.some((answer) => answer === null)) return;
    setPhase('submitting');
    setError('');
    try {
      const response = await api.post<MbtiResponse>('/api/mbti/answers', { answers: answers as number[] });
      setData(response);
      setPercents(response.result ? extractPercents(response.result) : NEUTRAL_PERCENTS);
      setNotice('');
      setPhase('idle');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('mbti.submitFailed'));
      setPhase('quiz');
    }
  }

  function setPercent(dimensionIndex: number, value: number) {
    setPercents((current) => current.map((entry, i) => (i === dimensionIndex ? value : entry)));
  }

  function applyType(type: string) {
    setPercents(MBTI_DIMENSIONS.map((dimension, index) => ([...dimension][0] === type[index] ? 75 : 25)));
  }

  async function saveCustom() {
    setCustomSaving(true);
    setError('');
    try {
      const response = await api.put<MbtiResponse>('/api/mbti/custom', { percents });
      setData(response);
      setNotice(t('mbti.customSaved'));
      setPhase('idle');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('mbti.customFailed'));
    } finally {
      setCustomSaving(false);
    }
  }

  async function runWeekly() {
    setWeeklyRunning(true);
    setWeeklyNotice('');
    try {
      const response = await api.post<{ summary: WeeklyRunSummary }>('/api/mbti/run-weekly');
      setWeeklyNotice(response.summary.ran ? t('mbti.weeklyDone') : t('mbti.weeklySkipped'));
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('mbti.weeklyFailed'));
    } finally {
      setWeeklyRunning(false);
    }
  }

  if (failed) {
    return (
      <section className="card">
        <h3 className="card-title"><Sparkles size={16} aria-hidden="true" /> {t('mbti.title')}</h3>
        <p className="error-text" role="alert">{t('mbti.loadFailed')} <button type="button" className="link-button" onClick={() => void load()}>{t('common.retry')}</button></p>
      </section>
    );
  }

  const question = MBTI_QUESTIONS[index];
  const currentAnswer = answers[index] ?? null;
  const total = MBTI_QUESTIONS.length;
  const liveType = mbtiTypeFromPercents(percents);

  return (
    <section className="card mbti-card">
      <h3 className="card-title"><Sparkles size={16} aria-hidden="true" /> {t('mbti.title')}</h3>
      <p className="muted small mbti-subtitle">{t('mbti.subtitle')}</p>

      {(phase === 'quiz' || phase === 'submitting') && question && (
        <div className="mbti-quiz">
          <div className="mbti-progress-head">
            <span>{t('mbti.progress', { current: index + 1, total })}</span>
            <span className="muted small">{question.dimension}</span>
          </div>
          <div className="mbti-progress-track"><div className="mbti-progress-fill" style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
          <p className="mbti-question">{lang === 'zh' ? question.zh : question.en}</p>
          <div className="mbti-scale" role="radiogroup" aria-label={t('mbti.scaleLabel')}>
            {MBTI_SCALE_VALUES.map((value, i) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={currentAnswer === value}
                className={`mbti-scale-option ${currentAnswer === value ? 'mbti-scale-on' : ''}`}
                onClick={() => choose(value)}
              >
                <span className="mbti-scale-value">{value > 0 ? `+${value}` : value}</span>
                <span className="mbti-scale-word">{t(SCALE_LABEL_KEYS[i])}</span>
              </button>
            ))}
          </div>
          {error && <p className="error-text small" role="alert">{error}</p>}
          <div className="button-row">
            <button type="button" className="secondary-button compact" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
              {t('common.back')}
            </button>
            {index < total - 1 ? (
              <button type="button" className="primary-button compact" disabled={currentAnswer === null} onClick={() => setIndex((i) => i + 1)}>
                {t('mbti.next')}
              </button>
            ) : (
              <button type="button" className="primary-button compact" disabled={currentAnswer === null || phase === 'submitting'} onClick={() => void submitQuiz()}>
                {phase === 'submitting' ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
                {t('mbti.submit')}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'custom' && (
        <div className="mbti-custom">
          <h4 className="mbti-custom-title"><SlidersHorizontal size={15} aria-hidden="true" /> {t('mbti.customizeTitle')}</h4>
          <p className="muted small">{t('mbti.customHint')}</p>
          <label className="mbti-type-select">
            <span className="field-label">{t('mbti.typeLabel')}</span>
            <select className="text-input" value={liveType} onChange={(event) => applyType(event.target.value)}>
              {MBTI_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <div className="mbti-live-type" aria-live="polite">
            <span className="mbti-type-code">{liveType}</span>
          </div>
          <ul className="mbti-dimension-list mbti-slider-list">
            {MBTI_DIMENSIONS.map((dimension, dimensionIndex) => {
              const firstPole = [...dimension][0] as MbtiPole;
              const secondPole = [...dimension][1] as MbtiPole;
              const firstPercent = percents[dimensionIndex] ?? 50;
              return (
                <li key={dimension} className="mbti-dimension mbti-slider-row">
                  <div className="mbti-dimension-head">
                    <strong>{t(`mbti.dim${dimension}`)}</strong>
                    <span className="muted small">
                      {MBTI_POLE_LABELS[firstPole][lang]} {firstPercent}% · {MBTI_POLE_LABELS[secondPole][lang]} {100 - firstPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={firstPercent}
                    aria-label={t(`mbti.dim${dimension}`)}
                    onChange={(event) => setPercent(dimensionIndex, Number(event.target.value))}
                  />
                </li>
              );
            })}
          </ul>
          {error && <p className="error-text small" role="alert">{error}</p>}
          <div className="button-row">
            <button type="button" className="secondary-button compact" onClick={() => setPhase('idle')}>
              {t('common.back')}
            </button>
            <button type="button" className="primary-button compact" disabled={customSaving} onClick={() => void saveCustom()}>
              {customSaving ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {t('mbti.saveCustom')}
            </button>
          </div>
        </div>
      )}

      {phase === 'idle' && (
        <>
          {data?.result ? <MbtiResultView result={data.result} lang={lang} /> : <p className="muted small">{t('mbti.intro')}</p>}
          {notice && <p className="success-text small" role="status">{notice}</p>}
          {weeklyNotice && <p className="success-text small" role="status">{weeklyNotice}</p>}
          <div className="button-row">
            <button type="button" className="primary-button compact" onClick={startQuiz}>
              <RefreshCw size={15} aria-hidden="true" /> {data?.result ? t('mbti.retake') : t('mbti.start')}
            </button>
            <button type="button" className="secondary-button compact" onClick={startCustom}>
              <SlidersHorizontal size={15} aria-hidden="true" /> {t('mbti.customizeTitle')}
            </button>
            <button type="button" className="secondary-button compact" disabled={weeklyRunning} onClick={() => void runWeekly()}>
              {weeklyRunning ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <CalendarClock size={15} aria-hidden="true" />}
              {t('mbti.runWeekly')}
            </button>
          </div>
          <MbtiHistory history={history} lang={lang} />
        </>
      )}
    </section>
  );
}

/** Convert a persisted result back into first-pole percentages for the customizer sliders. */
function extractPercents(result: MbtiResult): number[] {
  return MBTI_DIMENSIONS.map((dimension) => {
    const score = result.dimensions.find((entry) => entry.dimension === dimension);
    if (!score) return 50;
    const firstPole = [...dimension][0];
    return score.pole === firstPole ? score.percent : 100 - score.percent;
  });
}

function MbtiResultView({ result, lang }: { result: MbtiResult; lang: 'en' | 'zh' }) {
  const { t } = useI18n();
  return (
    <div className="mbti-result">
      <div className="mbti-type-row">
        <span className="mbti-type-code">{result.type}</span>
        <span className="muted small">{t('mbti.resultCaption')}</span>
      </div>
      <ul className="mbti-dimension-list">
        {MBTI_DIMENSIONS.map((dimension) => {
          const score = result.dimensions.find((entry) => entry.dimension === dimension);
          if (!score) return null;
          const opposite = ([...dimension].find((letter) => letter !== score.pole) ?? score.pole) as MbtiPole;
          const poleLabel = MBTI_POLE_LABELS[score.pole as MbtiPole][lang];
          const oppositeLabel = MBTI_POLE_LABELS[opposite][lang];
          return (
            <li key={dimension} className="mbti-dimension">
              <div className="mbti-dimension-head">
                <strong>{t(`mbti.dim${dimension}`)}</strong>
                <span className="muted small">{poleLabel} {score.percent}% · {oppositeLabel} {100 - score.percent}%</span>
              </div>
              <div className="meter mbti-meter"><div style={{ width: `${score.percent}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MbtiHistory({ history, lang }: { history: MbtiHistoryEntry[]; lang: 'en' | 'zh' }) {
  const { t } = useI18n();
  if (history.length === 0) {
    return (
      <div className="mbti-history">
        <h4 className="mbti-history-title">{t('mbti.historyTitle')}</h4>
        <p className="muted small">{t('mbti.historyEmpty')}</p>
      </div>
    );
  }
  const sourceKey = (source: MbtiHistoryEntry['source']) => `mbti.source${source.charAt(0).toUpperCase()}${source.slice(1)}`;
  const locale = lang === 'zh' ? 'zh-CN' : 'en-US';
  return (
    <div className="mbti-history">
      <h4 className="mbti-history-title">{t('mbti.historyTitle')}</h4>
      <ul className="mbti-history-list">
        {history.map((entry) => (
          <li key={entry.historyId} className="mbti-history-row">
            <span className="mbti-history-type">{entry.typeCode}</span>
            <span className="muted small">{t(sourceKey(entry.source))}</span>
            <span className="muted small">{new Date(entry.createdAt).toLocaleString(locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
