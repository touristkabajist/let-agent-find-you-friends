// ABOUTME: Conversation engine card: Host LLM status, mode toggle and connectivity self-test.

import { useCallback, useEffect, useState } from 'react';
import { Cpu, FlaskConical, LoaderCircle, Sparkles, TriangleAlert } from 'lucide-react';
import { api, type LlmStatus, type LlmTestResult } from './api';
import { useI18n } from './i18n';
import { WORKBENCH_LLM_MODEL } from '../contracts/llm';

export function LlmEngineCard() {
  const { t } = useI18n();
  const [status, setStatus] = useState<LlmStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<LlmTestResult | null>(null);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      setStatus(await api.get<LlmStatus>('/api/llm/status'));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 6000);
    return () => clearInterval(timer);
  }, [load]);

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
                  model: status.model ?? WORKBENCH_LLM_MODEL,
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

          <div className="llm-test">
            <button type="button" className="secondary-button compact" disabled={testing} onClick={() => void runTest()}>
              {testing ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <FlaskConical size={15} aria-hidden="true" />}
              {t('llm.testButton')}
            </button>
            {testResult && (
              <div className={`test-result ${testResult.ok ? 'test-ok' : 'test-fail'}`}>
                {testResult.ok
                  ? <p>“{testResult.text}” <span className="muted small">· {testResult.model ?? WORKBENCH_LLM_MODEL}</span></p>
                  : <p className="error-text">{t('llm.testUnavailable', { error: testResult.error ?? '' })}</p>}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
