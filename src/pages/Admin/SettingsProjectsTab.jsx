import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Store,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Star,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Download,
  UploadCloud,
  RotateCcw,
  Save,
  X,
  CheckCircle2,
  Image as ImageIcon,
  Link2
} from 'lucide-react';
import { uploadToCloudflare, compressAndConvertToWebP } from '../../services/cloudflareStorage';
import { notify } from '../../utils/toast';
import {
  DEFAULT_STORE_APPS,
  STORE_CATEGORIES,
  PLATFORM_OPTIONS,
  ACTION_TYPE_OPTIONS,
  ACCENT_THEMES,
  getCachedStoreApps,
  fetchStoreApps,
  saveStoreApps,
  normalizeStoreApp
} from '../../constants/projectsData';

const EMPTY_APP_DRAFT = {
  id: '',
  title: '',
  subtitle: '',
  category: 'Web Apps',
  platform: 'Web App',
  priceBadge: '100% Free',
  version: 'Latest',
  developer: 'DESH Digital Hub',
  accent: 'sky',
  actionType: 'open',
  appUrl: '',
  image: '',
  gallery: [],
  description: '',
  fullDescription: '',
  highlights: [],
  features: [],
  featured: true,
  active: true
};

/**
 * Shared image uploader helper: tries Cloudflare R2 first, falls back to compressed WebP Data URL.
 */
async function uploadStoreImage(file) {
  let url = '';
  try {
    const res = await uploadToCloudflare(file, undefined, { maxWidth: 1600, quality: 0.84 });
    if (res?.url) url = res.url;
  } catch (cfErr) {
    console.warn('Cloudflare upload not available, falling back to compressed Data URL:', cfErr);
  }
  if (!url) {
    let fileToRead = file;
    try {
      const comp = await compressAndConvertToWebP(file, { maxWidth: 1400, quality: 0.82 });
      fileToRead = comp.file;
    } catch {
      fileToRead = file;
    }
    url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(ev.target.result);
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(fileToRead);
    });
  }
  return url;
}

export default function SettingsProjectsTab({ onCountChange }) {
  const [apps, setApps] = useState(() => getCachedStoreApps());
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState(EMPTY_APP_DRAFT);
  const [coverMode, setCoverMode] = useState('file');
  const [coverUploading, setCoverUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [featureInput, setFeatureInput] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchStoreApps()
      .then(({ items }) => {
        if (mounted && Array.isArray(items)) {
          setApps(items);
          if (onCountChange) onCountChange(items.length);
        }
      })
      .catch((err) => {
        console.warn('Failed to load store apps:', err);
      });
    return () => { mounted = false; };
  }, [onCountChange]);

  const persistList = async (nextList, successMsg) => {
    setSaving(true);
    try {
      const saved = await saveStoreApps(nextList);
      setApps(saved);
      if (onCountChange) onCountChange(saved.length);
      if (successMsg) notify.success(successMsg);
      return true;
    } catch (err) {
      console.error(err);
      notify.error('Failed to save App Store list to Supabase');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingIndex(null);
    setDraft({ ...EMPTY_APP_DRAFT });
    setCoverMode('file');
    setHighlightInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setModalOpen(true);
  };

  const openEditModal = (app, idx) => {
    setEditingIndex(idx);
    setDraft({
      ...EMPTY_APP_DRAFT,
      ...app,
      gallery: [...(app.gallery || [])],
      highlights: [...(app.highlights || [])],
      features: [...(app.features || [])]
    });
    setCoverMode(app.image?.startsWith('http') || app.image?.startsWith('/') ? 'url' : 'file');
    setHighlightInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setModalOpen(true);
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    try {
      const url = await uploadStoreImage(file);
      setDraft((prev) => ({ ...prev, image: url }));
      notify.success('App banner image compressed & ready!');
    } catch (err) {
      notify.error(err.message || 'Cover image upload failed');
    } finally {
      setCoverUploading(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setGalleryUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const url = await uploadStoreImage(file);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setDraft((prev) => ({ ...prev, gallery: [...prev.gallery, ...uploadedUrls] }));
        notify.success(`${uploadedUrls.length} screenshot(s) added!`);
      }
    } catch (err) {
      notify.error(err.message || 'Gallery upload failed');
    } finally {
      setGalleryUploading(false);
      e.target.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    setDraft((prev) => ({ ...prev, gallery: [...prev.gallery, trimmed] }));
    setGalleryUrlInput('');
  };

  const handleAddHighlights = () => {
    const parts = highlightInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setDraft((prev) => ({
      ...prev,
      highlights: Array.from(new Set([...prev.highlights, ...parts]))
    }));
    setHighlightInput('');
  };

  const handleAddFeature = () => {
    const trimmed = featureInput.trim();
    if (!trimmed) return;
    setDraft((prev) => ({ ...prev, features: [...prev.features, trimmed] }));
    setFeatureInput('');
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      notify.error('App name is required.');
      return;
    }
    if (!draft.image.trim()) {
      notify.error('Please upload an app banner/screenshot or paste an image URL.');
      return;
    }

    const finalHighlights = highlightInput.trim()
      ? Array.from(new Set([...draft.highlights, ...highlightInput.split(',').map((s) => s.trim()).filter(Boolean)]))
      : draft.highlights;
    const finalFeatures = featureInput.trim()
      ? [...draft.features, featureInput.trim()]
      : draft.features;

    const prepared = normalizeStoreApp({
      ...draft,
      id: draft.id || `app_${Date.now()}`,
      highlights: finalHighlights,
      features: finalFeatures
    });

    const next = [...apps];
    if (editingIndex !== null && editingIndex >= 0 && editingIndex < next.length) {
      next[editingIndex] = prepared;
    } else {
      next.push(prepared);
    }

    const ok = await persistList(
      next,
      editingIndex !== null ? 'App listing updated and published!' : 'New app added to DESH App Store!'
    );
    if (ok) {
      setModalOpen(false);
    }
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= apps.length) return;
    const next = [...apps];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await persistList(next, 'Store order updated!');
  };

  const handleToggleFlag = async (idx, field, label) => {
    const next = apps.map((a, i) => (i === idx ? { ...a, [field]: !a[field] } : a));
    await persistList(next, `${label} updated!`);
  };

  const handleDelete = async (idx) => {
    const target = apps[idx];
    if (!window.confirm(`Remove "${target?.title || 'this app'}" from DESH App Store?`)) return;
    const next = apps.filter((_, i) => i !== idx);
    await persistList(next, 'App removed from store!');
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Restore default DESH App Store items (DocNook, DESH EduHub, DESH Orbit)?')) return;
    await persistList(DEFAULT_STORE_APPS, 'Default App Store items restored!');
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Store Header */}
      <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <span>DESH App Store Manager</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                {apps.length} Apps
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage DocNook, EduHub, DESH Orbit and new apps displayed on the Home storefront &{' '}
              <span className="font-mono text-sky-400">/store</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            title="Restore DocNook, EduHub & DESH Orbit defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Defaults</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 text-xs font-black transition-all shadow-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add App</span>
          </button>
        </div>
      </div>

      {/* Store Apps Grid */}
      <div className="bg-[#071326] border border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xl">
        {apps.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Store className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">No apps listed in DESH App Store yet.</p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              + Add First App
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apps.map((app, idx) => (
              <div
                key={app.id || idx}
                className={`rounded-2xl border p-3.5 flex flex-col justify-between space-y-3 transition-all ${
                  app.active !== false
                    ? 'bg-slate-950/85 border-slate-800 hover:border-sky-500/40'
                    : 'bg-slate-950/40 border-slate-800/40 opacity-60'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                    <img
                      src={app.image}
                      alt={app.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-black/75 text-sky-300 border border-white/15">
                        #{idx + 1}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/75 text-cyan-300 border border-white/15">
                        {app.platform}
                      </span>
                    </div>
                    {app.featured && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/25 text-amber-300 border border-amber-400/40 flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        <span>Home</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-white truncate">{app.title}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-emerald-300 border border-slate-800">
                        {app.version || 'Latest'}
                      </span>
                    </div>
                    {app.subtitle && (
                      <p className="text-[11px] text-sky-400 font-semibold truncate">{app.subtitle}</p>
                    )}
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {app.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {(app.highlights || []).slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                    {app.appUrl && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-1">
                        {app.actionType === 'download' ? <Download className="w-2.5 h-2.5" /> : <ExternalLink className="w-2.5 h-2.5" />}
                        <span>{app.actionType === 'download' ? 'Installer' : 'Web Link'}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer Controls */}
                <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0 || saving}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === apps.length - 1 || saving}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(idx, 'featured', 'Home featured status')}
                      disabled={saving}
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        app.featured
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-900 text-slate-500 hover:text-amber-300'
                      }`}
                      title={app.featured ? 'Featured on Home (click to unfeature)' : 'Feature on Home'}
                    >
                      <Star className={`w-3.5 h-3.5 ${app.featured ? 'fill-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(idx, 'active', 'Visibility')}
                      disabled={saving}
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        app.active !== false
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-900 text-slate-500'
                      }`}
                      title={app.active !== false ? 'Visible (click to hide)' : 'Hidden (click to show)'}
                    >
                      {app.active !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {app.appUrl && (
                      <a
                        href={app.appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-sky-600/20 text-sky-400 cursor-pointer"
                        title="Open App URL"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(app, idx)}
                      className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-slate-950 cursor-pointer transition-colors"
                      title="Edit App"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idx)}
                      disabled={saving}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white cursor-pointer transition-colors"
                      title="Delete App"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Store App Modal */}
      {modalOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveDraft}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#071326] border border-sky-500/30 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 bg-[#0a1a33] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Store className="w-5 h-5 text-sky-400" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  {editingIndex !== null ? 'Edit Store App Listing' : 'Add App to DESH App Store'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
              {/* Row 1: App Name, Category, Platform */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    App Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g., DocNook"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Store Category
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  >
                    {STORE_CATEGORIES.filter((c) => c !== 'All Apps').map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Platform
                  </label>
                  <select
                    value={draft.platform}
                    onChange={(e) => setDraft({ ...draft, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  >
                    {PLATFORM_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Subtitle, Version, Price/Access Badge, Accent */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Subtitle / Tagline
                  </label>
                  <input
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                    placeholder="e.g., Print, PDF, OCR & QR Toolkit"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Version
                  </label>
                  <input
                    type="text"
                    value={draft.version}
                    onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                    placeholder="e.g., v2.0.0"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Access Badge
                  </label>
                  <input
                    type="text"
                    value={draft.priceBadge}
                    onChange={(e) => setDraft({ ...draft, priceBadge: e.target.value })}
                    placeholder="e.g., 100% Free"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Action Type, App Link, Accent Color */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Button Action
                  </label>
                  <select
                    value={draft.actionType}
                    onChange={(e) => setDraft({ ...draft, actionType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  >
                    {ACTION_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                    <Link2 className="w-3 h-3 text-sky-400" />
                    <span>App / Download URL *</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={draft.appUrl}
                    onChange={(e) => setDraft({ ...draft, appUrl: e.target.value })}
                    placeholder="https://desh.s.gy/docnook"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Card Accent Theme
                  </label>
                  <select
                    value={draft.accent}
                    onChange={(e) => setDraft({ ...draft, accent: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none capitalize"
                  >
                    {Object.keys(ACCENT_THEMES).map((colorKey) => (
                      <option key={colorKey} value={colorKey}>{colorKey}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cover Banner / App Screenshot */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                    <span>Store Cover Screenshot (16:9 Recommended) *</span>
                  </label>
                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCoverMode('file')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        coverMode === 'file' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverMode('url')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        coverMode === 'url' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {coverMode === 'file' ? (
                  <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-sky-500/40 bg-slate-900/60 hover:bg-slate-900 text-xs text-sky-300 font-bold cursor-pointer">
                    <UploadCloud className="w-4 h-4" />
                    <span>{coverUploading ? 'Compressing & Uploading...' : 'Upload App Screenshot (Auto WebP)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={coverUploading}
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <input
                    type="text"
                    value={draft.image}
                    onChange={(e) => setDraft({ ...draft, image: e.target.value })}
                    placeholder="https://... or /images/..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                )}

                {draft.image && (
                  <div className="relative aspect-video max-h-40 rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                    <img src={draft.image} alt="Cover preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Extra Screenshots Gallery */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-200">
                    Extra App Screenshots (Optional)
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold cursor-pointer">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{galleryUploading ? 'Uploading...' : '+ Upload Screenshots'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={galleryUploading}
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="Or paste extra screenshot URL..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddGalleryUrl}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                {draft.gallery.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {draft.gallery.map((gUrl, gIdx) => (
                      <div key={gUrl + gIdx} className="relative w-24 h-14 rounded-lg overflow-hidden border border-slate-700">
                        <img src={gUrl} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({
                            ...prev,
                            gallery: prev.gallery.filter((_, i) => i !== gIdx)
                          }))}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                          title="Remove screenshot"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Descriptions */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Short Store Description (Shown on Card)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Brief explanation of what users can do with this app..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Detailed App Info (Shown in Store Modal)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.fullDescription}
                    onChange={(e) => setDraft({ ...draft, fullDescription: e.target.value })}
                    placeholder="Full details, privacy notes, and usage instructions..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick Highlight Chips */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-300">
                  Quick Highlight Chips
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddHighlights();
                      }
                    }}
                    placeholder="e.g., PDF & Print, Sinhala OCR, Offline Ready (comma separated)"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddHighlights}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {draft.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {draft.highlights.map((chip) => (
                      <span
                        key={chip}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-sky-300"
                      >
                        <span>{chip}</span>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({
                            ...prev,
                            highlights: prev.highlights.filter((t) => t !== chip)
                          }))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Key Features List */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-300">
                  Key Features List
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Add a key feature bullet..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {draft.features.length > 0 && (
                  <ul className="space-y-1">
                    {draft.features.map((feat, fIdx) => (
                      <li
                        key={fIdx}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({
                            ...prev,
                            features: prev.features.filter((_, i) => i !== fIdx)
                          }))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.featured !== false}
                    onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                    className="w-4 h-4 rounded accent-amber-400"
                  />
                  <span>Show in Home App Store Section</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.active !== false}
                    onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                    className="w-4 h-4 rounded accent-emerald-500"
                  />
                  <span>Visible in Public App Store</span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0a1a33] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || coverUploading || galleryUploading}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
