// ABOUTME: Social Activity feed: meetings, conversations, milestones, invitations and system notices.

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarHeart, LoaderCircle, Megaphone, MessagesSquare, Milestone, RefreshCw, Users,
} from 'lucide-react';
import type { FeedItemView } from '../contracts/domain';
import { api } from './api';
import { useI18n } from './i18n';

const KIND_ICON: Record<FeedItemView['kind'], typeof Users> = {
  meeting: Users,
  conversation: MessagesSquare,
  milestone: Milestone,
  invitation: CalendarHeart,
  business: Megaphone,
  system: RefreshCw,
};

export function Activity() {
  const { t, timeAgo, enumLabel, feedText } = useI18n();
  const [feed, setFeed] = useState<FeedItemView[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get<{ feed: FeedItemView[] }>('/api/feed?limit=60');
      setFeed(response.feed);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> {t('activity.loading')}</div>;
  if (failed) {
    return (
      <div className="empty-state">
        <p>{t('activity.unavailable')}</p>
        <button type="button" className="secondary-button" onClick={load}>{t('common.retry')}</button>
      </div>
    );
  }

  return (
    <div className="activity-view">
      <div className="view-head">
        <div>
          <h2>{t('activity.title')}</h2>
          <p className="muted">{t('activity.subtitle')}</p>
        </div>
        <button type="button" className="ghost-button compact" onClick={load} aria-label={t('activity.refreshAria')}>
          <RefreshCw size={15} aria-hidden="true" /> {t('activity.refresh')}
        </button>
      </div>
      <ol className="feed-list">
        {feed.map((item) => {
          const Icon = KIND_ICON[item.kind] ?? MessagesSquare;
          return (
            <li key={item.feedId} className={`feed-item feed-${item.kind}`}>
              <span className="feed-icon"><Icon size={16} aria-hidden="true" /></span>
              <div className="feed-body">
                <p>{feedText(item)}</p>
                <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
              </div>
              <span className="feed-kind">{enumLabel('feedKind', item.kind)}</span>
            </li>
          );
        })}
        {feed.length === 0 && <li className="muted">{t('activity.empty')}</li>}
      </ol>
    </div>
  );
}
