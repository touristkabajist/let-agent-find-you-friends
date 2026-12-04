// ABOUTME: Conversation engine card: Host LLM status, mode toggle, model selection
// from the Host catalog, configurable conversation-start frequency and self-test.

import { useCallback, useEffect, useState } from 'react';
import { Cpu, FlaskConical, LoaderCircle, Save, Sparkles, TriangleAlert } from 'lucide-react';
import { MAX_START_INTERVAL_MINUTES, MIN_START_INTERVAL_MINUTES } from '../contracts/llm';
import { api, type LlmModelOption, type LlmStatus, type LlmTestResult } from './api';
import { useI18n } from './i18n';

export function LlmEngineCard() {
  const { t } = useI18n();
  const [status, setStatus] = useState<LlmStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<LlmTestResult | null>(null);
  const [models, setModels] = useState<LlmModelOption[] | null>(null);
  const [selectedModel, setSelectedModel] = useState('');
  const [modelSaving, setModelSaving] = useState(false);
  const [modelError, setModelError] = useState('');
  const [modelSaved, setModelSaved] = useState(false);
  const [intervalInput, setIntervalInput] = useState('');
  const [intervalSaving, setIntervalSaving] = useState(false);
  const [intervalError, setIntervalError] = useState('');
  const [intervalSaved, setIntervalSaved] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const next = await api.get<LlmStatus>('/api/llm/status');
      setStatus(next);
      setSelectedModel((current) => (current.trim() ? current : next.model ?? ''));
      setIntervalInput((current) => (current.trim() ? current : String(next.startIntervalMinutes)));
    } catch {
      setFailed(true);
    }
  }, []);

  const loadModels = useCallback(async () => {
    try {
      const response = await api.get<{ models: LlmModelOption[] }>('/api/llm/models');
      setModels(response.models);
    } catch {
      setModels(null);
    }
  }, []);

  useEffect(() => {
    void load();
    void loadModels();
    const timer = setInterval(() => void load(), 6000);
    return () => clearInterval(timer);
  }, [load, loadModels]);

  async function toggleMode() {
    if (!status) return;
    setToggling(true);
    try {
      await api.post('/api/llm/mode', { enabled: !status.enabled });
      await load();
    } finally {
      setToggling(false);
    }
  }

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      setTestResult(await api.post<LlmTestResult>('/api/llm/test'));
      await load();
    } catch (error) {
      setTestResult({ ok: false, error: error instanceof Error ? error.message : t('llm.testFailed') });
    } finally {
      setTesting(false);
    }
  }

  async function saveModel() {
    const model = selectedModel.trim();
    if (!model || model === status?.model) return;
    setModelSaving(true);
    setModelError('');
    setModelSaved(false);
    try {
      await api.put('/api/llm/model', { model });
      setModelSaved(true);
      await load();
    } catch (error) {
      setModelError(error instanceof Error ? error.message : t('llm.modelFailed'));
    } finally {
      setModelSaving(false);
    }
  }

  async function saveInterval() {
    setIntervalError('');
    setIntervalSaved(false);
    const minutes = Number(intervalInput);
    const min = status?.minIntervalMinutes ?? MIN_START_INTERVAL_MINUTES;
    if (!Number.isInteger(minutes) || minutes < min || minutes > MAX_START_INTERVAL_MINUTES) {
      setIntervalError(t('llm.intervalInvalid', {
        min,
        max: MAX_START_INTERVAL_MINUTES,
        unit: t('llm.intervalUnit'),
      }));
      return;
    }
    setIntervalSaving(true);
    try {
      const result = await api.put<{ minutes: number }>('/api/llm/start-interval', { minutes });
      setIntervalInput(String(result.minutes));
      setIntervalSaved(true);
      await load();
    } catch (error) {
      setIntervalError(error instanceof Error ? error.message : t('llm.intervalFailed'));
    } finally {
      setIntervalSaving(false);
    }
  }

  const modelDirty = selectedModel.trim().length > 0 && selectedModel !== (status?.model ?? '');

  return (
    <section className="card">
      <div className="card-head">
        <h3 className="card-title"><Cpu size={16} aria-hidden="true" /> {t('llm.title')}</h3>
        {status && (
          <span className={`status-tag ${status.available ? 'status-ok' : 'status-warn'}`}>
            {status.available ? <Sparkles size={13} aria-hidden="true" /> : <TriangleAlert size={13} aria-hidden="true" />}
            {status.enabled ? (status.available ? t('llm.live') : t('llm.fallback')) : t('llm.templatesOnly')}
          </span>
        )}
      </div>

      {failed && <p className="error-text" role="alert">{t('llm.unavailable')} <button type="button" className="link-button" onClick={load}>{t('common.retry')}</button></p>}

      {status && (
        <>
          <div className="toggle-row">
            <div>
              <strong>{t('llm.toggleLabel')}</strong>
              <p className="muted small">{t('llm.toggleHint')}</p>
              <p className="muted small">
                {t('llm.modelLine', {
                  model: status.model ?? 'doubao-seed-evolving',
                  by: status.lastServedBy === 'llm' ? t('llm.byLlm') : t('llm.byMock'),
                })}
              </p>
              {status.lastError && <p className="error-text small">{t('llm.lastError', { reason: status.lastError })}</p>}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={status.enabled}
              aria-label={t('llm.toggleLabel')}
              className={`switch ${status.enabled ? 'switch-on' : ''}`}
              disabled={toggling}
              onClick={() => void toggleMode()}
            >
              <span className="switch-knob" />
            </button>
          </div>

          <div className="llm-settings">
            <label className="llm-field">
              <span className="field-label">{t('llm.modelLabel')}</span>
              {models && models.length > 0 ? (
                <select
                  className="text-input"
                  value={selectedModel}
                  onChange={(event) => { setSelectedModel(event.target.value); setModelSaved(false); setModelError(''); }}
                >
                  {models.map((option) => <option key={option.id} value={option.id}>{option.id}</option>)}
                </select>
              ) : (
                <p className="muted small">{t('llm.modelsUnavailable')}</p>
              )}
              <span className="muted small">{t('llm.modelHint')}</span>
              <div className="llm-field-actions">
                <button type="button" className="secondary-button compact" disabled={!modelDirty || modelSaving} onClick={() => void saveModel()}>
                  {modelSaving ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
                  {t('llm.modelSave')}
                </button>
                {modelSaved && <span className="success-text small" role="status">{t('llm.modelSaved')}</span>}
                {modelError && <span className="error-text small" role="alert">{modelError}</span>}
              </div>
            </label>

            <label className="llm-field">
              <span className="field-label">{t('llm.intervalLabel')}</span>
              <span className="interval-input-row">
                <input
                  type="number"
                  className="text-input"
                  min={status.minIntervalMinutes}
                  max={MAX_START_INTERVAL_MINUTES}
                  step={1}
                  value={intervalInput}
                  onChange={(event) => { setIntervalInput(event.target.value); setIntervalSaved(false); setIntervalError(''); }}
                />
                <span className="interval-unit">{t('llm.intervalUnit')}</span>
              </span>
              <span className="muted small">
                {t('llm.intervalHint', { min: status.minIntervalMinutes, unit: t('llm.intervalUnit') })}
              </span>
              <div className="llm-field-actions">
                <button type="button" className="secondary-button compact" disabled={intervalSaving} onClick={() => void saveInterval()}>
                  {intervalSaving ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
                  {t('llm.intervalSave')}
                </button>
                {intervalSaved && <span className="success-text small" role="status">{t('llm.intervalSaved')}</span>}
                {intervalError && <span className="error-text small" role="alert">{intervalError}</span>}
              </div>
            </label>
          </div>

          <div className="llm-test">
            <button type="button" className="secondary-button compact" disabled={testing} onClick={() => void runTest()}>
              {testing ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <FlaskConical size={15} aria-hidden="true" />}
              {t('llm.testButton')}
            </button>
            {testResult && (
              <div className={`test-result ${testResult.ok ? 'test-ok' : 'test-fail'}`}>
                {testResult.ok
                  ? <p>“{testResult.text}” <span className="muted small">· {testResult.model ?? 'doubao-seed-evolving'}</span></p>
                  : <p className="error-text">{t('llm.testUnavailable', { error: testResult.error ?? '' })}</p>}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
