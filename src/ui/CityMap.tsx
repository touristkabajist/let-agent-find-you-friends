// ABOUTME: Top-down cozy city map: four venues, roads, decorations and live moving twin avatars.

import { useCallback, useEffect, useState } from 'react';
import {
  Building2, Coffee, Cross, Film, Footprints, Library, LoaderCircle, MapPin, MessagesSquare, Pause, Play, Users, X,
} from 'lucide-react';
import { LOCATIONS, LOCATION_MAP, type AgentView, type CityState, type LocationKey } from '../contracts/domain';
import { api, type LocationDetailResponse } from './api';
import { useI18n } from './i18n';

const VENUE_ICONS: Record<LocationKey, typeof Coffee> = {
  cafe: Coffee,
  bookstore: Library,
  cinema: Film,
  hospital: Cross,
};

const DECORATIONS: Array<{ emoji: string; x: number; y: number; size: number }> = [
  { emoji: '🌳', x: 8, y: 12, size: 26 }, { emoji: '🌲', x: 46, y: 10, size: 24 },
  { emoji: '⛲', x: 50, y: 47, size: 30 }, { emoji: '🌷', x: 12, y: 55, size: 18 },
  { emoji: '🌳', x: 88, y: 12, size: 26 }, { emoji: '🪴', x: 40, y: 84, size: 22 },
  { emoji: '💡', x: 47, y: 30, size: 18 }, { emoji: '💡', x: 47, y: 66, size: 18 },
  { emoji: '🌲', x: 90, y: 84, size: 24 }, { emoji: '🌷', x: 62, y: 88, size: 18 },
  { emoji: '🪑', x: 34, y: 40, size: 20 }, { emoji: '🚲', x: 58, y: 20, size: 20 },
];

interface CityMapProps {
  state: CityState | null;
  onTick: () => void;
  ticking: boolean;
}

export function CityMap({ state, onTick, ticking }: CityMapProps) {
  const { t, venueName, localizeActivity, venueAtmosphere, venueDescription, venuePurpose, topicLabel, agentName } = useI18n();
  const [selected, setSelected] = useState<LocationKey | null>(null);

  return (
    <div className="city-view">
      <div className="city-toolbar">
        <div className="city-stats">
          <span className="stat-pill"><Users size={15} aria-hidden="true" /> {state?.agents.length ?? 0} {t('city.residents')}</span>
          <span className="stat-pill"><MessagesSquare size={15} aria-hidden="true" /> {state?.activeConversationCount ?? 0} {t('city.liveTalks')}</span>
          <span className="stat-pill"><Footprints size={15} aria-hidden="true" /> {t('city.tick')} {state?.tick ?? 0}</span>
        </div>
        <button type="button" className="primary-button compact" onClick={onTick} disabled={ticking}>
          {ticking ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {t('city.advance')}
        </button>
      </div>

      <div className="city-board" aria-label={t('app.cityMapAria')}>
        <div className="road road-h" />
        <div className="road road-v" />
        <div className="road road-diag" />
        {DECORATIONS.map((decoration, index) => (
          <span
            key={index}
            className="decoration"
            style={{ left: `${decoration.x}%`, top: `${decoration.y}%`, fontSize: decoration.size }}
            aria-hidden="true"
          >
            {decoration.emoji}
          </span>
        ))}

        {LOCATIONS.map((location) => {
          const Icon = VENUE_ICONS[location.key];
          const inside = state?.agents.filter((agent) => agent.locationKey === location.key).length ?? 0;
          return (
            <button
              type="button"
              key={location.key}
              className="city-building"
              style={{ left: `${location.anchor.x}%`, top: `${location.anchor.y}%`, '--venue': location.color, '--venue-accent': location.accent } as React.CSSProperties}
              onClick={() => setSelected(location.key)}
              aria-label={venueName(location.key)}
            >
              <span className="building-roof"><Icon size={22} aria-hidden="true" /></span>
              <span className="building-name">{venueName(location.key)}</span>
              <span className="building-count">{inside} {t('city.inside')}</span>
            </button>
          );
        })}

        {(state?.agents ?? []).map((agent) => (
          <CityAgent key={agent.agentId} agent={agent} />
        ))}
      </div>

      <div className="city-legend">
        <span><span className="legend-dot legend-you" /> {t('city.legendYou')}</span>
        <span><span className="legend-dot" /> {t('city.legendResidents')}</span>
        <span><Pause size={13} aria-hidden="true" /> {t('city.legendPaused')}</span>
      </div>

      {selected && (
        <BuildingModal locationKey={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function CityAgent({ agent }: { agent: AgentView }) {
  const { t, localizeActivity, agentName } = useI18n();
  const [showName, setShowName] = useState(false);
  return (
    <div
      className={`city-agent ${agent.isUser ? 'is-user' : ''} ${agent.paused ? 'is-paused' : ''}`}
      style={{ left: `${agent.posX}%`, top: `${agent.posY}%`, '--agent-color': agent.color } as React.CSSProperties}
      onMouseEnter={() => setShowName(true)}
      onMouseLeave={() => setShowName(false)}
    >
      <span className="agent-avatar" aria-hidden="true">{agent.avatarEmoji}</span>
      {agent.isUser && <span className="agent-tag">{t('city.youTag')}</span>}
      {showName && (
        <span className="agent-tip">
          <strong>{agentName(agent.name)}</strong>
          <em>{localizeActivity(agent.activity, agent.locationKey)}</em>
        </span>
      )}
    </div>
  );
}

function BuildingModal({ locationKey, onClose }: { locationKey: LocationKey; onClose: () => void }) {
  const { t, venueName, venueAtmosphere, venueDescription, venuePurpose, topicLabel, agentName, duration } = useI18n();
  const location = LOCATION_MAP[locationKey];
  const [detail, setDetail] = useState<LocationDetailResponse | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      setDetail(await api.get<LocationDetailResponse>(`/api/locations/${locationKey}`));
    } catch {
      setFailed(true);
    }
  }, [locationKey]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card building-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head" style={{ '--venue-accent': location.accent } as React.CSSProperties}>
          <div>
            <span className="modal-kicker"><MapPin size={14} aria-hidden="true" /> {venueAtmosphere(locationKey)}</span>
            <h2>{venueName(locationKey)}</h2>
            <p>{venueDescription(locationKey)}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </header>

        <div className="modal-body">
          <section className="detail-section">
            <h3><Building2 size={16} aria-hidden="true" /> {t('city.socialPurpose')}</h3>
            <p className="muted">{venuePurpose(locationKey)}</p>
            <div className="chip-row">
              {location.topics.map((topic) => <span key={topic} className="chip chip-static">#{topicLabel(topic)}</span>)}
            </div>
          </section>

          <section className="detail-section">
            <h3><Users size={16} aria-hidden="true" /> {t('city.residentsNow', { n: detail?.agents.length ?? 0 })}</h3>
            {failed && <p className="error-text">{t('city.venueLoadFailed')} <button type="button" className="link-button" onClick={load}>{t('common.retry')}</button></p>}
            <div className="agent-chip-list">
              {(detail?.agents ?? []).map((agent) => (
                <span key={agent.agentId} className={`agent-chip ${agent.isUser ? 'agent-chip-user' : ''}`}>
                  <span aria-hidden="true">{agent.avatarEmoji}</span> {agentName(agent.name)}
                </span>
              ))}
              {(detail?.agents.length ?? 0) === 0 && !failed && <p className="muted">{t('city.residentsEmpty')}</p>}
            </div>
          </section>

          <section className="detail-section">
            <h3><MessagesSquare size={16} aria-hidden="true" /> {t('city.liveConversations')}</h3>
            <div className="venue-conversations">
              {(detail?.conversations ?? []).map((conversation) => (
                <article key={conversation.conversationId} className="conversation-card">
                  <div className="conversation-head">
                    <strong>{conversation.participants.map((p) => agentName(p.name)).join(' × ')}</strong>
                    <span className="stat-pill">{duration(conversation.meaningfulSeconds)} {t('city.meaningful')}</span>
                  </div>
                  <div className="bubble-list">
                    {conversation.messages.slice(-4).map((message) => (
                      <div key={message.messageId} className={`bubble ${message.kind === 'system' ? 'bubble-system' : ''}`} style={{ '--bubble': message.senderColor } as React.CSSProperties}>
                        <span className="bubble-sender">{message.senderEmoji} {agentName(message.senderName)}</span>
                        <span className="bubble-text">{message.content}</span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
              {(detail?.conversations.length ?? 0) === 0 && !failed && (
                <p className="muted">{t('city.talksEmpty')}</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
