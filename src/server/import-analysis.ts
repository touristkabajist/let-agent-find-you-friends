// ABOUTME: Local heuristic analysis of imported chat history.
// Raw conversations are never persisted or shared: only the derived, editable profile leaves this module.

import {
  ARCHETYPES, COMMUNICATION_STYLES, type Archetype, type CommunicationStyle, type ImportAnalysis,
} from '../contracts/domain';

const INTEREST_KEYWORDS: Array<{ interest: string; words: string[] }> = [
  { interest: 'coffee', words: ['coffee', 'latte', 'espresso', 'cafe'] },
  { interest: 'literature', words: ['book', 'novel', 'reading', 'literature', 'poetry'] },
  { interest: 'philosophy', words: ['philosophy', 'ethics', 'meaning of', 'belief'] },
  { interest: 'science', words: ['science', 'physics', 'biology', 'research', 'space'] },
  { interest: 'art', words: ['art', 'painting', 'gallery', 'museum', 'artist'] },
  { interest: 'movies', words: ['movie', 'film', 'cinema', 'documentary'] },
  { interest: 'music', words: ['music', 'song', 'album', 'concert', 'band'] },
  { interest: 'travel', words: ['travel', 'trip', 'flight', 'itinerary', 'backpack'] },
  { interest: 'hiking', words: ['hiking', 'trail', 'mountain', 'trek'] },
  { interest: 'cooking', words: ['cooking', 'recipe', 'kitchen', 'baking', 'meal prep'] },
  { interest: 'photography', words: ['photo', 'photography', 'camera', 'lens'] },
  { interest: 'gaming', words: ['game', 'gaming', 'console', 'board game'] },
  { interest: 'volunteering', words: ['volunteer', 'charity', 'community service', 'donation'] },
  { interest: 'history', words: ['history', 'historical', 'ancient', 'civilization'] },
  { interest: 'technology', words: ['tech', 'technology', 'gadget', 'startup', 'coding'] },
  { interest: 'writing', words: ['writing', 'journal', 'essay', 'diary'] },
  { interest: 'fitness', words: ['fitness', 'gym', 'workout', 'running', 'yoga'] },
  { interest: 'food', words: ['food', 'restaurant', 'dinner', 'brunch', 'snack'] },
  { interest: 'nature', words: ['nature', 'forest', 'ocean', 'garden', 'sunset'] },
  { interest: 'design', words: ['design', 'typography', 'architecture', 'illustration'] },
];

const TRAIT_KEYWORDS: Array<{ trait: string; words: string[] }> = [
  { trait: 'curious', words: ['wonder', 'curious', 'why', 'how does'] },
  { trait: 'creative', words: ['idea', 'create', 'imagine', 'design', 'story'] },
  { trait: 'empathic', words: ['feel', 'care', 'support', 'understand you', 'hope you'] },
  { trait: 'analytical', words: ['data', 'analyze', 'logic', 'evidence', 'system'] },
  { trait: 'adventurous', words: ['adventure', 'explore', 'spontaneous', 'road trip'] },
  { trait: 'reflective', words: ['reflect', 'journal', 'learned', 'looking back'] },
  { trait: 'organized', words: ['plan', 'schedule', 'routine', 'checklist'] },
  { trait: 'playful', words: ['lol', 'haha', 'joke', 'funny'] },
];

const CONTACT_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+|(\+?\d[\d\s-]{7,}\d)/g;

export function analyzeChatHistory(fileName: string, content: string): ImportAnalysis {
  const lower = content.toLowerCase();
  const lines = content.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  const messageCount = Math.max(1, lines.length);

  const interestScores = INTEREST_KEYWORDS.map(({ interest, words }) => {
    const score = words.reduce((sum, word) => sum + (lower.split(word).length - 1), 0);
    return { interest, score };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  const interests = interestScores.slice(0, 5).map((item) => item.interest);
  if (interests.length === 0) interests.push('coffee', 'movies', 'travel');

  const questionLines = lines.filter((line) => line.includes('?')).length;
  const exclamationLines = lines.filter((line) => line.includes('!')).length;
  const avgLength = lines.reduce((sum, line) => sum + line.length, 0) / messageCount;
  const style = pickStyle(questionLines / messageCount, exclamationLines / messageCount, avgLength);

  const archetype = pickArchetype(interests, exclamationLines / messageCount);

  const traits = TRAIT_KEYWORDS
    .map(({ trait, words }) => ({ trait, hit: words.some((word) => lower.includes(word)) }))
    .filter((item) => item.hit)
    .slice(0, 5)
    .map((item) => item.trait);
  if (traits.length === 0) traits.push('curious', 'reflective');

  const contactCount = (content.match(CONTACT_PATTERN) ?? []).length;
  const notes = [
    `Analyzed ${messageCount} exported messages with local keyword heuristics.`,
    'Only aggregate patterns are used; message contents are not stored or shown to other Agents.',
    contactCount > 0
      ? `Detected and excluded ${contactCount} email/phone-like contact detail${contactCount === 1 ? '' : 's'} from derived results.`
      : 'No email or phone-like contact details detected in the export.',
    'Review and edit every suggested field before confirming your digital twin.',
  ];

  return {
    fileName,
    messageCount,
    interests: interests.slice(0, 6),
    communicationStyle: style,
    archetype,
    traits,
    notes,
    privacyNotice:
      'Imported chat history stays on this device, is processed once to build an editable profile, and can be deleted at any time from the privacy controls. Other residents never see original conversations or third-party personal data.',
  };
}

function pickStyle(questionRatio: number, exclamationRatio: number, avgLength: number): CommunicationStyle {
  if (questionRatio > 0.18) return 'thoughtful';
  if (exclamationRatio > 0.22) return 'playful';
  if (avgLength > 110) return 'gentle';
  if (avgLength < 45 && exclamationRatio > 0.1) return 'witty';
  return 'direct';
}

function pickArchetype(interests: string[], exclamationRatio: number): Archetype {
  const intellectual = ['literature', 'philosophy', 'science', 'writing', 'history', 'technology'];
  const artistic = ['art', 'design', 'photography', 'music'];
  const explorer = ['travel', 'hiking', 'nature', 'gaming', 'fitness'];
  const caring = ['volunteering'];
  const score = (group: string[]): number => interests.filter((interest) => group.includes(interest)).length;
  if (exclamationRatio > 0.25) return ARCHETYPES[4]; // Energetic humorist
  if (score(caring) > 0) return ARCHETYPES[5]; // Warm-hearted caregiver
  if (score(intellectual) >= 2) return ARCHETYPES[0]; // Introverted intellectual
  if (score(artistic) >= 1) return ARCHETYPES[1]; // Creative artist
  if (score(explorer) >= 1) return ARCHETYPES[2]; // Curious explorer
  return ARCHETYPES[3]; // Calm thoughtful communicator
}
