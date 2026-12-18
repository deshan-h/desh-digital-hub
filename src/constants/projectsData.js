import { settingsService } from '../services/supabaseService';

export const APP_STORE_CACHE_KEY = 'desh_app_store_v2';
export const APP_STORE_SETTING_ID = 'app_store_items';

export const STORE_CATEGORIES = [
  'All Apps',
  'Web Apps',
  'Windows Apps',
  'Mobile / PWA',
  'Websites'
];

export const PLATFORM_OPTIONS = [
  'Web App',
  'Windows (.exe)',
  'PWA (Web + Mobile)',
  'Android APK',
  'Website'
];

export const ACTION_TYPE_OPTIONS = [
  { value: 'open', label: 'Open / Use App' },
  { value: 'download', label: 'Download Installer' }
];

export const ACCENT_THEMES = {
  sky: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    iconBox: 'from-sky-500 to-cyan-400 text-slate-950 shadow-sky-500/25',
    btn: 'from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 shadow-sky-500/20',
    ring: 'hover:border-sky-400/50 hover:shadow-[0_20px_50px_rgba(14,165,233,0.18)]'
  },
  emerald: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    iconBox: 'from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/25',
    btn: 'from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/20',
    ring: 'hover:border-emerald-400/50 hover:shadow-[0_20px_50px_rgba(16,185,129,0.18)]'
  },
  indigo: {
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    iconBox: 'from-indigo-500 to-violet-500 text-white shadow-indigo-500/25',
    btn: 'from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 text-white shadow-indigo-500/20',
    ring: 'hover:border-indigo-400/50 hover:shadow-[0_20px_50px_rgba(99,102,241,0.18)]'
  },
  amber: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    iconBox: 'from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/25',
    btn: 'from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-amber-500/20',
    ring: 'hover:border-amber-400/50 hover:shadow-[0_20px_50px_rgba(245,158,11,0.18)]'
  },
  rose: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    iconBox: 'from-rose-500 to-pink-500 text-white shadow-rose-500/25',
    btn: 'from-rose-500 to-pink-500 hover:from-rose-400 hover:to-pink-400 text-white shadow-rose-500/20',
    ring: 'hover:border-rose-400/50 hover:shadow-[0_20px_50px_rgba(244,63,94,0.18)]'
  }
};

/**
 * Default DESH App Store apps — editable & extendable via Admin -> Settings -> DESH App Store.
 */
export const DEFAULT_STORE_APPS = [
  {
    id: 'app-docnook',
    title: 'DocNook',
    subtitle: 'All-in-One Browser PDF, Print, OCR & Image Suite',
    category: 'Web Apps',
    platform: 'Web App',
    priceBadge: '12 Free Tools',
    version: 'Web App',
    developer: 'DESH Digital Hub',
    accent: 'sky',
    actionType: 'open',
    appUrl: 'https://desh.s.gy/docnook',
    image: '/images/apps/docnook.webp',
    gallery: [],
    description: 'Images to PDF, PDF to JPG/PNG, Merge & Sign PDF, NIC/Passport A4 Sheets, Sinhala/English OCR, QR Studio සහ Bulk Compressor ඇතුළු 100% Browser-Based Private Utility Suite එක.',
    fullDescription: 'DocNook යනු 100% Browser-Based, Private සහ Offline-Ready ලෙස ක්‍රියාත්මක වන Free Tool 12ක් ඇතුළත් PDF, Print, OCR & Image Utility Suite එකකි. Server එකකට files upload නොකරම ආරක්ෂිතව භාවිතා කළ හැක.',
    highlights: ['12 Free Tools', '100% Browser-Based', 'OCR & QR Studio', 'Offline-Ready'],
    features: [
      'Images to PDF, PDF to JPG/PNG & Merge / Organize PDF',
      'PDF Sign & Stamp, Watermark & Page Numbers',
      'ID / NIC Card Sheet, Passport Photo Sheet & Multi-Copy A4 Grid',
      'Image to Text (Sinhala / English OCR) & QR Code Studio',
      'Bulk Image Auto-Crop & PDF / Image Compressor'
    ],
    featured: true,
    active: true,
    order: 1
  },
  {
    id: 'app-eduhub',
    title: 'DESH Edu Hub',
    subtitle: 'All-in-One Sri Lankan Past Papers & Term Test Hub',
    category: 'Mobile / PWA',
    platform: 'PWA (Web + Mobile)',
    priceBadge: 'Free Platform',
    version: 'Free Access',
    developer: 'DESH Digital Hub',
    accent: 'emerald',
    actionType: 'open',
    appUrl: 'https://desh.s.gy/edu-hub',
    image: '/images/apps/eduhub.webp',
    gallery: ['/images/eduhub_qr.webp'],
    description: 'O/L, A/L, Grade 5 Scholarship සහ Grades 1–11 Term Tests සඳහා Sinhala Medium පසුගිය ප්‍රශ්න පත්‍ර හා Provincial Papers 100% නොමිලේ Search කර Download කරගන්න.',
    fullDescription: 'DESH Edu Hub යනු ශ්‍රී ලංකාවේ සිසුන් සඳහා වෙළඳ දැන්වීම් වලින් තොරව (Ad-Free) O/L, A/L, 5 ශ්‍රේණිය ශිෂ්‍යත්ව සහ 1–11 ශ්‍රේණි වාර විභාග ප්‍රශ්න පත්‍ර විෂය හා වර්ෂය අනුව search කර ලබාගත හැකි Free Educational Platform එකකි.',
    highlights: ['O/L & A/L Papers', 'Grades 1-11 Term Tests', 'Grade 5 Scholarship', 'Sinhala Medium'],
    features: [
      'O/L & A/L Past Papers and Grade 5 Scholarship Archive',
      'Grades 1 - 11 Term Test Papers & Provincial / Other Papers',
      'Fast Search by Subject & Year (Sinhala Medium)',
      '100% Free Access • Installable PWA on Mobile & PC'
    ],
    featured: true,
    active: true,
    order: 2
  },
  {
    id: 'app-desh-orbit',
    title: 'DESH Orbit',
    subtitle: 'Next-Gen Frosted Glass Radial Launcher & Quick System Suite',
    category: 'Windows Apps',
    platform: 'Windows 10 / 11',
    priceBadge: '100% Offline',
    version: 'v2.0',
    developer: 'DESH Digital Hub',
    accent: 'indigo',
    actionType: 'download',
    appUrl: 'https://desh.s.gy/desh-orbit',
    image: '/images/apps/desh-orbit.webp',
    gallery: [],
    description: 'Windows 10/11 සඳහා 90° Radial Wheel, 8 Quick Tools Bar, Clipboard History, Win 11 Settings සහ 0ms Fast Engine සමඟ නිර්මාණය කළ 100% Offline Desktop Suite එක.',
    fullDescription: 'DESH Orbit v2.0 යනු Windows 10 සහ Windows 11 පරිගණක වේගවත්ව හැසිරවීමට නිර්මාණය කළ Next-Gen Frosted Glass Radial Launcher & Quick System Suite එකකි. 90° Radial App Wheel, Clipboard History, Accent Themes සහ Quick Tools Bar සමඟ 100% Offline ක්‍රියාත්මක වේ.',
    highlights: ['90° Radial Wheel', '8 Quick Tools Bar', 'Clipboard History', '0ms Fast Engine'],
    features: [
      '90° Frosted Glass Radial Launcher Wheel & Screen Corner Triggers',
      '8 Quick Tools Bar & Instant Win 11 Quick Settings Access',
      'Built-in Searchable Clipboard History (Click Any Item to Copy)',
      'Personalization Themes (Cyan, Emerald, Violet, Amber) & 0ms Engine'
    ],
    featured: true,
    active: true,
    order: 3
  }
];

/**
 * Normalize a store app record so UI and Admin always receive consistent fields.
 */
export function normalizeStoreApp(item = {}, idx = 0) {
  const highlightsSource = Array.isArray(item.highlights)
    ? item.highlights
    : (Array.isArray(item.techStack) ? item.techStack : []);

  return {
    id: item.id || `app_${Date.now()}_${idx}`,
    title: (item.title || '').trim(),
    subtitle: (item.subtitle || item.sinhala || '').trim(),
    category: STORE_CATEGORIES.includes(item.category) && item.category !== 'All Apps'
      ? item.category
      : 'Web Apps',
    platform: (item.platform || 'Web App').trim(),
    priceBadge: (item.priceBadge || 'Free').trim(),
    version: (item.version || 'Latest').trim(),
    developer: (item.developer || 'DESH Digital Hub').trim(),
    accent: ACCENT_THEMES[item.accent] ? item.accent : 'sky',
    actionType: item.actionType === 'download' ? 'download' : 'open',
    appUrl: (item.appUrl || item.liveUrl || '').trim(),
    image: (item.image || '').trim(),
    gallery: Array.isArray(item.gallery) ? item.gallery.filter(Boolean) : [],
    description: (item.description || '').trim(),
    fullDescription: (item.fullDescription || '').trim(),
    highlights: highlightsSource.map((t) => String(t).trim()).filter(Boolean),
    features: Array.isArray(item.features)
      ? item.features.map((f) => String(f).trim()).filter(Boolean)
      : [],
    featured: item.featured !== false,
    active: item.active !== false,
    order: item.order !== undefined && item.order !== null ? Number(item.order) : idx + 1
  };
}

/**
 * Read cached store apps from localStorage safely for instant first render.
 */
export function getCachedStoreApps() {
  try {
    const cached = localStorage.getItem(APP_STORE_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeStoreApp).sort((a, b) => a.order - b.order);
      }
    }
  } catch (e) {
    console.warn('Failed to parse cached store apps:', e);
  }
  return DEFAULT_STORE_APPS.map(normalizeStoreApp);
}

/**
 * Fetch store apps from Supabase settings and refresh local cache.
 */
export async function fetchStoreApps() {
  const data = await settingsService.getSetting(APP_STORE_SETTING_ID);
  if (data && Array.isArray(data.items) && data.items.length > 0) {
    const normalized = data.items
      .map(normalizeStoreApp)
      .sort((a, b) => a.order - b.order);
    try {
      localStorage.setItem(APP_STORE_CACHE_KEY, JSON.stringify(normalized));
    } catch (e) {
      console.warn('Failed to cache store apps:', e);
    }
    return { items: normalized, fromRemote: true };
  }
  return { items: DEFAULT_STORE_APPS.map(normalizeStoreApp), fromRemote: false };
}

/**
 * Save store apps list to Supabase settings and update localStorage cache.
 */
export async function saveStoreApps(list) {
  const ordered = (list || []).map((app, idx) => normalizeStoreApp({ ...app, order: idx + 1 }, idx));
  try {
    localStorage.setItem(APP_STORE_CACHE_KEY, JSON.stringify(ordered));
  } catch (e) {
    console.warn('localStorage error saving store apps:', e);
  }
  await settingsService.saveSetting(APP_STORE_SETTING_ID, { items: ordered });
  return ordered;
}
