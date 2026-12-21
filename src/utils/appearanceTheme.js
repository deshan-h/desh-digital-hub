export const APPEARANCE_STORAGE_KEY = 'desh_appearance_theme';

export const DEFAULT_APPEARANCE = {
  sidebarColor: '#0F1B35',
  buttonColor: '#3B82F6',
  buttonHoverColor: '#2563EB'
};

export const SIDEBAR_COLOR_PRESETS = [
  { name: 'Deep Navy (Default)', color: '#0F1B35' },
  { name: 'Midnight Slate', color: '#0F172A' },
  { name: 'Obsidian Dark', color: '#111622' },
  { name: 'Royal Indigo', color: '#17153B' },
  { name: 'Emerald Pine', color: '#0B2420' },
  { name: 'Plum Wine', color: '#241226' }
];

export const BUTTON_COLOR_PRESETS = [
  { name: 'Electric Blue (Default)', color: '#3B82F6', hover: '#2563EB' },
  { name: 'Vibrant Violet', color: '#8B5CF6', hover: '#7C3AED' },
  { name: 'Cyber Cyan', color: '#06B6D4', hover: '#0891B2' },
  { name: 'Emerald Green', color: '#10B981', hover: '#059669' },
  { name: 'Rose Accent', color: '#F43F5E', hover: '#E11D48' },
  { name: 'Amber Gold', color: '#F59E0B', hover: '#D97706' }
];

const normalizeHex = (hex, fallback) => {
  if (typeof hex !== 'string') return fallback;
  const cleaned = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  return fallback;
};

/** Darken a 6-digit hex color by a percentage (0-100) for crisp hover states. */
export const darkenHex = (hex, percent = 12) => {
  const valid = normalizeHex(hex, DEFAULT_APPEARANCE.buttonColor);
  const num = parseInt(valid.slice(1), 16);
  const factor = Math.max(0, Math.min(1, 1 - percent / 100));
  const r = Math.round(((num >> 16) & 255) * factor);
  const g = Math.round(((num >> 8) & 255) * factor);
  const b = Math.round((num & 255) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
};

export const readStoredAppearance = () => {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw);
    const sidebarColor = normalizeHex(parsed?.sidebarColor, DEFAULT_APPEARANCE.sidebarColor);
    const buttonColor = normalizeHex(parsed?.buttonColor, DEFAULT_APPEARANCE.buttonColor);
    const buttonHoverColor = normalizeHex(parsed?.buttonHoverColor, darkenHex(buttonColor, 14));
    return { sidebarColor, buttonColor, buttonHoverColor };
  } catch {
    return DEFAULT_APPEARANCE;
  }
};

export const applyAppearanceTheme = (theme = DEFAULT_APPEARANCE, persistLocal = true) => {
  const sidebarColor = normalizeHex(theme?.sidebarColor, DEFAULT_APPEARANCE.sidebarColor);
  const buttonColor = normalizeHex(theme?.buttonColor, DEFAULT_APPEARANCE.buttonColor);
  const buttonHoverColor = normalizeHex(theme?.buttonHoverColor, darkenHex(buttonColor, 14));
  const resolved = { sidebarColor, buttonColor, buttonHoverColor };

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--desh-sidebar-bg', sidebarColor);
    root.style.setProperty('--desh-btn-primary', buttonColor);
    root.style.setProperty('--desh-btn-primary-hover', buttonHoverColor);
  }

  if (persistLocal) {
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(resolved));
    } catch {
      // Ignore storage quota errors
    }
  }

  return resolved;
};
