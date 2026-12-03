// ABOUTME: Onboarding: chat-history import analysis, editable profile review and twin creation.

import { useMemo, useState } from 'react';
import {
  ArrowRight, FileUp, LoaderCircle, RefreshCw, ShieldCheck, Sparkles, WandSparkles,
} from 'lucide-react';
import {
  ARCHETYPES, COMMUNICATION_STYLES, INTEREST_POOL, RELATIONSHIP_PREFS, type ImportAnalysis,
} from '../contracts/domain';
import { api } from './api';

interface OnboardingProps {
  onCreated: () => void;
}

interface TwinForm {
  name: string;
  archetype: string;
  communicationStyle: string;
  relationshipPref: string;
  interests: string[];
  traits: string;
  boundaries: string;
  bio: string;
  avatarEmoji: string;
  color: string;
}

const EMOJI_CHOICES = ['🙂', '🌸', '🦊', '📚', '☕', '🎧', '🧭', '🎨', '🔬', '🌿', '🐝', '🌙'];
const COLOR_CHOICES = ['#5b8c7a', '#d9835f', '#7c8cd6', '#c07cd6', '#6384b8', '#7aa86b', '#b5844f', '#e58fb0'];

const SAMPLE_CHAT = `Hey! I finally finished that novel you recommended — the ending completely changed how I see the characters.
I spent Saturday morning at the café with a coffee and my journal, it was so peaceful.
Have you seen the new indie film at Lumen? The storytelling was incredible, I keep thinking about it.
I signed up for the community kitchen volunteering shift next week, feels good to help out.
My hiking trip last weekend was amazing — trails, forest views and barely any phone signal.
I love how art and philosophy ask the same big questions in different languages.
What did you think of the museum exhibition? I found the photography section genuinely moving.`;

function emptyForm(): TwinForm {
  return {
    name: '',
    archetype: ARCHETYPES[3],
    communicationStyle: 'thoughtful',
    relationshipPref: RELATIONSHIP_PREFS[1],
    interests: ['coffee', 'literature'],
    traits: '',
    boundaries: '',
    bio: '',
    avatarEmoji: '🙂',
    color: '#5b8c7a',
  };
}

export function Onboarding({ onCreated }: OnboardingProps) {
  const [step, setStep] = useState<'choose' | 'analyze' | 'form'>('choose');
  const [fileName, setFileName] = useState('chat-export.txt');
  const [chatText, setChatText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
  const [analyzeError, setAnalyzeError] = useState('');
  const [form, setForm] = useState<TwinForm>(emptyForm());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [imported, setImported] = useState(false);

  const interestPool = useMemo(() => [...INTEREST_POOL], []);

  async function runAnalysis() {
    setAnalyzing(true);
    setAnalyzeError('');
    try {
      const result = await api.post<ImportAnalysis>('/api/agents/import/analyze', {
        fileName,
        content: chatText,
      });
      setAnalysis(result);
      setForm((current) => ({
        ...current,
        archetype: result.archetype,
        communicationStyle: result.communicationStyle,
        interests: result.interests,
        traits: result.traits.join(', '),
        bio: 'A digital twin shaped by my real conversation patterns — reviewed and corrected by me.',
      }));
      setImported(true);
      setStep('form');
    } catch (error) {
      setAnalyzeError(error instanceof Error ? error.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  function toggleInterest(interest: string) {
    setForm((current) => {
      const has = current.interests.includes(interest);
      const interests = has
        ? current.interests.filter((item) => item !== interest)
        : [...current.interests, interest].slice(0, 8);
      return { ...current, interests };
    });
  }

  async function createTwin() {
    setSubmitError('');
    if (!form.name.trim()) {
      setSubmitError('Give your digital twin a name.');
      return;
    }
    if (form.interests.length === 0) {
      setSubmitError('Pick at least one interest so your twin can choose where to explore.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/api/agents', {
        name: form.name.trim(),
        archetype: form.archetype,
        communicationStyle: form.communicationStyle,
        relationshipPref: form.relationshipPref,
        interests: form.interests,
        traits: splitList(form.traits),
        boundaries: splitList(form.boundaries),
        bio: form.bio,
        avatarEmoji: form.avatarEmoji,
        color: form.color,
        imported,
      });
      onCreated();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not create the twin.');
      setSubmitting(false);
    }
  }

  return (
    <div className="onboarding-wrap">
      <div className="onboarding-card">
        <div className="onboarding-hero">
          <div className="onboarding-badge"><Sparkles size={16} /> Digital twin onboarding</div>
          <h1>Meet the city that socializes for you</h1>
          <p>
            Create an honest AI digital twin. It explores four cozy venues, starts real conversations,
            remembers residents, and brings you compatibility reports — you always make the final decision.
          </p>
        </div>

        {step === 'choose' && (
          <div className="onboarding-choices">
            <button type="button" className="choice-card" onClick={() => setStep('analyze')}>
              <FileUp size={26} aria-hidden="true" />
              <strong>Import chat history</strong>
              <span>We analyze only your communication patterns on-device, build a starter profile, and never store the raw conversations.</span>
            </button>
            <button
              type="button"
              className="choice-card"
              onClick={() => { setForm(emptyForm()); setImported(false); setStep('form'); }}
            >
              <WandSparkles size={26} aria-hidden="true" />
              <strong>Build manually</strong>
              <span>Choose personality, interests, style and boundaries yourself in a short guided form.</span>
            </button>
          </div>
        )}

        {step === 'analyze' && (
          <div className="analyze-panel">
            <label className="field-label" htmlFor="chat-file-name">Export file name (mock upload)</label>
            <input
              id="chat-file-name"
              className="text-input"
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
            />
            <label className="field-label" htmlFor="chat-content">Paste your own chat export text</label>
            <textarea
              id="chat-content"
              className="text-area"
              rows={9}
              placeholder="Paste exported messages here. Third-party contact details are detected and excluded automatically."
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
            />
            <button type="button" className="ghost-button" onClick={() => setChatText(SAMPLE_CHAT)}>
              <RefreshCw size={15} aria-hidden="true" /> Try a sample export
            </button>
            {analyzeError && <p className="error-text" role="alert">{analyzeError}</p>}
            <div className="button-row">
              <button type="button" className="secondary-button" onClick={() => setStep('choose')}>Back</button>
              <button type="button" className="primary-button" disabled={analyzing || chatText.trim().length < 20} onClick={runAnalysis}>
                {analyzing ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                Analyze and generate profile
              </button>
            </div>
            <p className="privacy-note"><ShieldCheck size={15} aria-hidden="true" /> Raw chat text is processed once, never persisted and never shown to other residents.</p>
          </div>
        )}

        {step === 'form' && (
          <div className="twin-form">
            {analysis && (
              <div className="analysis-box">
                <strong>Import analysis for {analysis.fileName}</strong>
                <ul>
                  {analysis.notes.map((note) => <li key={note}>{note}</li>)}
                </ul>
                <p className="privacy-note">{analysis.privacyNotice}</p>
              </div>
            )}
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Twin name</span>
                <input className="text-input" value={form.name} placeholder="e.g. Alex’s Twin"
                  onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Personality archetype</span>
                <select className="text-input" value={form.archetype}
                  onChange={(event) => setForm({ ...form, archetype: event.target.value })}>
                  {ARCHETYPES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Communication style</span>
                <select className="text-input" value={form.communicationStyle}
                  onChange={(event) => setForm({ ...form, communicationStyle: event.target.value })}>
                  {COMMUNICATION_STYLES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Relationship preference</span>
                <select className="text-input" value={form.relationshipPref}
                  onChange={(event) => setForm({ ...form, relationshipPref: event.target.value })}>
                  {RELATIONSHIP_PREFS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
            </div>

            <span className="field-label">Interests (up to 8 — these guide venue choices and topics)</span>
            <div className="chip-picker">
              {interestPool.map((interest) => (
                <button
                  type="button"
                  key={interest}
                  className={`chip ${form.interests.includes(interest) ? 'chip-on' : ''}`}
                  onClick={() => toggleInterest(interest)}
                >
                  {interest}
                </button>
              ))}
            </div>

            <div className="form-grid">
              <label className="field">
                <span className="field-label">Traits (comma separated)</span>
                <input className="text-input" value={form.traits} placeholder="curious, gentle, witty"
                  onChange={(event) => setForm({ ...form, traits: event.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Boundaries (comma separated)</span>
                <input className="text-input" value={form.boundaries} placeholder="no early socials, public venues only"
                  onChange={(event) => setForm({ ...form, boundaries: event.target.value })} />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Short bio</span>
              <textarea className="text-area" rows={3} value={form.bio}
                onChange={(event) => setForm({ ...form, bio: event.target.value })} />
            </label>

            <span className="field-label">Avatar</span>
            <div className="emoji-row">
              {EMOJI_CHOICES.map((emoji) => (
                <button type="button" key={emoji}
                  className={`emoji-choice ${form.avatarEmoji === emoji ? 'emoji-on' : ''}`}
                  onClick={() => setForm({ ...form, avatarEmoji: emoji })}>{emoji}</button>
              ))}
            </div>
            <span className="field-label">Signature color</span>
            <div className="color-row">
              {COLOR_CHOICES.map((color) => (
                <button type="button" key={color} aria-label={`color ${color}`}
                  className={`color-choice ${form.color === color ? 'color-on' : ''}`}
                  style={{ background: color }}
                  onClick={() => setForm({ ...form, color })} />
              ))}
            </div>

            {submitError && <p className="error-text" role="alert">{submitError}</p>}
            <div className="button-row">
              <button type="button" className="secondary-button" onClick={() => setStep(analysis ? 'analyze' : 'choose')}>Back</button>
              <button type="button" className="primary-button" disabled={submitting} onClick={createTwin}>
                {submitting ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
                Confirm and send my twin into the city
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function splitList(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 8);
}
