// ABOUTME: Social Activity feed: meetings, conversations, milestones, invitations and system notices.

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarHeart, LoaderCircle, Megaphone, MessagesSquare, Milestone, RefreshCw, Users,
} from 'lucide-react';
import type { FeedItemView } from '../contracts/domain';
import { api } from './api';
import { timeAgo } from './messages';

const KIND_ICON: Record<FeedItemView['kind'], typeof Users> = {
  meeting: Users,
  conversation: MessagesSquare,
  milestone: Milestone,
  invitation: CalendarHeart,
  business: Megaphone,
  system: RefreshCw,
};

export function Activity() {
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

  if (loading) return <div className="loading-state"><LoaderCircle size={22} className="spin" aria-hidden="true" /> Loading activity…</div>;
  if (failed) {
    return (
      <div className="empty-state">
        <p>Activity feed unavailable.</p>
        <button type="button" className="secondary-button" onClick={load}>Retry</button>
      </div>
    );
  }

  return (
    <div className="activity-view">
      <div className="view-head">
        <div>
          <h2>Your twin’s day in the city</h2>
          <p className="muted">Every meeting, meaningful talk and relationship milestone your digital twin creates while exploring.</p>
        </div>
        <button type="button" className="ghost-button compact" onClick={load} aria-label="Refresh feed">
          <RefreshCw size={15} aria-hidden="true" /> Refresh
        </button>
      </div>
      <ol className="feed-list">
        {feed.map((item) => {
          const Icon = KIND_ICON[item.kind] ?? MessagesSquare;
          return (
            <li key={item.feedId} className={`feed-item feed-${item.kind}`}>
              <span className="feed-icon"><Icon size={16} aria-hidden="true" /></span>
              <div className="feed-body">
                <p>{item.text}</p>
                <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
              </div>
              <span className="feed-kind">{item.kind}</span>
            </li>
          );
        })}
        {feed.length === 0 && <li className="muted">No activity yet — the city comes alive as residents start talking.</li>}
      </ol>
    </div>
  );
}
