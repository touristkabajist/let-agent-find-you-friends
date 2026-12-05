// ABOUTME: My Digital Twin dashboard: profile, live status, customization, privacy controls and memory.

import { useCallback, useEffect, useState } from 'react';
import {
  Brain, LoaderCircle, Lock, MapPin, Pause, Pencil, Play, ShieldCheck, Trash2, X,
} from 'lucide-react';
import type {
  AgentView, CityState, MemoryView, UserProfileView,
} from '../contracts/domain';
import { api, type MeResponse, type MemoriesResponse } from './api';
import { useI18n, ALL_ARCHETYPES, ALL_STYLES, ALL_PREFS, ALL_INTERESTS } from './i18n';
import { LlmEngineCard } from './LlmEngineCard';
import { MbtiTest } from './MbtiTest';

const VISIBLE_MEMORY_LIMIT = 8;

interface TwinPanelProps {
  me: MeResponse;
  city: CityState | null;
  equippedName: string | null;
  onChanged: () => void;
}

export function TwinPanel({ me, city, equippedName, onChanged }: TwinPanelProps) {
  const { t, venueName, localizeActivity, archetypeLabel, styleLabel, prefLabel, interestLabel, enumLabel, agentName, memoryText, profileText } = useI18n();
  const agent = me.agent;
  const user = me.user;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [memories, setMemories] = useState<MemoryView[]>([]);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const live = city?.agents.find((item) => item.agentId === agent?.agentId) ?? null;

  const loadMemories = useCallback(async () => {
    if (!agent) return;
    try {
      const response = await api.get<MemoriesResponse>(`/api/agents/${agent.agentId}/memories`);
      setMemories(response.memories);
    } catch {
      setMemories([]);
    }
  }, [agent]);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  if (!agent) return null;

  async function run(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      setNotice(successMessage);
      onChanged();
      await loadMemories();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('twin.actionFailed'));
    } finally {
      setBusy(false);
    }
  }

  const locationName = live?.locationKey ? venueName(live.locationKey) : t('twin.walkingBetween');

  return (
    <div className="twin-view">
      <section className="card twin-hero">
        <div className="twin-avatar" style={{ '--agent-color': agent.color } as React.CSSProperties}>
          <span aria-hidden="true">{agent.avatarEmoji}</span>
          {agent.equippedAssetId && <span className="equipped-badge" title={equippedName ?? t('twin.equippedTitle')}>✨</span>}
        </div>
        <div className="twin-headline">
          <div className="title-row">
            <h2>{agentName(agent.name)}</h2>
            {agent.paused
              ? <span className="status-tag status-warn"><Pause size={13} aria-hidden="true" /> {t('twin.paused')}</span>
              : <span className="status-tag status-ok"><Play size={13} aria-hidden="true" /> {t('twin.exploring')}</span>}
          </div>
          <p className="muted">{archetypeLabel(agent.archetype)} · {styleLabel(agent.communicationStyle)} · {prefLabel(agent.relationshipPref)}</p>
          <p className="twin-bio">{profileText(agent.bio) || t('twin.noBio')}</p>
          <div className="live-status">
            <MapPin size={15} aria-hidden="true" />
            <span>{locationName}</span>
            <span className="status-divider">·</span>
            <em>{live ? localizeActivity(live.activity, live.locationKey) : t('twin.exploringCity')}</em>
          </div>
        </div>
        <button type="button" className="secondary-button compact" onClick={() => setEditing(true)}>
          <Pencil size={15} aria-hidden="true" /> {t('twin.customize')}
        </button>
      </section>

      <div className="twin-grid">
        <section className="card">
          <h3 className="card-title">{t('twin.profileTitle')}</h3>
          <ProfileList agent={agent} />
        </section>

        <section className="card">
          <h3 className="card-title"><Lock size={16} aria-hidden="true" /> {t('twin.privacyTitle')}</h3>
          <div className="toggle-list">
            <ToggleRow
              label={t('twin.startLabel')}
              hint={t('twin.startHint')}
              checked={!agent.paused}
              disabled={busy}
              onChange={(running) => run(
                () => api.post(`/api/agents/${agent.agentId}/pause`, { paused: !running }),
                running ? t('twin.startOn') : t('twin.startOff'),
              )}
            />
            <ToggleRow
              label={t('twin.autonomousLabel')}
              hint={t('twin.autonomousHint')}
              checked={user.autonomousEnabled}
              disabled={busy}
              onChange={(enabled) => run(
                () => api.post('/api/me/autonomous', { enabled }),
                enabled ? t('twin.autonomousOn') : t('twin.autonomousOff'),
              )}
            />
            <ToggleRow
              label={t('twin.dataLabel')}
              hint={t('twin.dataHint')}
              checked={user.dataPermission}
              disabled={busy}
              onChange={(enabled) => run(
                () => api.post('/api/me/data-permission', { enabled }),
                enabled ? t('twin.dataOn') : t('twin.dataOff'),
              )}
            />
            <ToggleRow
              label={t('twin.knowledgeMatchingLabel')}
              hint={t('twin.knowledgeMatchingHint')}
              checked={user.knowledgeMatchingEnabled}
              disabled={busy || !user.dataPermission}
              onChange={(enabled) => run(
                () => api.post('/api/me/knowledge-matching', { enabled }),
                enabled ? t('twin.knowledgeMatchingOn') : t('twin.knowledgeMatchingOff'),
              )}
            />
          </div>
          <div className="privacy-actions">
            <button type="button" className="danger-button compact" disabled={busy || !user.importedAt}
              onClick={() => setConfirmWipe(true)}>
              <Trash2 size={15} aria-hidden="true" /> {t('twin.deleteImport')}
            </button>
            <span className="muted small">{user.importedAt ? t('twin.importedOn', { date: new Date(user.importedAt).toLocaleDateString() }) : t('twin.noImport')}</span>
          </div>
          {confirmWipe && (
            <div className="inline-confirm">
              <p>{t('twin.confirmWipe')}</p>
              <div className="button-row">
                <button type="button" className="secondary-button compact" onClick={() => setConfirmWipe(false)}>{t('common.cancel')}</button>
                <button
                  type="button"
                  className="danger-button compact"
                  disabled={busy}
                  onClick={() => void run(async () => {
                    await api.delete('/api/me/imported-data');
                    setConfirmWipe(false);
                  }, t('twin.importedDeleted'))}
                >
                  {t('twin.confirmDelete')}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <MbtiTest />

      <LlmEngineCard />

      <section className="card">
        <div className="card-head">
          <h3 className="card-title"><Brain size={16} aria-hidden="true" /> {t('twin.memoryTitle', { n: memories.length })}</h3>
          <button
            type="button"
            className="ghost-button compact"
            disabled={busy || memories.length === 0}
            onClick={() => void run(
              () => api.delete(`/api/agents/${agent.agentId}/memories`),
              t('twin.memoryCleared'),
            )}
          >
            <Trash2 size={14} aria-hidden="true" /> {t('twin.clearMemory')}
          </button>
        </div>
        {memories.length === 0
          ? <p className="muted">{t('twin.memoryEmpty')}</p>
          : (
            <>
              <ul className="memory-list">
                {memories.slice(0, VISIBLE_MEMORY_LIMIT).map((memory) => (
                  <li key={memory.memoryId} className={`memory-item memory-${memory.kind}`}>
                    <span className="memory-kind">{enumLabel('memoryKind', memory.kind)}</span>
                    <span>{memoryText(memory.content)}</span>
                  </li>
                ))}
              </ul>
              {memories.length > VISIBLE_MEMORY_LIMIT && (
                <p className="muted small memory-overflow">{t('twin.memoryOverflow', { n: memories.length - VISIBLE_MEMORY_LIMIT })}</p>
              )}
            </>
          )}
      </section>

      {notice && <p className="success-text" role="status">{notice}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}

      {editing && (
        <EditTwinModal
          agent={agent}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); onChanged(); void loadMemories(); }}
        />
      )}
    </div>
  );

  function ProfileList({ agent }: { agent: AgentView }) {
    return (
      <div className="profile-list">
        <div><span className="muted">{t('twin.interests')}</span>
          <div className="chip-row">{agent.interests.map((interest) => <span key={interest} className="chip chip-static">{interestLabel(interest)}</span>)}</div>
        </div>
        <div><span className="muted">{t('twin.traits')}</span>
          <div className="chip-row">{agent.traits.length > 0 ? agent.traits.map((trait) => <span key={trait} className="chip chip-static">{profileText(trait)}</span>) : <span className="muted small">{t('common.notSet')}</span>}</div>
        </div>
        <div><span className="muted">{t('twin.boundaries')}</span>
          <div className="chip-row">{agent.boundaries.length > 0 ? agent.boundaries.map((boundary) => <span key={boundary} className="chip chip-boundary">{profileText(boundary)}</span>) : <span className="muted small">{t('common.notSet')}</span>}</div>
        </div>
        <div><span className="muted">{t('twin.honestyTitle')}</span>
          <p className="small">{t('twin.honestyBody')}</p>
        </div>
      </div>
    );
  }
}

interface EditForm {
  name: string; bio: string; avatarEmoji: string; color: string;
  archetype: string; communicationStyle: string; relationshipPref: string;
  interests: string[]; traits: string; boundaries: string;
}

const EMOJI_CHOICES = ['🙂', '🌸', '🦊', '📚', '☕', '🎧', '🧭', '🎨', '🔬', '🌿', '🐝', '🌙'];
const COLOR_CHOICES = ['#5b8c7a', '#d9835f', '#7c8cd6', '#c07cd6', '#6384b8', '#7aa86b', '#b5844f', '#e58fb0'];

function EditTwinModal({ agent, onClose, onSaved }: { agent: AgentView; onClose: () => void; onSaved: () => void }) {
  const { t, archetypeLabel, styleLabel, prefLabel, interestLabel } = useI18n();
  const [form, setForm] = useState<EditForm>({
    name: agent.name,
    bio: agent.bio,
    avatarEmoji: agent.avatarEmoji,
    color: agent.color,
    archetype: agent.archetype,
    communicationStyle: agent.communicationStyle,
    relationshipPref: agent.relationshipPref,
    interests: agent.interests,
    traits: agent.traits.join(', '),
    boundaries: agent.boundaries.join(', '),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleInterest(interest: string) {
    setForm((current) => {
      const has = current.interests.includes(interest);
      const interests = has ? current.interests.filter((item) => item !== interest) : [...current.interests, interest].slice(0, 8);
      return { ...current, interests };
    });
  }

  async function save() {
    if (!form.name.trim()) {
      setError(t('twin.nameEmpty'));
      return;
    }
    if (form.interests.length === 0) {
      setError(t('twin.interestEmpty'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.patch(`/api/agents/${agent.agentId}`, {
        name: form.name.trim(),
        bio: form.bio,
        avatarEmoji: form.avatarEmoji,
        color: form.color,
        archetype: form.archetype,
        communicationStyle: form.communicationStyle,
        relationshipPref: form.relationshipPref,
        interests: form.interests,
        traits: form.traits.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 8),
        boundaries: form.boundaries.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 8),
      });
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('twin.saveFailed'));
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card edit-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2>{t('twin.editTitle')}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </header>
        <div className="modal-body">
          <div className="form-grid">
            <label className="field"><span className="field-label">{t('onboarding.twinName')}</span>
              <input className="text-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="field"><span className="field-label">{t('onboarding.archetype')}</span>
              <select className="text-input" value={form.archetype} onChange={(e) => setForm({ ...form, archetype: e.target.value })}>
                {ALL_ARCHETYPES.map((item) => <option key={item} value={item}>{archetypeLabel(item)}</option>)}
              </select></label>
            <label className="field"><span className="field-label">{t('onboarding.commStyle')}</span>
              <select className="text-input" value={form.communicationStyle} onChange={(e) => setForm({ ...form, communicationStyle: e.target.value })}>
                {ALL_STYLES.map((item) => <option key={item} value={item}>{styleLabel(item)}</option>)}
              </select></label>
            <label className="field"><span className="field-label">{t('onboarding.relPref')}</span>
              <select className="text-input" value={form.relationshipPref} onChange={(e) => setForm({ ...form, relationshipPref: e.target.value })}>
                {ALL_PREFS.map((item) => <option key={item} value={item}>{prefLabel(item)}</option>)}
              </select></label>
          </div>
          <span className="field-label">{t('onboarding.interestsLabel')}</span>
          <div className="chip-picker">
            {ALL_INTERESTS.map((interest) => (
              <button type="button" key={interest}
                className={`chip ${form.interests.includes(interest) ? 'chip-on' : ''}`}
                onClick={() => toggleInterest(interest)}>{interestLabel(interest)}</button>
            ))}
          </div>
          <label className="field"><span className="field-label">{t('onboarding.traitsLabel')}</span>
            <input className="text-input" value={form.traits} onChange={(e) => setForm({ ...form, traits: e.target.value })} /></label>
          <label className="field"><span className="field-label">{t('onboarding.boundariesLabel')}</span>
            <input className="text-input" value={form.boundaries} onChange={(e) => setForm({ ...form, boundaries: e.target.value })} /></label>
          <label className="field"><span className="field-label">{t('onboarding.bioLabel')}</span>
            <textarea className="text-area" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <span className="field-label">{t('onboarding.avatarLabel')}</span>
          <div className="emoji-row">
            {EMOJI_CHOICES.map((emoji) => (
              <button type="button" key={emoji} className={`emoji-choice ${form.avatarEmoji === emoji ? 'emoji-on' : ''}`}
                onClick={() => setForm({ ...form, avatarEmoji: emoji })}>{emoji}</button>
            ))}
          </div>
          <span className="field-label">{t('onboarding.colorLabel')}</span>
          <div className="color-row">
            {COLOR_CHOICES.map((color) => (
              <button type="button" key={color} aria-label={t('onboarding.colorAria', { color })}
                className={`color-choice ${form.color === color ? 'color-on' : ''}`}
                style={{ background: color }} onClick={() => setForm({ ...form, color })} />
            ))}
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="button-row">
            <button type="button" className="secondary-button" onClick={onClose}>{t('common.cancel')}</button>
            <button type="button" className="primary-button" disabled={saving} onClick={save}>
              {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
              {t('common.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, hint, checked, disabled, onChange }: {
  label: string; hint: string; checked: boolean; disabled: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <div className="toggle-row">
      <div>
        <strong>{label}</strong>
        <p className="muted small">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`switch ${checked ? 'switch-on' : ''}`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}
