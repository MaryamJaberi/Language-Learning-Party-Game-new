export type ThemeMode = 'system' | 'light' | 'dark';

export type AccessibilityTheme =
  | 'default'
  | 'dyslexia'
  | 'adhd'
  | 'autism'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia';

export interface ThemePreferences {
  mode: ThemeMode;
  a11yTheme: AccessibilityTheme;
  largeText?: boolean;
}

export interface AccessibilityThemeMeta {
  id: AccessibilityTheme;
  group: 'standard' | 'cognitive' | 'colorblind';
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  /** Preview swatches: [bg, primary, success, warning, danger] */
  swatchesLight: [string, string, string, string, string];
  swatchesDark: [string, string, string, string, string];
}

export const THEME_STORAGE_KEY = 'dour_theme_prefs';

export const DEFAULT_THEME_PREFS: ThemePreferences = {
  mode: 'system',
  a11yTheme: 'default',
  largeText: false,
};

export const ACCESSIBILITY_THEMES: AccessibilityThemeMeta[] = [
  {
    id: 'default',
    group: 'standard',
    titleFa: 'استاندارد (پیش‌فرض)',
    titleEn: 'Standard (Default)',
    descFa: 'پالت رنگی اصلی دور با کنتراست استاندارد WCAG AA.',
    descEn: 'Original Dour palette with standard WCAG AA contrast.',
    swatchesLight: ['#EEF3FA', '#2347C5', '#12B5A4', '#F5B52E', '#E0533C'],
    swatchesDark: ['#0E1530', '#5B7CF0', '#12B5A4', '#F5B52E', '#E0533C'],
  },
  {
    id: 'dyslexia',
    group: 'cognitive',
    titleFa: 'دوستدار دیسلکسیا (خوانایی بالا)',
    titleEn: 'Dyslexia-Friendly',
    descFa: 'پس‌زمینه کرم ملایم بدون خیرگی، فاصله بیشتر کلمات و خطوط، بدون فونت کج.',
    descEn: 'Warm low-glare background, wider word & line spacing, no italics.',
    swatchesLight: ['#FAF4E4', '#1E4A8C', '#1D7A68', '#C98A1C', '#B84233'],
    swatchesDark: ['#1A1916', '#7BA7F0', '#4FC4AE', '#E5B44C', '#E06B5A'],
  },
  {
    id: 'adhd',
    group: 'cognitive',
    titleFa: 'تمرکز بالا (ADHD)',
    titleEn: 'ADHD Focus Mode',
    descFa: 'حذف انیمیشن‌های مزاحم و تزئینات پس‌زمینه، رنگ‌های آرام و خطوط فوکوس واضح.',
    descEn: 'Disables distracting animations & background clutter with calm colors and clear focus rings.',
    swatchesLight: ['#F4F6F8', '#2C5AA0', '#2E7D6B', '#C48B28', '#B84A39'],
    swatchesDark: ['#12161E', '#6B9BF2', '#4CAF96', '#D9A74A', '#D96B5B'],
  },
  {
    id: 'autism',
    group: 'cognitive',
    titleFa: 'حالت آرام و کم‌محرک (اوتیسم)',
    titleEn: 'Autism Sensory-Calm',
    descFa: 'رنگ‌های پاستلی بسیار ملایم، حذف کامل چشمک‌زدن و انیمیشن‌ها و حاشیهٔ آرامش‌بخش.',
    descEn: 'Soft muted pastel tones, zero flashing or bouncing motion, and gentle sensory contrast.',
    swatchesLight: ['#F3F5F2', '#4A6B82', '#528078', '#B89A58', '#A8645B'],
    swatchesDark: ['#161A1D', '#7FA1B8', '#78ABA1', '#C9B179', '#C98A82'],
  },
  {
    id: 'protanopia',
    group: 'colorblind',
    titleFa: 'پروتانوپیا (کوررنگی قرمز)',
    titleEn: 'Protanopia (Red-Blind)',
    descFa: 'جایگزینی رنگ‌های قرمز و سبز با آبی عمیق، کهربایی و فیروزه‌ای روشن (پالت Okabe-Ito).',
    descEn: 'Replaces red/green pairs with distinct deep blue, amber, and sky cyan (Okabe-Ito).',
    swatchesLight: ['#F2F5FA', '#0072B2', '#009E73', '#E69F00', '#56B4E9'],
    swatchesDark: ['#0E1424', '#56B4E9', '#00B88A', '#F0B429', '#7CC8F8'],
  },
  {
    id: 'deuteranopia',
    group: 'colorblind',
    titleFa: 'دوتروپیا (کوررنگی سبز)',
    titleEn: 'Deuteranopia (Green-Blind)',
    descFa: 'تفکیک کامل رنگ‌های کلیدی با آبی رویال، طلایی گرم و بنفش تیره.',
    descEn: 'Clear hue & luminance separation using royal blue, warm gold, and deep plum.',
    swatchesLight: ['#F3F5FA', '#005AB5', '#1A85FF', '#DC8B00', '#882255'],
    swatchesDark: ['#0F1422', '#5FA8FF', '#64B5F6', '#F2B035', '#D66BA0'],
  },
  {
    id: 'tritanopia',
    group: 'colorblind',
    titleFa: 'تریتانوپیا (کوررنگی آبی-زرد)',
    titleEn: 'Tritanopia (Blue-Yellow)',
    descFa: 'حذف تداخل آبی و زرد با استفاده از زرشکی، سبزآبی تیره و نارنجی مرجانی.',
    descEn: 'Eliminates blue/yellow confusion using crimson, deep teal, and coral.',
    swatchesLight: ['#F7F4F5', '#C81D4E', '#00796B', '#E65100', '#37474F'],
    swatchesDark: ['#191216', '#FF5C8D', '#26A69A', '#FF8A50', '#90A4AE'],
  },
  {
    id: 'achromatopsia',
    group: 'colorblind',
    titleFa: 'آکروماتوپسیا (کنتراست بالا / تک‌رنگ)',
    titleEn: 'Achromatopsia (High Contrast)',
    descFa: 'تک‌رنگ با کنتراست حداکثری WCAG AAA و کادرهای ضخیم؛ بدون نیاز به تشخیص رنگ.',
    descEn: 'WCAG AAA monochrome high-contrast palette with bold outlines; zero color dependency.',
    swatchesLight: ['#FFFFFF', '#111111', '#2B2B2B', '#525252', '#000000'],
    swatchesDark: ['#0A0A0A', '#FFFFFF', '#D4D4D4', '#A3A3A3', '#F5F5F5'],
  },
];

const VALID_MODES: ThemeMode[] = ['system', 'light', 'dark'];
const VALID_A11Y: AccessibilityTheme[] = [
  'default',
  'dyslexia',
  'adhd',
  'autism',
  'protanopia',
  'deuteranopia',
  'tritanopia',
  'achromatopsia',
];

type ThemeListener = (prefs: ThemePreferences, resolved: 'light' | 'dark') => void;
const listeners = new Set<ThemeListener>();
let mediaQueryBound = false;

export function getThemePreferences(): ThemePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_THEME_PREFS };
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_PREFS };
    const parsed = JSON.parse(raw);
    const mode: ThemeMode = VALID_MODES.includes(parsed?.mode) ? parsed.mode : 'system';
    const a11yTheme: AccessibilityTheme = VALID_A11Y.includes(parsed?.a11yTheme)
      ? parsed.a11yTheme
      : 'default';
    const largeText = Boolean(parsed?.largeText);
    return { mode, a11yTheme, largeText };
  } catch {
    return { ...DEFAULT_THEME_PREFS };
  }
}

export function getSystemColorScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function resolveThemeMode(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  return getSystemColorScheme();
}

function getThemeColorHex(resolved: 'light' | 'dark', a11yTheme: AccessibilityTheme): string {
  const meta = ACCESSIBILITY_THEMES.find((t) => t.id === a11yTheme) || ACCESSIBILITY_THEMES[0];
  return resolved === 'dark' ? meta.swatchesDark[0] : meta.swatchesLight[0];
}

export function applyThemePreferences(prefs: ThemePreferences): 'light' | 'dark' {
  const resolved = resolveThemeMode(prefs.mode);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-mode', prefs.mode);
    root.setAttribute('data-a11y-theme', prefs.a11yTheme);
    root.setAttribute('data-large-text', prefs.largeText ? 'true' : 'false');
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;

    if (document.body) {
      document.body.setAttribute('data-theme', resolved);
      document.body.setAttribute('data-a11y-theme', prefs.a11yTheme);
      document.body.setAttribute('data-large-text', prefs.largeText ? 'true' : 'false');
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', getThemeColorHex(resolved, prefs.a11yTheme));
    }
  }
  return resolved;
}

export function saveThemePreferences(partial: Partial<ThemePreferences>): ThemePreferences {
  const current = getThemePreferences();
  const next: ThemePreferences = {
    mode: partial.mode && VALID_MODES.includes(partial.mode) ? partial.mode : current.mode,
    a11yTheme:
      partial.a11yTheme && VALID_A11Y.includes(partial.a11yTheme)
        ? partial.a11yTheme
        : current.a11yTheme,
    largeText:
      typeof partial.largeText === 'boolean' ? partial.largeText : Boolean(current.largeText),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  const resolved = applyThemePreferences(next);
  listeners.forEach((fn) => fn(next, resolved));
  return next;
}

export function toggleLightDarkMode(): ThemePreferences {
  const current = getThemePreferences();
  const resolved = resolveThemeMode(current.mode);
  return saveThemePreferences({ mode: resolved === 'dark' ? 'light' : 'dark' });
}

export function toggleLargeTextMode(): ThemePreferences {
  const current = getThemePreferences();
  return saveThemePreferences({ largeText: !current.largeText });
}

export function resetThemePreferences(): ThemePreferences {
  return saveThemePreferences({ ...DEFAULT_THEME_PREFS });
}

export function subscribeThemePreferences(listener: ThemeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function initThemeSystem(): ThemePreferences {
  const prefs = getThemePreferences();
  applyThemePreferences(prefs);

  if (!mediaQueryBound && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mediaQueryBound = true;
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const latest = getThemePreferences();
        if (latest.mode === 'system') {
          const resolved = applyThemePreferences(latest);
          listeners.forEach((fn) => fn(latest, resolved));
        }
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleChange);
      } else if (typeof (mq as any).addListener === 'function') {
        (mq as any).addListener(handleChange);
      }
    } catch {
      // Ignore unsupported matchMedia
    }
  }

  return prefs;
}
