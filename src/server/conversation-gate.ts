// ABOUTME: Wall-clock rate gate for conversation initiation. When the conversation
// provider is backed by the Host LLM, the simulation may start at most one new
// conversation per configured interval, city-wide. The interval source may be a
// fixed number or a live getter (settings-backed), and the clock is injectable so
// the gate stays unit-testable without real timers. Pure module: no database,
// Host SDK or TypeScript parameter properties (Node strip-only mode compatible).

/** Default wall-clock interval between two LLM-backed conversation starts. */
export const MIN_CONVERSATION_START_INTERVAL_MS = 60_000;

type IntervalSource = number | (() => number);

export class ConversationStartGate {
  private lastStartedAt: number | null = null;
  private intervalSource: IntervalSource;
  private readonly clock: () => number;

  constructor(
    intervalSource: IntervalSource = MIN_CONVERSATION_START_INTERVAL_MS,
    clock: () => number = Date.now,
  ) {
    this.intervalSource = intervalSource;
    this.clock = clock;
  }

  /** Live interval in milliseconds; invalid sources fall back to the default. */
  private currentIntervalMs(): number {
    const raw = typeof this.intervalSource === 'function' ? this.intervalSource() : this.intervalSource;
    return Number.isFinite(raw) && raw > 0 ? raw : MIN_CONVERSATION_START_INTERVAL_MS;
  }

  /** True when no start has been recorded, or the cooldown window has elapsed. */
  canStart(now: number = this.clock()): boolean {
    if (this.lastStartedAt === null) return true;
    return now - this.lastStartedAt >= this.currentIntervalMs();
  }

  /** Record a conversation start, sliding the cooldown window forward. */
  markStarted(now: number = this.clock()): void {
    this.lastStartedAt = now;
  }

  /** Swap the interval source at runtime (settings-driven reconfiguration). */
  setIntervalSource(source: IntervalSource): void {
    this.intervalSource = source;
  }

  /** Observability hook: milliseconds until the next start is allowed. */
  msUntilNextStart(now: number = this.clock()): number {
    if (this.lastStartedAt === null) return 0;
    return Math.max(0, this.currentIntervalMs() - (now - this.lastStartedAt));
  }
}
