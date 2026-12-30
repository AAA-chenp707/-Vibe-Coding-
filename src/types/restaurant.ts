export const STORAGE_KEY_RESTAURANTS = 'what_to_eat_restaurants';
export const STORAGE_KEY_HISTORY = 'what_to_eat_history';
export const STORAGE_KEY_SOUND_MUTED = 'what_to_eat_sound_muted';

export const CATEGORIES = [
  '中式',
  '日式',
  '韓式',
  '西式',
  '火鍋',
  '小吃',
  '飲料甜點',
  '其他',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type PriceLevel = 1 | 2 | 3 | 4;

export type DistanceCode = 'walk5' | 'walk10' | 'ride';

export type MealTimeCode = 'breakfast' | 'lunch' | 'dinner' | 'late';

export type RecentDays = 1 | 3 | 7;

export interface Restaurant {
  id: string;
  name: string;
  category: Category;
  priceLevel: PriceLevel;
  distance: DistanceCode;
  mealTimes: MealTimeCode[];
  note: string;
  createdAt: string;
}

export interface HistoryRecord {
  historyId: string;
  restaurantId: string;
  restaurantName: string;
  selectedAt: string;
}

export interface FilterState {
  maxBudget: 0 | PriceLevel; // 0 = 不限
  categories: Category[]; // 空陣列 = 不限（多選採 OR）
  maxDistance: 'all' | DistanceCode;
  mealTime: 'all' | MealTimeCode;
  excludeRecent: boolean;
  recentDays: RecentDays;
}

export interface RestaurantFormValues {
  name: string;
  category: Category;
  priceLevel: PriceLevel;
  distance: DistanceCode;
  mealTimes: MealTimeCode[];
  note: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  restaurants: Restaurant[];
  history: HistoryRecord[];
}

export const NAME_MAX_LENGTH = 30;
export const NOTE_MAX_LENGTH = 60;

export const PRICE_OPTIONS: { level: PriceLevel; label: string; shortLabel: string }[] = [
  { level: 1, label: '100 元內', shortLabel: '$ (≤100)' },
  { level: 2, label: '101–250 元', shortLabel: '$$ (101–250)' },
  { level: 3, label: '251–500 元', shortLabel: '$$$ (251–500)' },
  { level: 4, label: '500 元以上', shortLabel: '$$$$ (500+)' },
];

export const PRICE_LABEL_MAP: Record<PriceLevel, string> = {
  1: '100 元內',
  2: '101–250 元',
  3: '251–500 元',
  4: '500 元以上',
};

export const PRICE_SHORT_MAP: Record<PriceLevel, string> = {
  1: '$',
  2: '$$',
  3: '$$$',
  4: '$$$$',
};

export const DISTANCE_OPTIONS: { code: DistanceCode; label: string; rank: number }[] = [
  { code: 'walk5', label: '步行 5 分鐘內', rank: 1 },
  { code: 'walk10', label: '步行 10 分鐘內', rank: 2 },
  { code: 'ride', label: '騎車／外送', rank: 3 },
];

export const DISTANCE_LABEL_MAP: Record<DistanceCode, string> = {
  walk5: '步行 5 分',
  walk10: '步行 10 分',
  ride: '騎車／外送',
};

export const DISTANCE_RANK_MAP: Record<DistanceCode, number> = {
  walk5: 1,
  walk10: 2,
  ride: 3,
};

export const MEAL_TIME_OPTIONS: { code: MealTimeCode; label: string }[] = [
  { code: 'breakfast', label: '早餐' },
  { code: 'lunch', label: '午餐' },
  { code: 'dinner', label: '晚餐' },
  { code: 'late', label: '宵夜' },
];

export const MEAL_TIME_LABEL_MAP: Record<MealTimeCode, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  late: '宵夜',
};

export const RECENT_DAYS_OPTIONS: RecentDays[] = [1, 3, 7];

export const WHEEL_PALETTE: { fill: string; text: string }[] = [
  { fill: '#E85D2A', text: '#FFFFFF' }, // 暖陽橘
  { fill: '#F7DFC2', text: '#2A211B' }, // 奶油麥
  { fill: '#C84B31', text: '#FFFFFF' }, // 番茄紅
  { fill: '#F2B84B', text: '#2A211B' }, // 蜂蜜黃
  { fill: '#4E7A5B', text: '#FFFFFF' }, // 抹茶綠
  { fill: '#EFE4D4', text: '#2A211B' }, // 杏仁米
  { fill: '#9C5A3C', text: '#FFFFFF' }, // 焙茶棕
  { fill: '#F6D1B8', text: '#2A211B' }, // 蜜桃杏
];

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getDefaultRestaurants(): Restaurant[] {
  const now = new Date('2026-12-01T10:00:00.000Z').getTime();
  const makeDate = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();

  return [
    {
      id: 'default-01',
      name: '阿祥雞肉飯便當',
      category: '中式',
      priceLevel: 1,
      distance: 'walk5',
      mealTimes: ['lunch', 'dinner'],
      note: '加點半熟荷包蛋超下飯，尖峰時段建議提早到。',
      createdAt: makeDate(0),
    },
    {
      id: 'default-02',
      name: '柚子鹽拉麵',
      category: '日式',
      priceLevel: 2,
      distance: 'walk10',
      mealTimes: ['lunch', 'dinner'],
      note: '湯頭清爽不油膩，可免費加麵一次。',
      createdAt: makeDate(1),
    },
    {
      id: 'default-03',
      name: '首爾石鍋拌飯',
      category: '韓式',
      priceLevel: 2,
      distance: 'ride',
      mealTimes: ['lunch', 'dinner'],
      note: '鍋巴很香，小菜可以免費續盤。',
      createdAt: makeDate(2),
    },
    {
      id: 'default-04',
      name: '暖胃個人石頭鍋',
      category: '火鍋',
      priceLevel: 3,
      distance: 'walk10',
      mealTimes: ['dinner', 'late'],
      note: '麻油爆香湯底很暖胃，天氣冷首選。',
      createdAt: makeDate(3),
    },
    {
      id: 'default-05',
      name: '早安酥皮蛋餅鋪',
      category: '小吃',
      priceLevel: 1,
      distance: 'walk5',
      mealTimes: ['breakfast', 'lunch'],
      note: '推薦起司薯餅蛋餅配無糖豆漿。',
      createdAt: makeDate(4),
    },
    {
      id: 'default-06',
      name: '老街鹽酥雞滷味',
      category: '小吃',
      priceLevel: 1,
      distance: 'walk5',
      mealTimes: ['dinner', 'late'],
      note: '九層塔放很多，記得加微辣。',
      createdAt: makeDate(5),
    },
    {
      id: 'default-07',
      name: '轉角義式小餐館',
      category: '西式',
      priceLevel: 4,
      distance: 'ride',
      mealTimes: ['lunch', 'dinner'],
      note: '青醬鮮蝦燉飯跟提拉米蘇很值得一試。',
      createdAt: makeDate(6),
    },
    {
      id: 'default-08',
      name: '慢焙黑糖珍奶豆花',
      category: '飲料甜點',
      priceLevel: 1,
      distance: 'walk5',
      mealTimes: ['lunch', 'dinner', 'late'],
      note: '下午嘴饞或宵夜不想吃太飽的好選擇。',
      createdAt: makeDate(7),
    },
  ];
}

export function detectCurrentMealTime(date = new Date()): MealTimeCode {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 5 * 60 && minutes < 10 * 60 + 30) {
    return 'breakfast';
  }
  if (minutes >= 10 * 60 + 30 && minutes < 14 * 60 + 30) {
    return 'lunch';
  }
  if (minutes >= 14 * 60 + 30 && minutes < 21 * 60) {
    return 'dinner';
  }
  return 'late';
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
}

export function getDefaultFilters(autoMealTime: MealTimeCode | 'all' = detectCurrentMealTime()): FilterState {
  return {
    maxBudget: 0,
    categories: [],
    maxDistance: 'all',
    mealTime: autoMealTime,
    excludeRecent: false,
    recentDays: 3,
  };
}

export function isValidCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

export function isValidPriceLevel(value: unknown): value is PriceLevel {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

export function isValidDistance(value: unknown): value is DistanceCode {
  return value === 'walk5' || value === 'walk10' || value === 'ride';
}

export function isValidMealTime(value: unknown): value is MealTimeCode {
  return value === 'breakfast' || value === 'lunch' || value === 'dinner' || value === 'late';
}

export function isValidRestaurantRecord(item: unknown): item is Restaurant {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  if (typeof obj.id !== 'string' || obj.id.trim().length === 0) return false;
  if (typeof obj.name !== 'string') return false;
  const trimmedName = obj.name.trim();
  if (trimmedName.length < 1 || trimmedName.length > NAME_MAX_LENGTH) return false;
  if (!isValidCategory(obj.category)) return false;
  if (!isValidPriceLevel(obj.priceLevel)) return false;
  if (!isValidDistance(obj.distance)) return false;
  if (!Array.isArray(obj.mealTimes) || obj.mealTimes.length < 1) return false;
  if (!obj.mealTimes.every(isValidMealTime)) return false;
  if (obj.note !== undefined && (typeof obj.note !== 'string' || obj.note.length > NOTE_MAX_LENGTH)) {
    return false;
  }
  if (obj.createdAt !== undefined && typeof obj.createdAt !== 'string') return false;
  return true;
}

export function isValidHistoryRecord(item: unknown): item is HistoryRecord {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  if (typeof obj.historyId !== 'string' || obj.historyId.trim().length === 0) return false;
  if (typeof obj.restaurantId !== 'string' || obj.restaurantId.trim().length === 0) return false;
  if (typeof obj.restaurantName !== 'string' || obj.restaurantName.trim().length === 0) return false;
  if (typeof obj.selectedAt !== 'string' || Number.isNaN(new Date(obj.selectedAt).getTime())) return false;
  return true;
}

export function validateBackupImport(
  rawText: string
): { ok: true; restaurants: Restaurant[]; history: HistoryRecord[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: '檔案格式錯誤，無法解析為有效的 JSON。' };
  }

  let rawRestaurants: unknown;
  let rawHistory: unknown = [];

  if (Array.isArray(parsed)) {
    // Allow direct array of restaurants as well
    rawRestaurants = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    rawRestaurants = obj.restaurants;
    if (obj.history !== undefined) {
      rawHistory = obj.history;
    }
  } else {
    return { ok: false, error: '匯入檔案結構不符合格式要求。' };
  }

  if (!Array.isArray(rawRestaurants)) {
    return { ok: false, error: '匯入資料中缺少 restaurants 清單陣列。' };
  }
  if (!Array.isArray(rawHistory)) {
    return { ok: false, error: '匯入資料中的 history 欄位格式不正確。' };
  }

  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  const restaurants: Restaurant[] = [];

  for (let i = 0; i < rawRestaurants.length; i += 1) {
    const item = rawRestaurants[i];
    if (!isValidRestaurantRecord(item)) {
      return { ok: false, error: `第 ${i + 1} 筆餐廳資料欄位不完整或超出限制。` };
    }
    const cleanName = item.name.trim();
    const nameKey = cleanName.toLowerCase();
    if (seenNames.has(nameKey)) {
      return { ok: false, error: `匯入資料包含重複餐廳名稱：「${cleanName}」。` };
    }
    if (seenIds.has(item.id)) {
      return { ok: false, error: `匯入資料包含重複的餐廳 ID。` };
    }
    seenNames.add(nameKey);
    seenIds.add(item.id);

    const uniqueMeals = Array.from(new Set(item.mealTimes));
    restaurants.push({
      id: item.id,
      name: cleanName,
      category: item.category,
      priceLevel: item.priceLevel,
      distance: item.distance,
      mealTimes: uniqueMeals,
      note: (item.note ?? '').trim().slice(0, NOTE_MAX_LENGTH),
      createdAt: item.createdAt || new Date().toISOString(),
    });
  }

  const history: HistoryRecord[] = [];
  for (let i = 0; i < rawHistory.length; i += 1) {
    const item = rawHistory[i];
    if (!isValidHistoryRecord(item)) {
      return { ok: false, error: `第 ${i + 1} 筆歷史紀錄格式不正確。` };
    }
    history.push({
      historyId: item.historyId,
      restaurantId: item.restaurantId,
      restaurantName: item.restaurantName.trim(),
      selectedAt: item.selectedAt,
    });
  }

  history.sort((a, b) => new Date(b.selectedAt).getTime() - new Date(a.selectedAt).getTime());

  return { ok: true, restaurants, history };
}
