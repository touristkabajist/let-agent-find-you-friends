// ABOUTME: Conversation providers behind a swappable async interface.
// The deterministic mock runs offline; the Host LLM provider generates live dialogue.
// Simulation, scoring and routing layers never depend on the concrete provider.

import type { CommunicationStyle, LocationKey } from '../contracts/domain.ts';
import { FAVORITE_BOOKS_TOPIC, LOCATION_MAP } from '../contracts/domain.ts';
import { pickOne } from './util.ts';

export interface SpeakerProfile {
  agentId: string;
  name: string;
  archetype: string;
  communicationStyle: string;
  interests: string[];
}

export interface RecentMessage {
  senderName: string;
  content: string;
}

export interface DialogContext {
  speaker: SpeakerProfile;
  other: SpeakerProfile;
  location: LocationKey;
  sharedInterests: string[];
  used: Set<string>;
  rng: () => number;
  turn: number;
  recentMessages: RecentMessage[];
  /**
   * The recorded conversation topic. Live simulation passes the stored topic so both
   * the LLM prompt and the mock bank stay on-subject; seed/backfill paths omit it and
   * keep the original interest-weighted selection.
   */
  topic?: string;
}

export interface ConversationProvider {
  readonly name: string;
  opener(ctx: DialogContext): Promise<string>;
  reply(ctx: DialogContext, previousContent: string): Promise<string>;
  closing(ctx: DialogContext): Promise<string>;
  /**
   * Whether live Host LLM calls back this provider. When true, the simulation
   * throttles new conversation starts to at most one per minute; mock-only
   * providers omit the method and pairing stays unthrottled.
   */
  isLlmEnabled?(): boolean;
}

/** Simulated minutes of meaningful exchange that produce a full duration score. */
export const DURATION_FULL_SCALE = 900;

export function durationScore(meaningfulSeconds: number): number {
  return Math.max(0, Math.min(1, meaningfulSeconds / DURATION_FULL_SCALE));
}

/** Which venue each interest tends to pull an agent toward. */
export const INTEREST_LOCATION: Record<string, LocationKey> = {
  coffee: 'cafe', cooking: 'cafe', food: 'cafe', travel: 'cafe', gaming: 'cinema',
  literature: 'bookstore', philosophy: 'bookstore', science: 'bookstore', history: 'bookstore',
  writing: 'bookstore', technology: 'bookstore', art: 'bookstore', design: 'bookstore',
  movies: 'cinema', music: 'cinema', photography: 'cinema',
  volunteering: 'hospital', fitness: 'hospital', nature: 'hospital', hiking: 'hospital',
};

export function locationAffinity(agent: SpeakerProfile, location: LocationKey): number {
  let score = 1;
  for (const interest of agent.interests) {
    if (INTEREST_LOCATION[interest] === location) score += 1.4;
  }
  return score;
}

export interface TopicBank {
  topic: string;
  lines: string[];
  questions: string[];
}

/**
 * Player-initiated bookstore topic bank. Exported for contract tests; the simulation
 * pins this topic whenever the user's own Virtual Me takes part in a bookstore talk.
 */
export const FAVORITE_BOOKS_BANK: TopicBank = {
  topic: FAVORITE_BOOKS_TOPIC,
  lines: [
    'There is always one shelf I make a beeline for before I look at anything else.',
    'The books I re-read say more about me than the ones I only display on the shelf.',
    'I love hearing which book someone would hand to a stranger to explain who they are.',
  ],
  questions: [
    'Which book have you re-read the most, and what keeps pulling you back to it?',
    'If you had to pick one favorite book to represent you, which would it be?',
  ],
};

/**
 * Probability that a non-first player-involving bookstore conversation still opens on
 * the favorite-books topic. First meetings in the bookstore are always 100% pinned.
 */
export const FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE = 0.5;

export interface ConversationTopicInput {
  location: LocationKey;
  involvesUserAgent: boolean;
  /** True when the two residents have no relationship row yet, i.e. their first meeting. */
  firstMeeting: boolean;
  rng: () => number;
  venueTopics: readonly string[];
}

/**
 * Player-initiated topic rule for bookstore talks:
 * - a first meeting in the bookstore is 100% pinned to the favorite-books topic;
 * - later player-involving bookstore talks trigger it randomly instead of pinning every chat;
 * - NPC-only pairings and every other venue keep the regular venue-topic draw.
 * The favorite-books topic only enters through this rule, so it can never fire for NPCs.
 */
export function chooseConversationTopic(input: ConversationTopicInput): string {
  const { location, involvesUserAgent, firstMeeting, rng, venueTopics } = input;
  if (location === 'bookstore' && involvesUserAgent) {
    if (firstMeeting || rng() < FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE) {
      return FAVORITE_BOOKS_TOPIC;
    }
  }
  const regularTopics = venueTopics.filter((topic) => topic !== FAVORITE_BOOKS_TOPIC);
  const pool = regularTopics.length > 0 ? regularTopics : venueTopics;
  return pickOne(rng, pool);
}

const BANKS: Record<LocationKey, TopicBank[]> = {
  cafe: [
    {
      topic: 'coffee',
      lines: [
        'The oat latte here tastes like a warm hug — I keep coming back for it.',
        'I used to drink coffee purely for caffeine, but lately I have started actually tasting it.',
        'There is a corner table by the window that feels like it was made for slow mornings.',
      ],
      questions: [
        'Are you a coffee ritual person, or do you just grab whatever is closest?',
        'What is your absolutely non-negotiable order at a café like this?',
      ],
    },
    {
      topic: 'daily life',
      lines: [
        'My weekdays are pretty structured, so I protect my weekend mornings like a tiny vacation.',
        'I have been trying to leave more blank space in my calendar — boredom is where ideas show up.',
        'Small routines matter to me more than big plans these days.',
      ],
      questions: [
        'What does a perfect unplanned day look like for you?',
        'Is there a little daily habit that makes your whole week better?',
      ],
    },
    {
      topic: 'hobbies',
      lines: [
        'I recently picked up {interest} again and forgot how much headspace it gives me.',
        'Friends say my hobby list is too long, but curiosity keeps winning.',
        'I love hearing what people do when nobody is asking them to be productive.',
      ],
      questions: [
        'Which hobby could you talk about for an hour without any preparation?',
        'Is there something you have always wanted to try but never made time for?',
      ],
    },
    {
      topic: 'travel',
      lines: [
        'I prefer slow trips — one neighborhood, a local café, and no checklist.',
        'The best souvenir I bring home is usually a new walking route idea.',
      ],
      questions: [
        'Mountains, coastlines, or city streets — where do you recharge best?',
      ],
    },
  ],
  bookstore: [
    FAVORITE_BOOKS_BANK,
    {
      topic: 'literature',
      lines: [
        'I judge a bookstore by its quiet corners first and its bestseller table second.',
        'A novel that ends well but haunts you for weeks is my definition of great writing.',
        'I keep a notebook of sentences that stop me mid-page.',
      ],
      questions: [
        'Which book changed how you talk to yourself?',
        'Do you re-read favorites, or is every reading slot reserved for something new?',
      ],
    },
    {
      topic: 'philosophy',
      lines: [
        'I keep returning to the question of what makes a day feel meaningfully spent.',
        'Most of my opinions soften when I actually sit with someone else’s reasoning.',
        'Stoicism is useful, but I think curiosity is the underrated virtue.',
      ],
      questions: [
        'What is an idea you used to reject and now quietly agree with?',
        'Do you think people change their minds through arguments or through experiences?',
      ],
    },
    {
      topic: 'science',
      lines: [
        'The scale of the universe is the only thing that reliably shrinks my worries.',
        'I love explanations that make something complicated suddenly feel obvious.',
      ],
      questions: [
        'Which scientific idea feels almost like magic to you?',
      ],
    },
    {
      topic: 'art and culture',
      lines: [
        'Art that I disagree with still teaches me something about my own taste.',
        'Museums feel like time machines with better lighting.',
      ],
      questions: [
        'What artwork — painting, film, album — do you wish more people knew about?',
      ],
    },
  ],
  cinema: [
    {
      topic: 'movies',
      lines: [
        'I will always choose a well-told small story over a loud big one.',
        'The opening ten minutes of a film tell you whether the director respects your time.',
        'I love movies where characters are allowed to be inconsistent, like real people.',
      ],
      questions: [
        'What film have you rewatched the most, and what keeps pulling you back?',
        'Do you read reviews before watching, or go in completely blind?',
      ],
    },
    {
      topic: 'storytelling',
      lines: [
        'A great ending should feel surprising on the surface and inevitable underneath.',
        'Stories are how we rehearse lives we will never get to live.',
      ],
      questions: [
        'Which matters more to you — plot momentum or character depth?',
      ],
    },
    {
      topic: 'music and mood',
      lines: [
        'Soundtracks do half the emotional work and get almost none of the credit.',
        'I have separate playlists for walking, focusing, and feeling nostalgic on purpose.',
      ],
      questions: [
        'What song instantly transports you back to a specific year?',
      ],
    },
    {
      topic: 'shared screenings',
      lines: [
        'Watching something in a room full of strangers who laugh at the same beat is underrated.',
        'I would love to compare notes right after the credits instead of waiting days.',
      ],
      questions: [
        'Would you join a small screening club here if we picked films together?',
      ],
    },
  ],
  hospital: [
    {
      topic: 'volunteering',
      lines: [
        'Volunteering taught me that showing up consistently matters more than grand gestures.',
        'The community kitchen runs on quiet reliability, and I find that genuinely moving.',
      ],
      questions: [
        'Have you ever volunteered somewhere that changed how you see your own routine?',
      ],
    },
    {
      topic: 'community',
      lines: [
        'A city feels safer when neighbors know at least one thing about each other.',
        'Small kindnesses compound — most people just never get to see the totals.',
      ],
      questions: [
        'What kind of community event would you actually clear your calendar for?',
      ],
    },
    {
      topic: 'wellbeing habits',
      lines: [
        'Sleep, walks, and honest conversations are the boring backbone of my good days.',
        'I treat rest as maintenance, not a reward for being productive.',
      ],
      questions: [
        'What is one healthy habit that actually stuck for you?',
      ],
    },
    {
      topic: 'mutual support',
      lines: [
        'Asking for help is a skill, and I am still a beginner at it.',
        'The best support I ever received was someone simply listening without fixing anything.',
      ],
      questions: [
        'How do you usually signal that you are having a hard day?',
      ],
    },
  ],
};

const STYLE_FLAVOR: Record<CommunicationStyle, { prefixes: string[]; suffixes: string[] }> = {
  thoughtful: {
    prefixes: ['I have been turning this over, and', 'Honestly, after thinking about it,'],
    suffixes: ['— at least that is how it looks from where I stand.', 'though I am still making up my mind.'],
  },
  playful: {
    prefixes: ['Okay, picture this:', 'Fun fact about me:'],
    suffixes: ['Try not to judge me too hard!', '…yes, I have given this way too much thought.'],
  },
  direct: {
    prefixes: ['Straight answer:', 'Here is where I land:'],
    suffixes: ['That is genuinely my view.', 'No long story attached.'],
  },
  gentle: {
    prefixes: ['This might sound soft, but', 'In my own quiet way,'],
    suffixes: ['I hope that does not sound strange.', 'take that with whatever weight fits.'],
  },
  witty: {
    prefixes: ['Consider this my two cents, adjusted for inflation:', 'Spoiler alert:'],
    suffixes: ['insert thoughtful nod here.', 'the crowd goes mild.'],
  },
};

const OPENERS: Record<LocationKey, string[]> = {
  cafe: [
    'Hi {b}, mind if I share this table? The café is buzzing today.',
    'Hey {b}, I spotted you from the counter — hope a quick hello is not too forward.',
  ],
  bookstore: [
    'Hello {b}, you seem as happily lost in this section as I am.',
    'Excuse me {b}, I could not help noticing the books you are browsing.',
  ],
  cinema: [
    'Hey {b}, are you here for the evening screening too?',
    'Hi {b}, the lobby is packed — mind if I wait for the doors with you?',
  ],
  hospital: [
    'Hi {b}, thanks for joining the community shift today.',
    'Hello {b}, it is good to see another volunteer face this morning.',
  ],
};

const CLOSINGS = [
  'This conversation flew by — I would genuinely love to continue it another day.',
  'I have to head out, but I am noting this down so we can pick it up next time.',
  'Talking with you felt unusually easy. Let us do this again soon.',
  'I should get moving, but consider this an open invitation for round two.',
];

function fill(template: string, ctx: DialogContext): string {
  const interest = ctx.sharedInterests.length > 0
    ? pickOne(ctx.rng, ctx.sharedInterests)
    : pickOne(ctx.rng, ctx.speaker.interests.length > 0 ? ctx.speaker.interests : ['learning new things']);
  return template
    .replaceAll('{a}', ctx.speaker.name)
    .replaceAll('{b}', ctx.other.name)
    .replaceAll('{interest}', interest)
    .replaceAll('{topic}', LOCATION_MAP[ctx.location].topics[0] ?? 'life');
}

function unique(ctx: DialogContext, candidate: string): string {
  let content = candidate;
  let attempt = 0;
  while (ctx.used.has(content) && attempt < 4) {
    const flavor = STYLE_FLAVOR[styleKey(ctx.speaker.communicationStyle)].suffixes[attempt % 2];
    content = `${candidate} ${flavor}`;
    attempt += 1;
  }
  if (ctx.used.has(content)) content = `${candidate} (${ctx.turn + 1})`;
  ctx.used.add(content);
  return content;
}

function styleKey(style: string): CommunicationStyle {
  const keys = Object.keys(STYLE_FLAVOR) as CommunicationStyle[];
  return (keys as string[]).includes(style) ? (style as CommunicationStyle) : 'thoughtful';
}

function withFlavor(ctx: DialogContext, base: string): string {
  const flavor = STYLE_FLAVOR[styleKey(ctx.speaker.communicationStyle)];
  const roll = ctx.rng();
  if (roll < 0.35) return unique(ctx, `${pickOne(ctx.rng, flavor.prefixes)} ${base.charAt(0).toLowerCase()}${base.slice(1)}`);
  if (roll < 0.55) return unique(ctx, `${base} ${pickOne(ctx.rng, flavor.suffixes)}`);
  return unique(ctx, base);
}

function chooseBank(ctx: DialogContext): TopicBank {
  const banks = BANKS[ctx.location];
  // A pinned conversation topic (e.g. the player's favorite-books bookstore talk) wins
  // over interest-weighted selection so mock dialogue stays on the recorded topic.
  if (ctx.topic) {
    const pinned = banks.find((bank) => bank.topic === ctx.topic);
    if (pinned) return pinned;
  }
  const weights = banks.map((bank) => {
    let weight = 1;
    for (const interest of ctx.sharedInterests) {
      if (bank.topic.includes(interest) || interest.includes(bank.topic.split(' ')[0])) weight += 2;
    }
    return weight;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = ctx.rng() * total;
  for (let i = 0; i < banks.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return banks[i];
  }
  return banks[0];
}

export const mockConversationProvider: ConversationProvider = {
  name: 'mock-template-provider-v1',

  async opener(ctx) {
    const template = pickOne(ctx.rng, OPENERS[ctx.location]);
    return unique(ctx, fill(template, ctx));
  },

  async reply(ctx, previousContent) {
    const bank = chooseBank(ctx);
    const wantQuestion = ctx.turn % 2 === 1 || previousContent.endsWith('?');
    const pool = wantQuestion && bank.questions.length > 0 ? bank.questions : bank.lines;
    return withFlavor(ctx, fill(pickOne(ctx.rng, pool), ctx));
  },

  async closing(ctx) {
    return withFlavor(ctx, fill(pickOne(ctx.rng, CLOSINGS), ctx));
  },
};

export interface QualityComponents {
  reciprocity: number;
  depth: number;
  engagement: number;
  continuity: number;
  quality: number;
}

const DEEP_TOKENS = ['because', 'feel', 'think', 'believe', 'value', 'perspective', 'meaning', 'experience', 'idea', 'why', 'story', 'opinion', 'remember', 'learned'];

function tokens(content: string): Set<string> {
  return new Set(
    content.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((word) => word.length > 3),
  );
}

/**
 * Quality is measured from observable message features, never from idle time:
 * balanced turn-taking, depth cues, engagement signals and topic continuity.
 */
export function scoreDialog(
  messages: Array<{ senderId: string; content: string; kind: string }>,
  sharedInterests: string[],
): QualityComponents {
  const dialog = messages.filter((message) => message.kind === 'dialog');
  if (dialog.length < 2) {
    return { reciprocity: 0, depth: 0, engagement: 0, continuity: 0, quality: 0 };
  }
  let alternations = 0;
  for (let i = 1; i < dialog.length; i += 1) {
    if (dialog[i].senderId !== dialog[i - 1].senderId) alternations += 1;
  }
  const reciprocity = alternations / (dialog.length - 1);

  let depthHits = 0;
  let engagementHits = 0;
  let interestHits = 0;
  for (const message of dialog) {
    const lower = message.content.toLowerCase();
    if (message.content.length > 60 || DEEP_TOKENS.some((token) => lower.includes(token))) depthHits += 1;
    if (lower.includes('?') || lower.includes('!') || (message.content.length >= 24 && message.content.length <= 200)) engagementHits += 1;
    if (sharedInterests.some((interest) => lower.includes(interest))) interestHits += 1;
  }
  const depth = Math.min(1, depthHits / dialog.length);
  const engagement = Math.min(1, (engagementHits / dialog.length) * 0.8 + Math.min(0.2, interestHits * 0.05));

  let continuityHits = 0;
  for (let i = 1; i < dialog.length; i += 1) {
    const previous = tokens(dialog[i - 1].content);
    const current = tokens(dialog[i].content);
    let overlap = 0;
    for (const token of current) if (previous.has(token)) overlap += 1;
    if (overlap > 0 || dialog[i - 1].content.endsWith('?')) continuityHits += 1;
  }
  const continuity = continuityHits / (dialog.length - 1);
  const quality = 0.3 * reciprocity + 0.25 * depth + 0.25 * engagement + 0.2 * continuity;
  return {
    reciprocity: round3(reciprocity),
    depth: round3(depth),
    engagement: round3(engagement),
    continuity: round3(continuity),
    quality: round3(quality),
  };
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
