// ABOUTME: My Digital Twin dashboard: profile, live status, customization, privacy controls and memory.

import { useCallback, useEffect, useState } from 'react';
import {
  Brain, Eye, EyeOff, LoaderCircle, Lock, MapPin, Pause, Pencil, Play, ShieldCheck, ShieldOff, Trash2, X,
} from 'lucide-react';
import {
  ARCHETYPES, COMMUNICATION_STYLES, INTEREST_POOL, LOCATION_MAP, RELATIONSHIP_PREFS,
  type AgentView, type CityState, type MemoryView, type UserProfileView,
} from '../contracts/domain';
import { api, type MeResponse, type MemoriesResponse } from './api';
import { LlmEngineCard } from './LlmEngineCard';

const VISIBLE_MEMORY_LIMIT = 8;

interface TwinPanelProps {
  me: MeResponse;
  city: CityState | null;
  equippedName: string | null;
  onChanged: () => void;
}

export function TwinPanel({ me, city, equippedName, onChanged }: TwinPanelProps) {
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
      setError(caught instanceof Error ? caught.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  const locationName = live?.locationKey ? LOCATION_MAP[live.locationKey].name : 'Walking between venues';

  return (
    <div className="twin-view">
      <section className="card twin-hero">
        <div className="twin-avatar" style={{ '--agent-color': agent.color } as React.CSSProperties}>
          <span aria-hidden="true">{agent.avatarEmoji}</span>
          {agent.equippedAssetId && <span className="equipped-badge" title={equippedName ?? 'Equipped item'}>✨</span>}
        </div>
        <div className="twin-headline">
          <div className="title-row">
            <h2>{agent.name}</h2>
            {agent.paused
              ? <span className="status-tag status-warn"><Pause size={13} aria-hidden="true" /> Paused</span>
              : <span className="status-tag status-ok"><Play size={13} aria-hidden="true" /> Exploring</span>}
          </div>
          <p className="muted">{agent.archetype} · {agent.communicationStyle} communicator · {agent.relationshipPref}</p>
          <p className="twin-bio">{agent.bio || 'No bio yet — edit your twin to add one.'}</p>
          <div className="live-status">
            <MapPin size={15} aria-hidden="true" />
            <span>{locationName}</span>
            <span className="status-divider">·</span>
            <em>{live?.activity ?? 'Exploring the city'}</em>
          </div>
        </div>
        <button type="button" className="secondary-button compact" onClick={() => setEditing(true)}>
          <Pencil size={15} aria-hidden="true" /> Customize
        </button>
      </section>

      <div className="twin-grid">
        <section className="card">
          <h3 className="card-title">Personality profile</h3>
          <ProfileList agent={agent} />
        </section>

        <section className="card">
          <h3 className="card-title"><Lock size={16} aria-hidden="true" /> Privacy &amp; autonomy controls</h3>
          <div className="toggle-list">
            <ToggleRow
              label="Pause digital twin"
              hint="A paused twin stands still and never starts conversations."
              checked={agent.paused}
              disabled={busy}
              onChange={(paused) => run(
                () => api.post(`/api/agents/${agent.agentId}/pause`, { paused }),
                paused ? 'Twin paused.' : 'Twin resumed.',
              )}
            />
            <ToggleRow
              label="Autonomous interactions"
              hint="Disable to stop the twin initiating social contact."
              checked={user.autonomousEnabled}
              disabled={busy}
              onChange={(enabled) => run(
                () => api.post('/api/me/autonomous', { enabled }),
                enabled ? 'Autonomous interactions enabled.' : 'Autonomous interactions disabled.',
              )}
            />
            <ToggleRow
              label="Data permission"
              hint="Revoking clears derived memories and import metadata immediately."
              checked={user.dataPermission}
              disabled={busy}
              onChange={(enabled) => run(
                () => api.post('/api/me/data-permission', { enabled }),
                enabled ? 'Data permission granted.' : 'Data permission revoked; derived data cleared.',
              )}
            />
          </div>
          <div className="privacy-actions">
            <button type="button" className="danger-button compact" disabled={busy || !user.importedAt}
              onClick={() => setConfirmWipe(true)}>
              <Trash2 size={15} aria-hidden="true" /> Delete imported data
            </button>
            <span className="muted small">{user.importedAt ? `Imported ${new Date(user.importedAt).toLocaleDateString()}` : 'No chat import stored'}</span>
          </div>
          {confirmWipe && (
            <div className="inline-confirm">
              <p>This removes import metadata and derived memories. The twin itself stays.</p>
              <div className="button-row">
                <button type="button" className="secondary-button compact" onClick={() => setConfirmWipe(false)}>Cancel</button>
                <button
                  type="button"
                  className="danger-button compact"
                  disabled={busy}
                  onClick={() => void run(async () => {
                    await api.delete('/api/me/imported-data');
                    setConfirmWipe(false);
                  }, 'Imported data deleted.')}
                >
                  Confirm delete
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <LlmEngineCard />

      <section className="card">
        <div className="card-head">
          <h3 className="card-title"><Brain size={16} aria-hidden="true" /> Social memory ({memories.length})</h3>
          <button
            type="button"
            className="ghost-button compact"
            disabled={busy || memories.length === 0}
            onClick={() => void run(
              () => api.delete(`/api/agents/${agent.agentId}/memories`),
              'Memory cleared.',
            )}
          >
            <Trash2 size={14} aria-hidden="true" /> Clear memory
          </button>
        </div>
        {memories.length === 0
          ? <p className="muted">No memories yet. They appear as your twin meets residents and reaches relationship milestones.</p>
          : (
            <>
              <ul className="memory-list">
                {memories.slice(0, VISIBLE_MEMORY_LIMIT).map((memory) => (
                  <li key={memory.memoryId} className={`memory-item memory-${memory.kind}`}>
                    <span className="memory-kind">{memory.kind}</span>
                    <span>{memory.content}</span>
                  </li>
                ))}
              </ul>
              {memories.length > VISIBLE_MEMORY_LIMIT && (
                <p className="muted small memory-overflow">…and {memories.length - VISIBLE_MEMORY_LIMIT} more memories. Clear memory to start fresh.</p>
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
}

function ProfileList({ agent }: { agent: AgentView }) {
  return (
    <div className="profile-list">
      <div><span className="muted">Interests</span>
        <div className="chip-row">{agent.interests.map((interest) => <span key={interest} className="chip chip-static">{interest}</span>)}</div>
      </div>
      <div><span className="muted">Traits</span>
        <div className="chip-row">{agent.traits.length > 0 ? agent.traits.map((trait) => <span key={trait} className="chip chip-static">{trait}</span>) : <span className="muted small">Not set</span>}</div>
      </div>
      <div><span className="muted">Boundaries</span>
        <div className="chip-row">{agent.boundaries.length > 0 ? agent.boundaries.map((boundary) => <span key={boundary} className="chip chip-boundary">{boundary}</span>) : <span className="muted small">Not set</span>}</div>
      </div>
      <div><span className="muted">Honesty rule</span>
        <p className="small">The twin represents you honestly, never invents personal facts, and cannot make binding romantic decisions on your behalf.</p>
      </div>
    </div>
  );
}

interface EditForm {
  name: string; bio: string; avatarEmoji: string; color: string;
  archetype: string; communicationStyle: string; relationshipPref: string;
  interests: string[]; traits: string; boundaries: string;
}

const EMOJI_CHOICES = ['🙂', '🌸', '🦊', '📚', '☕', '🎧', '🧭', '🎨', '🔬', '🌿', '🐝', '🌙'];
const COLOR_CHOICES = ['#5b8c7a', '#d9835f', '#7c8cd6', '#c07cd6', '#6384b8', '#7aa86b', '#b5844f', '#e58fb0'];

function EditTwinModal({ agent, onClose, onSaved }: { agent: AgentView; onClose: () => void; onSaved: () => void }) {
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
      setError('Name cannot be empty.');
      return;
    }
    if (form.interests.length === 0) {
      setError('Keep at least one interest.');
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
      setError(caught instanceof Error ? caught.message : 'Save failed.');
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card edit-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2>Customize your twin</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="modal-body">
          <div className="form-grid">
            <label className="field"><span className="field-label">Name</span>
              <input className="text-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="field"><span className="field-label">Archetype</span>
              <select className="text-input" value={form.archetype} onChange={(e) => setForm({ ...form, archetype: e.target.value })}>
                {ARCHETYPES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select></label>
            <label className="field"><span className="field-label">Communication style</span>
              <select className="text-input" value={form.communicationStyle} onChange={(e) => setForm({ ...form, communicationStyle: e.target.value })}>
                {COMMUNICATION_STYLES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select></label>
            <label className="field"><span className="field-label">Relationship preference</span>
              <select className="text-input" value={form.relationshipPref} onChange={(e) => setForm({ ...form, relationshipPref: e.target.value })}>
                {RELATIONSHIP_PREFS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select></label>
          </div>
          <span className="field-label">Interests</span>
          <div className="chip-picker">
            {INTEREST_POOL.map((interest) => (
              <button type="button" key={interest}
                className={`chip ${form.interests.includes(interest) ? 'chip-on' : ''}`}
                onClick={() => toggleInterest(interest)}>{interest}</button>
            ))}
          </div>
          <label className="field"><span className="field-label">Traits (comma separated)</span>
            <input className="text-input" value={form.traits} onChange={(e) => setForm({ ...form, traits: e.target.value })} /></label>
          <label className="field"><span className="field-label">Boundaries (comma separated)</span>
            <input className="text-input" value={form.boundaries} onChange={(e) => setForm({ ...form, boundaries: e.target.value })} /></label>
          <label className="field"><span className="field-label">Bio</span>
            <textarea className="text-area" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <span className="field-label">Avatar</span>
          <div className="emoji-row">
            {EMOJI_CHOICES.map((emoji) => (
              <button type="button" key={emoji} className={`emoji-choice ${form.avatarEmoji === emoji ? 'emoji-on' : ''}`}
                onClick={() => setForm({ ...form, avatarEmoji: emoji })}>{emoji}</button>
            ))}
          </div>
          <span className="field-label">Signature color</span>
          <div className="color-row">
            {COLOR_CHOICES.map((color) => (
              <button type="button" key={color} aria-label={`color ${color}`}
                className={`color-choice ${form.color === color ? 'color-on' : ''}`}
                style={{ background: color }} onClick={() => setForm({ ...form, color })} />
            ))}
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="button-row">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="button" className="primary-button" disabled={saving} onClick={save}>
              {saving ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
              Save changes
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
