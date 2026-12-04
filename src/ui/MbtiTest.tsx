// ABOUTME: MBTI-style four-dimension personality assessment card. Renders the
// bilingual original question bank from contracts/mbti.ts, collects seven-point
// Likert answers, submits them to the scoring route and displays the four-letter
// type with per-dimension bars. Progress and answers survive language switches.

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react';
import {
  MBTI_DIMENSIONS, MBTI_POLE_LABELS, MBTI_QUESTIONS, MBTI_SCALE_VALUES,
  type MbtiPole,
} from '../contracts/mbti';
import { api, type MbtiResponse, type MbtiResult } from './api';
import { useI18n } from './i18n';

type Phase = 'idle' | 'quiz' | 'submitting';

const SCALE_LABEL_KEYS = [
  'mbti.scale0', 'mbti.scale1', 'mbti.scale2', 'mbti.scale3',
  'mbti.scale4', 'mbti.scale5', 'mbti.scale6',
] as const;

export function MbtiTest() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<MbtiResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const response = await api.get<MbtiResponse>('/api/mbti');
      setData(response);
      setAnswers(Array.from({ length: response.questionCount }, () => null));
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
    setPhase('quiz');
  }

  function choose(value: number) {
    setAnswers((current) => current.map((item, i) => (i === index ? value : item)));
  }

  async function submit() {
    if (answers.some((answer) => answer === null)) return;
    setPhase('submitting');
    setError('');
    try {
      const response = await api.post<MbtiResponse>('/api/mbti/answers', { answers: answers as number[] });
      setData(response);
      setPhase('idle');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('mbti.submitFailed'));
      setPhase('quiz');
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
              <button type="button" className="primary-button compact" disabled={currentAnswer === null || phase === 'submitting'} onClick={() => void submit()}>
                {phase === 'submitting' ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
                {t('mbti.submit')}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'idle' && (
        <>
          {data?.result ? <MbtiResultView result={data.result} lang={lang} /> : <p className="muted small">{t('mbti.intro')}</p>}
          <div className="button-row">
            <button type="button" className="primary-button compact" onClick={startQuiz}>
              <RefreshCw size={15} aria-hidden="true" /> {data?.result ? t('mbti.retake') : t('mbti.start')}
            </button>
          </div>
        </>
      )}
    </section>
  );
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
