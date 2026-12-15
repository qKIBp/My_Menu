import { ALL_TOPICS, DEFAULT_STATE, MEAL_TIMES, TOPIC_CATEGORIES } from '../data/catalog';
import type { AppState, MealTime } from '../types/menu';

const STORAGE_KEY = 'mymenu_state';
const SETTINGS_RESET_KEY = 'mymenu_settings_reset_v1';

const LEGACY_TOPIC_MAP: Record<string, string> = {
  매운것: '매콤한 맛',
  달달한것: '달콤한 맛',
  짠것: '짭짤한 맛',
  담백한것: '담백한 맛',
  '따뜻한 국물': '찜·탕·찌개',
  시원한: '상큼한 맛',
  아시안: '동남아식',
  샐러드: '샐러드·포케',
};

const VALID_TOPICS = new Set<string>(ALL_TOPICS);
const VALID_MEAL_TIMES = new Set<string>(MEAL_TIMES);

function normalizeMealTime(raw: unknown, legacyTopics?: unknown): MealTime {
  if (typeof raw === 'string' && VALID_MEAL_TIMES.has(raw)) {
    return raw as MealTime;
  }
  if (Array.isArray(legacyTopics)) {
    const found = legacyTopics.find(
      (item): item is string => typeof item === 'string' && VALID_MEAL_TIMES.has(item)
    );
    if (found) return found as MealTime;
  }
  return '';
}

function normalizeTopics(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const mapped = raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => LEGACY_TOPIC_MAP[item] ?? item)
    .filter((item) => VALID_TOPICS.has(item));
  return Array.from(new Set(mapped));
}

interface LegacyAppState {
  selectedTopics?: string[];
  minPrice?: string;
  maxPrice?: string;
  customPrompt?: string;
}

export function parsePriceNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.floor(num));
}

export function clampPriceInputValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digitsOnly = trimmed.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  const num = Math.max(0, Number.parseInt(digitsOnly, 10));
  return Number.isFinite(num) ? String(num) : '';
}

export function normalizePriceRange(
  minRaw: string,
  maxRaw: string,
  anchor: 'min' | 'max' = 'max'
): { minPrice: string; maxPrice: string } {
  const minNum = parsePriceNumber(minRaw);
  const maxNum = parsePriceNumber(maxRaw);

  if (minNum === null && maxNum === null) {
    return { minPrice: '', maxPrice: '' };
  }
  if (minNum !== null && maxNum === null) {
    return { minPrice: String(minNum), maxPrice: '' };
  }
  if (minNum === null && maxNum !== null) {
    return { minPrice: '', maxPrice: String(maxNum) };
  }
  if (minNum! > maxNum!) {
    return anchor === 'min'
      ? { minPrice: String(maxNum!), maxPrice: String(maxNum!) }
      : { minPrice: String(minNum!), maxPrice: String(minNum!) };
  }
  return { minPrice: String(minNum!), maxPrice: String(maxNum!) };
}

export function loadAppState(): AppState {
  try {
    const needsOneTimeSettingsReset = !localStorage.getItem(SETTINGS_RESET_KEY);
    if (needsOneTimeSettingsReset) {
      localStorage.setItem(SETTINGS_RESET_KEY, '1');
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw) as Partial<AppState> & LegacyAppState;

    const legacyTopics = Array.isArray(parsed.selectedTopics) ? parsed.selectedTopics : null;
    const legacyMin = typeof parsed.minPrice === 'string' ? parsed.minPrice : null;
    const legacyMax = typeof parsed.maxPrice === 'string' ? parsed.maxPrice : null;
    const legacyPrompt = typeof parsed.customPrompt === 'string' ? parsed.customPrompt : null;

    const homePrices = normalizePriceRange(
      typeof parsed.homeMinPrice === 'string'
        ? parsed.homeMinPrice
        : legacyMin ?? DEFAULT_STATE.homeMinPrice,
      typeof parsed.homeMaxPrice === 'string'
        ? parsed.homeMaxPrice
        : legacyMax ?? DEFAULT_STATE.homeMaxPrice,
      'min'
    );

    const settingsPrices = needsOneTimeSettingsReset
      ? { minPrice: '', maxPrice: '' }
      : normalizePriceRange(
          typeof parsed.settingsMinPrice === 'string'
            ? parsed.settingsMinPrice
            : legacyMin ?? DEFAULT_STATE.settingsMinPrice,
          typeof parsed.settingsMaxPrice === 'string'
            ? parsed.settingsMaxPrice
            : legacyMax ?? DEFAULT_STATE.settingsMaxPrice,
          'min'
        );

    return {
      homeMealTime: normalizeMealTime(parsed.homeMealTime, parsed.homeTopics ?? legacyTopics),
      homeTopics: normalizeTopics(parsed.homeTopics ?? legacyTopics, DEFAULT_STATE.homeTopics),
      homeMinPrice: homePrices.minPrice,
      homeMaxPrice: homePrices.maxPrice,
      homeCustomPrompt: typeof parsed.homeCustomPrompt === 'string'
        ? parsed.homeCustomPrompt
        : legacyPrompt ?? '',
      settingsMealTime: needsOneTimeSettingsReset
        ? ''
        : normalizeMealTime(
            parsed.settingsMealTime,
            parsed.preferredTopics ?? legacyTopics
          ),
      preferredTopics: needsOneTimeSettingsReset
        ? []
        : normalizeTopics(parsed.preferredTopics ?? legacyTopics, DEFAULT_STATE.preferredTopics),
      settingsMinPrice: settingsPrices.minPrice,
      settingsMaxPrice: settingsPrices.maxPrice,
      settingsCustomPrompt: needsOneTimeSettingsReset
        ? ''
        : typeof parsed.settingsCustomPrompt === 'string'
          ? parsed.settingsCustomPrompt
          : legacyPrompt ?? '',
      likedMenus: needsOneTimeSettingsReset
        ? []
        : Array.isArray(parsed.likedMenus)
          ? parsed.likedMenus
          : DEFAULT_STATE.likedMenus,
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function formatPriceText(minVal: string, maxVal: string): string {
  const trimmedMin = minVal.trim();
  const trimmedMax = maxVal.trim();
  const hasMin = trimmedMin !== '' && !Number.isNaN(Number(trimmedMin));
  const hasMax = trimmedMax !== '' && !Number.isNaN(Number(trimmedMax));

  if (hasMin && hasMax) {
    const minNum = Number(trimmedMin);
    const maxNum = Number(trimmedMax);
    if (minNum === maxNum) {
      return `${minNum.toLocaleString()}원`;
    }
    return `${minNum.toLocaleString()}원 ~ ${maxNum.toLocaleString()}원`;
  }
  if (hasMin) {
    return `${Number(trimmedMin).toLocaleString()}원 이상`;
  }
  if (hasMax) {
    return `${Number(trimmedMax).toLocaleString()}원 이하`;
  }
  return '원하는 가격';
}

export function buildAutoPromptText(
  selectedTopics: string[],
  minPrice: string,
  maxPrice: string,
  mealTime: MealTime = ''
): string {
  const mealPrefix = mealTime ? `${mealTime}에 ` : '';
  const topics = selectedTopics.length > 0 ? selectedTopics.join(', ') : '다양한 음식';
  const priceText = formatPriceText(minPrice, maxPrice);
  return `${mealPrefix}${topics} 위주로 ${priceText}에 맞춰 먹기 좋은 음식을 추천해줘.`;
}

export interface PromptPreset {
  label: string;
  snippet: string;
}

export function buildPromptPresets(state: AppState): PromptPreset[] {
  const presets: PromptPreset[] = [];
  const seenLabels = new Set<string>();

  for (const liked of state.likedMenus) {
    const cleanName = liked.name.trim();
    if (!cleanName) continue;
    const label = `+ ${cleanName}`;
    if (!seenLabels.has(label)) {
      seenLabels.add(label);
      presets.push({
        label,
        snippet: `${cleanName} 스타일의`,
      });
    }
    if (presets.length >= 3) break;
  }

  for (const topic of state.preferredTopics) {
    if (presets.length >= 4) break;
    const label = `+ ${topic}`;
    if (!seenLabels.has(label)) {
      seenLabels.add(label);
      presets.push({
        label,
        snippet: `${topic} 위주로`,
      });
    }
  }

  const maxNum = Number(state.settingsMaxPrice.trim());
  if (state.settingsMaxPrice.trim() !== '' && !Number.isNaN(maxNum) && maxNum > 0 && presets.length < 5) {
    const formatted = `${maxNum.toLocaleString()}원 이하`;
    const label = `+ ${formatted}`;
    if (!seenLabels.has(label)) {
      seenLabels.add(label);
      presets.push({
        label,
        snippet: formatted,
      });
    }
  }

  if (presets.length === 0) {
    return [
      { label: '+ 가성비 좋은', snippet: '가성비 좋은' },
      { label: '+ 혼밥 가능', snippet: '혼자 먹기 편한' },
      { label: '+ 빠른 식사', snippet: '빠르게 나오는' },
    ];
  }

  return presets;
}

const RANDOM_MIN_PRICES = [5000, 6000, 7000, 8000, 9000, 10000, 12000, 15000, 18000] as const;
const RANDOM_PRICE_SPREADS = [2000, 3000, 4000, 5000, 7000, 8000, 10000] as const;

function pickRandomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function generateRandomHomeCondition(current?: {
  mealTime?: MealTime;
  topics?: string[];
  minPrice?: string;
  maxPrice?: string;
}): {
  mealTime: MealTime;
  topics: string[];
  minPrice: string;
  maxPrice: string;
} {
  for (let attempt = 0; attempt < 4; attempt++) {
    const targetCount = Math.random() < 0.45 ? 2 : 3;
    const indices = TOPIC_CATEGORIES.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const chosenIndices = indices.slice(0, targetCount).sort((a, b) => a - b);
    const topics = chosenIndices.map((idx) => pickRandomItem(TOPIC_CATEGORIES[idx].items));

    const mealTime = pickRandomItem(MEAL_TIMES) as MealTime;
    const minNum = pickRandomItem(RANDOM_MIN_PRICES);
    const spread = Math.random() < 0.15 ? 0 : pickRandomItem(RANDOM_PRICE_SPREADS);
    const maxNum = Math.min(35000, minNum + spread);
    const minPrice = String(minNum);
    const maxPrice = String(maxNum);

    const isSameAsCurrent =
      current &&
      current.mealTime === mealTime &&
      current.minPrice === minPrice &&
      current.maxPrice === maxPrice &&
      Array.isArray(current.topics) &&
      current.topics.length === topics.length &&
      topics.every((t, idx) => current.topics?.[idx] === t);

    if (!isSameAsCurrent) {
      return { mealTime, topics, minPrice, maxPrice };
    }
  }

  return {
    mealTime: pickRandomItem(MEAL_TIMES) as MealTime,
    topics: [pickRandomItem(TOPIC_CATEGORIES[0].items), pickRandomItem(TOPIC_CATEGORIES[1].items)],
    minPrice: '8000',
    maxPrice: '15000',
  };
}
