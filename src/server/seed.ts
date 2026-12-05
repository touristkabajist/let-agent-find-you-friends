// ABOUTME: Idempotent demo data. Seeds residents, goods, businesses and enough social
// history that every dashboard screen is alive on first launch.

import type { LocationKey } from '../contracts/domain';
import { DEFAULT_DYNAMIC_WEIGHTS } from '../contracts/knowledge-graph';
import {
  countAgents, getLocalUser, insertAgent, insertUser,
  setSetting, addFeed, type AgentRow, type NewAgent,
} from './agent-repo';
import { insertBusiness, insertProduct, type ProductRow, type BusinessRow } from './commerce-repo';
import { nowIso, type Db } from './util';
import type { SimulationEngine } from './simulation';

interface ResidentTemplate {
  name: string;
  emoji: string;
  color: string;
  archetype: string;
  style: string;
  pref: string;
  interests: string[];
  traits: string[];
  boundaries: string[];
  bio: string;
  x: number;
  y: number;
}

const RESIDENTS: ResidentTemplate[] = [
  {
    name: 'Maya Chen', emoji: '🌸', color: '#e58fb0', archetype: 'Creative artist', style: 'playful',
    pref: 'balanced friendship-to-romance', interests: ['art', 'design', 'photography', 'music', 'coffee', 'writing'],
    traits: ['expressive', 'observant', 'warm', 'imaginative'],
    boundaries: ['No work-contact sharing', 'Keep first meetings in public venues'],
    bio: 'Illustrator who chases golden-hour light and always carries a sketchbook.',
    x: 34, y: 22,
  },
  {
    name: 'Leo Park', emoji: '🦊', color: '#d9835f', archetype: 'Curious explorer', style: 'witty',
    pref: 'lighthearted chemistry', interests: ['travel', 'hiking', 'nature', 'gaming', 'food', 'coffee'],
    traits: ['adventurous', 'quick-witted', 'spontaneous'],
    boundaries: ['No pressure to exchange personal socials early'],
    bio: 'Weekend backpacker, weekday game designer, professional snack scout.',
    x: 58, y: 18,
  },
  {
    name: 'Iris Wang', emoji: '📚', color: '#6f9b8a', archetype: 'Introverted intellectual', style: 'thoughtful',
    pref: 'deep connection', interests: ['literature', 'philosophy', 'science', 'writing', 'history', 'coffee'],
    traits: ['reflective', 'analytical', 'gentle', 'curious'],
    boundaries: ['Prefers slow pacing over rapid messages', 'No small talk marathons'],
    bio: 'Research editor who believes a good question beats a fast answer.',
    x: 66, y: 38,
  },
  {
    name: 'Noah Silva', emoji: '☕', color: '#b5844f', archetype: 'Calm thoughtful communicator', style: 'gentle',
    pref: 'balanced friendship-to-romance', interests: ['coffee', 'cooking', 'food', 'music', 'volunteering', 'fitness'],
    traits: ['grounded', 'patient', 'reliable'],
    boundaries: ['No judgment about slow reply times'],
    bio: 'Barista-turned-chef who thinks meals are the sincerest form of conversation.',
    x: 18, y: 42,
  },
  {
    name: 'Zoe Kim', emoji: '🎧', color: '#7c8cd6', archetype: 'Energetic humorist', style: 'playful',
    pref: 'lighthearted chemistry', interests: ['movies', 'music', 'gaming', 'technology', 'photography', 'food'],
    traits: ['energetic', 'funny', 'sociable', 'enthusiastic'],
    boundaries: ['Keep teasing kind and consensual'],
    bio: 'Sound designer who can quote entire films and will, given any encouragement.',
    x: 80, y: 56,
  },
  {
    name: 'Ethan Brown', emoji: '🧭', color: '#5f9ea0', archetype: 'Curious explorer', style: 'direct',
    pref: 'balanced friendship-to-romance', interests: ['hiking', 'nature', 'travel', 'fitness', 'volunteering', 'history'],
    traits: ['decisive', 'adventurous', 'honest'],
    boundaries: ['No surprise plans without checking availability'],
    bio: 'Trail guide who maps weekend routes the way others map their careers.',
    x: 60, y: 78,
  },
  {
    name: 'Luna Garcia', emoji: '🎨', color: '#c07cd6', archetype: 'Creative artist', style: 'gentle',
    pref: 'deep connection', interests: ['art', 'design', 'writing', 'music', 'photography', 'literature'],
    traits: ['imaginative', 'empathetic', 'deliberate'],
    boundaries: ['Needs quiet recharge time between social bursts'],
    bio: 'Muralist painting community walls and collecting stories from every neighborhood.',
    x: 40, y: 64,
  },
  {
    name: 'Owen Patel', emoji: '🔬', color: '#6384b8', archetype: 'Introverted intellectual', style: 'direct',
    pref: 'deep connection', interests: ['science', 'technology', 'philosophy', 'gaming', 'literature', 'coffee'],
    traits: ['analytical', 'precise', 'loyal', 'quietly funny'],
    boundaries: ['No unsolicited advice about career choices'],
    bio: 'Data scientist building telescopes in his spare time, metaphorically and literally.',
    x: 84, y: 34,
  },
  {
    name: 'Hazel Moore', emoji: '🌿', color: '#7aa86b', archetype: 'Warm-hearted caregiver', style: 'gentle',
    pref: 'deep connection', interests: ['volunteering', 'nature', 'cooking', 'fitness', 'literature', 'food'],
    traits: ['compassionate', 'organized', 'steady', 'observant'],
    boundaries: ['Community topics stay respectful and inclusive'],
    bio: 'Community kitchen organizer who believes care is a practice, not a personality.',
    x: 16, y: 72,
  },
];

const PRODUCTS: Array<Omit<ProductRow, never>> = [
  { productId: 'skin_meadow', name: 'Pastel Meadow Agent Skin', category: 'skin', kind: 'cosmetic', priceCents: 490, currency: 'USD', icon: '🌷', color: '#a8d5ba', rarity: 'rare', description: 'A soft botanical skin for your Virtual Me. Cosmetic only — never affects compatibility.' },
  { productId: 'skin_lantern', name: 'Midnight Lantern Agent Skin', category: 'skin', kind: 'cosmetic', priceCents: 990, currency: 'USD', icon: '🏮', color: '#5b5f8f', rarity: 'exclusive', description: 'Limited night-market glow skin. Purely visual, never a ranking signal.' },
  { productId: 'cloth_knit', name: 'Cozy Knit Sweater', category: 'clothing', kind: 'cosmetic', priceCents: 390, currency: 'USD', icon: '🧶', color: '#e3b778', rarity: 'common', description: 'A warm knitted sweater your Virtual Me can wear around the city.' },
  { productId: 'cloth_trench', name: 'Rainy Day Trench Coat', category: 'clothing', kind: 'cosmetic', priceCents: 590, currency: 'USD', icon: '🧥', color: '#8aa0b8', rarity: 'rare', description: 'Weather-ready style for long walks between venues.' },
  { productId: 'acc_tote', name: 'Canvas Book Tote', category: 'accessory', kind: 'cosmetic', priceCents: 290, currency: 'USD', icon: '👜', color: '#c9b48a', rarity: 'common', description: 'A sturdy tote for bookstore afternoons.' },
  { productId: 'acc_glasses', name: 'Round Reader Glasses', category: 'accessory', kind: 'cosmetic', priceCents: 350, currency: 'USD', icon: '👓', color: '#9a8f7d', rarity: 'common', description: 'Thoughtful eyewear with zero prescription required.' },
  { productId: 'acc_hairpin', name: 'Flower Hairpin', category: 'accessory', kind: 'cosmetic', priceCents: 250, currency: 'USD', icon: '🌺', color: '#e8a4b8', rarity: 'common', description: 'A small hand-painted flower pin.' },
  { productId: 'deco_bookshelf', name: 'Apartment Bookshelf Set', category: 'decoration', kind: 'cosmetic', priceCents: 790, currency: 'USD', icon: '📚', color: '#8f7a5d', rarity: 'rare', description: 'Decorate your Virtual Me’s apartment with a wall of well-loved books.' },
  { productId: 'deco_plants', name: 'Plant Corner Decoration', category: 'decoration', kind: 'cosmetic', priceCents: 690, currency: 'USD', icon: '🪴', color: '#7fae83', rarity: 'common', description: 'Turn any apartment corner into a calm green retreat.' },
  { productId: 'theme_cafe', name: 'Café Morning Chat Theme', category: 'theme', kind: 'cosmetic', priceCents: 450, currency: 'USD', icon: '💬', color: '#d9a06b', rarity: 'rare', description: 'Warm chat bubbles inspired by morning coffee light.' },
  { productId: 'theme_cinema', name: 'Cinema Night Chat Bubble', category: 'theme', kind: 'cosmetic', priceCents: 450, currency: 'USD', icon: '🎬', color: '#6f78b0', rarity: 'rare', description: 'Deep blue bubbles with a subtle marquee shimmer.' },
  { productId: 'vip_lifetime', name: 'Lifetime VIP Membership', category: 'vip', kind: 'vip_lifetime', priceCents: 14900, currency: 'USD', icon: '👑', color: '#d4a94e', rarity: 'exclusive', description: 'One-time lifetime VIP: advanced matchmaking, enhanced reports, event priority and exclusive assets.' },
  { productId: 'vip_monthly', name: 'Monthly VIP Membership', category: 'vip', kind: 'vip_monthly', priceCents: 1299, currency: 'USD', icon: '⭐', color: '#7fa8d9', rarity: 'rare', description: 'Full VIP benefits billed monthly. Cancel anytime; no guaranteed romantic outcomes are sold.' },
  { productId: 'biz_partner', name: 'City Partner Business Package', category: 'business', kind: 'business_package', priceCents: 4900, currency: 'USD', icon: '🏪', color: '#8a9a6f', rarity: 'exclusive', description: 'B2B package: branded Business Agent, sponsored events, coupons and offline gathering commissions.' },
];

const BUSINESSES: Array<Omit<BusinessRow, 'createdAt'>> = [
  {
    businessId: 'biz_meadow', name: 'Morning Meadow Coffee Co.', venueKey: 'cafe' as LocationKey,
    description: 'A neighborhood roastery hosting weekly latte-art socials and new-resident meetups.',
    sponsorLabel: 'Sponsored venue', agentName: 'Bean (Business Agent)',
    agentPersona: 'Warm, knowledgeable barista who recommends drinks and introduces compatible regulars.',
    events: [
      { title: 'Latte Art Social', when: 'Saturday 10:00', detail: 'Beginner-friendly tasting and foam art session.' },
      { title: 'Slow Morning Reading Hour', when: 'Sunday 09:00', detail: 'Quiet coffee hour with shared reading notes.' },
    ],
    coupons: [
      { code: 'MEADOW10', title: '10% off first visit', detail: 'Redeem in-store when meeting a city resident.' },
    ],
  },
  {
    businessId: 'biz_inkwell', name: 'Inkwell Independent Books', venueKey: 'bookstore' as LocationKey,
    description: 'Independent bookshop running philosophy salons and author evenings.',
    sponsorLabel: 'Sponsored venue', agentName: 'Page (Business Agent)',
    agentPersona: 'Soft-spoken bookseller who matches readers to books and to each other’s reading groups.',
    events: [
      { title: 'Philosophy Salon', when: 'Thursday 19:30', detail: 'Guided small-group discussion on a monthly theme.' },
      { title: 'Blind Date with a Book', when: 'All week', detail: 'Wrapped books with handwritten hints.' },
    ],
    coupons: [
      { code: 'INKWELL15', title: '15% off event tickets', detail: 'Applies to salon and author evening tickets.' },
    ],
  },
  {
    businessId: 'biz_lumen', name: 'Lumen Cinema Group', venueKey: 'cinema' as LocationKey,
    description: 'Indie cinema house hosting themed screenings and post-film discussion circles.',
    sponsorLabel: 'Sponsored venue', agentName: 'Reel (Business Agent)',
    agentPersona: 'Enthusiastic host who suggests screenings based on residents’ taste profiles.',
    events: [
      { title: 'Indie Screening Circle', when: 'Friday 20:00', detail: 'Curated film followed by a 20-minute discussion.' },
      { title: 'Classic Matinee', when: 'Sunday 14:00', detail: 'Restored classics on the big screen.' },
    ],
    coupons: [
      { code: 'LUMEN2FOR1', title: 'Two-for-one matinee', detail: 'Bring a city connection to any Sunday matinee.' },
    ],
  },
  {
    businessId: 'biz_hope', name: 'Hope Community Health Trust', venueKey: 'hospital' as LocationKey,
    description: 'Nonprofit trust running volunteer shifts, first-aid workshops and support groups.',
    sponsorLabel: 'Community partner', agentName: 'Carey (Business Agent)',
    agentPersona: 'Calm coordinator who helps residents join volunteering and community care events.',
    events: [
      { title: 'Community Kitchen Shift', when: 'Wednesday 17:00', detail: 'Prepare meals for neighbors in need.' },
      { title: 'First-Aid Workshop', when: 'Saturday 13:00', detail: 'Free certified basic first-aid training.' },
    ],
    coupons: [
      { code: 'HOPE-FREE', title: 'Free workshop seat', detail: 'All community events are free; donations optional.' },
    ],
  },
];

export async function seedIfNeeded(db: Db, engine: SimulationEngine): Promise<void> {
  if (countAgents(db) > 0) return;
  const now = nowIso();
  if (!getLocalUser(db)) {
    insertUser(db, {
      userId: 'u_local',
      displayName: 'You',
      vipTier: 'free',
      createdAt: now,
      paused: false,
      autonomousEnabled: true,
      dataPermission: true,
      importedAt: null,
      importedDeleted: false,
    });
  }
  const agents: NewAgent[] = RESIDENTS.map((resident, index) => ({
    agentId: `agent_npc_${index + 1}`,
    userId: null,
    name: resident.name,
    archetype: resident.archetype,
    communicationStyle: resident.style,
    relationshipPref: resident.pref,
    interests: resident.interests,
    traits: resident.traits,
    boundaries: resident.boundaries,
    bio: resident.bio,
    avatarEmoji: resident.emoji,
    color: resident.color,
    locationKey: null,
    posX: resident.x,
    posY: resident.y,
    createdAt: now,
  }));
  for (const agent of agents) insertAgent(db, agent);

  for (const product of PRODUCTS) {
    insertProduct(db, product);
  }
  for (const business of BUSINESSES) {
    insertBusiness(db, { ...business, createdAt: now });
  }

  // Five-dimension DKG compatibility weights; the setting stays editable at runtime.
  setSetting(db, 'dynamic_compatibility_weights', DEFAULT_DYNAMIC_WEIGHTS);
  setSetting(db, 'knowledge_matching_enabled', true);

  addFeed(db, {
    agentId: null,
    kind: 'system',
    text: 'Welcome to Agent-Networking. Nine digital residents already live in the city — create your Virtual Me to join them.',
    meta: {},
    createdAt: now,
  });
  addFeed(db, {
    agentId: null,
    kind: 'system',
    text: 'Reminder: Hope Community Hall never uses health data as a dating compatibility signal.',
    meta: {},
    createdAt: now,
  });

  const residentRows: AgentRow[] = agents.map((agent) => ({
    ...agent, status: 'active' as const, paused: false, equippedAssetId: null,
  }));
  await engine.backfillHistory(residentRows, 16);
}
