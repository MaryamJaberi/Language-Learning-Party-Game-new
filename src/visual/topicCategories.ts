/**
 * موضوع خامِ کارت‌های بانک (مثل «Food & Drink» یا «Daily») → یکی از دسته‌های موضوعی بازی (CAT_…).
 * دسته‌ها همان‌هایی‌اند که بازیکن در تنظیمات بازی انتخاب می‌کند (constants.tsx → CATEGORIES)،
 * تا دیکشنری تصویری و بازی یک زبانِ دسته‌بندی داشته باشند.
 */
export const TOPIC_ORDER = [
  'CAT_EVERYDAY', 'CAT_FOOD', 'CAT_RESTAURANT', 'CAT_SHOPPING', 'CAT_TRAVEL', 'CAT_TRANSPORT',
  'CAT_CITY', 'CAT_WORK', 'CAT_EDUCATION', 'CAT_FAMILY', 'CAT_SOCIAL', 'CAT_SMALLTALK',
  'CAT_HEALTH', 'CAT_TECH', 'CAT_SPORTS', 'CAT_NATURE',
] as const;

const RAW: Record<string, string> = {
  'food & drink': 'CAT_FOOD', food: 'CAT_FOOD', drinks: 'CAT_FOOD', cooking: 'CAT_FOOD',
  restaurant: 'CAT_RESTAURANT', cafe: 'CAT_RESTAURANT',
  shopping: 'CAT_SHOPPING', money: 'CAT_SHOPPING',
  travel: 'CAT_TRAVEL', hotel: 'CAT_TRAVEL',
  transport: 'CAT_TRANSPORT', vehicles: 'CAT_TRANSPORT',
  places: 'CAT_CITY', directions: 'CAT_CITY', city: 'CAT_CITY', housing: 'CAT_CITY', bureaucracy: 'CAT_CITY',
  work: 'CAT_WORK', occupations: 'CAT_WORK', jobs: 'CAT_WORK', appointments: 'CAT_WORK',
  school: 'CAT_EDUCATION', education: 'CAT_EDUCATION',
  family: 'CAT_FAMILY', relationships: 'CAT_FAMILY',
  social: 'CAT_SOCIAL', greetings: 'CAT_SOCIAL', politeness: 'CAT_SOCIAL', apologies: 'CAT_SOCIAL',
  celebrations: 'CAT_SOCIAL', plans: 'CAT_SOCIAL', invitations: 'CAT_SOCIAL',
  feelings: 'CAT_SMALLTALK', 'personal info': 'CAT_SMALLTALK', preferences: 'CAT_SMALLTALK',
  opinions: 'CAT_SMALLTALK', complaints: 'CAT_SMALLTALK', communication: 'CAT_SMALLTALK', smalltalk: 'CAT_SMALLTALK',
  health: 'CAT_HEALTH',
  technology: 'CAT_TECH', tech: 'CAT_TECH',
  sport: 'CAT_SPORTS', sports: 'CAT_SPORTS', hobbies: 'CAT_SPORTS', entertainment: 'CAT_SPORTS', media: 'CAT_SPORTS',
  weather: 'CAT_NATURE', nature: 'CAT_NATURE', animals: 'CAT_NATURE', environment: 'CAT_NATURE',
  daily: 'CAT_EVERYDAY', 'daily life': 'CAT_EVERYDAY', everyday: 'CAT_EVERYDAY', basics: 'CAT_EVERYDAY',
  basic: 'CAT_EVERYDAY', time: 'CAT_EVERYDAY', home: 'CAT_EVERYDAY', objects: 'CAT_EVERYDAY',
  colors: 'CAT_EVERYDAY', adjectives: 'CAT_EVERYDAY', requests: 'CAT_EVERYDAY', numbers: 'CAT_EVERYDAY',
};

const LEGACY: Record<string, string> = {
  CAT_OBJECTS: 'CAT_EVERYDAY', CAT_ANIMALS: 'CAT_NATURE', CAT_JOBS: 'CAT_WORK', CAT_PLACES: 'CAT_CITY',
  CAT_VEHICLES: 'CAT_TRANSPORT', CAT_FEELINGS: 'CAT_SMALLTALK', CAT_ADJECTIVES: 'CAT_EVERYDAY',
  CAT_ENTERTAINMENT: 'CAT_SPORTS',
};

/** دستهٔ موضوعی بازی برای موضوع خام یک کارت؛ موضوع ناشناخته «زندگی روزمره» می‌شود. */
export function topicCategory(raw?: string | null): string {
  const t = (raw || '').trim();
  if (t.startsWith('CAT_')) return LEGACY[t] || ((TOPIC_ORDER as readonly string[]).includes(t) ? t : 'CAT_EVERYDAY');
  const k = t.toLowerCase();
  if (RAW[k]) return RAW[k];
  if (k.startsWith('modal')) return 'CAT_SMALLTALK';
  return 'CAT_EVERYDAY';
}
