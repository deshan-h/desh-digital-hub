import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Store,
  ExternalLink,
  Download,
  CheckCircle2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Globe,
  Smartphone,
  Monitor,
  FileText,
  GraduationCap,
  Orbit,
  Search,
  Share2,
  Info,
  Sparkles
} from 'lucide-react';
import WhatsAppIcon from '../common/WhatsAppIcon';
import { notify } from '../../utils/toast';
import {
  STORE_CATEGORIES,
  ACCENT_THEMES,
  getCachedStoreApps,
  fetchStoreApps
} from '../../constants/projectsData';

const FALLBACK_IMAGE = '/images/services/online_applications.webp';

function AppStoreIcon({ app, className = 'w-6 h-6' }) {
  const lower = (app?.title || '').toLowerCase();
  if (lower.includes('docnook')) return <FileText className={className} />;
  if (lower.includes('edu')) return <GraduationCap className={className} />;
  if (lower.includes('orbit')) return <Orbit className={className} />;
  if (app?.category === 'Windows Apps') return <Monitor className={className} />;
  if (app?.category === 'Mobile / PWA') return <Smartphone className={className} />;
  return <Globe className={className} />;
}

/**
 * DESH App Store Showcase.
 * Renders an App Store-style storefront for DocNook, EduHub, DESH Orbit, and any future apps.
 * Supports `mode="home"` (Featured storefront + link to /store) and `mode="page"` (full store).
 */
export default function SoftwareProjectsShowcase({ mode = 'home' }) {
  const isFullPage = mode === 'page';
  const [apps, setApps] = useState(() => getCachedStoreApps());
  const [activeCategory, setActiveCategory] = useState('All Apps');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    let isMounted = true;
    fetchStoreApps()
      .then(({ items, fromRemote }) => {
        if (isMounted && fromRemote && Array.isArray(items) && items.length > 0) {
          setApps(items);
        }
      })
      .catch((err) => {
        console.warn('Failed to load store apps from Supabase:', err);
      });
    return () => { isMounted = false; };
  }, []);

  const activeApps = useMemo(
    () => apps.filter((a) => a.active !== false),
    [apps]
  );

  const visibleApps = useMemo(() => {
    let list = activeApps;

    if (!isFullPage) {
      const featured = list.filter((a) => a.featured !== false);
      if (featured.length > 0) list = featured;
    }

    if (activeCategory !== 'All Apps') {
      list = list.filter((a) => a.category === activeCategory);
    }

    if (isFullPage && searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter((a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.platform.toLowerCase().includes(q) ||
        a.highlights.some((h) => h.toLowerCase().includes(q))
      );
    }

    return isFullPage ? list : list.slice(0, 6);
  }, [activeApps, activeCategory, isFullPage, searchTerm]);

  const modalImages = useMemo(() => {
    if (!selectedApp) return [];
    const imgs = [selectedApp.image, ...(selectedApp.gallery || [])].filter(Boolean);
    return imgs.length > 0 ? Array.from(new Set(imgs)) : [FALLBACK_IMAGE];
  }, [selectedApp]);

  const openAppModal = (app) => {
    setSelectedApp(app);
    setActiveImageIdx(0);
  };

  const handleNextImage = useCallback(() => {
    if (modalImages.length <= 1) return;
    setActiveImageIdx((prev) => (prev + 1) % modalImages.length);
  }, [modalImages.length]);

  const handlePrevImage = useCallback(() => {
    if (modalImages.length <= 1) return;
    setActiveImageIdx((prev) => (prev - 1 + modalImages.length) % modalImages.length);
  }, [modalImages.length]);

  useEffect(() => {
    if (!selectedApp) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedApp(null);
      if (e.key === 'ArrowRight') handleNextImage();
      if (e.key === 'ArrowLeft') handlePrevImage();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedApp, handleNextImage, handlePrevImage]);

  const handleCopyAppLink = async (app) => {
    if (!app?.appUrl) return;
    try {
      await navigator.clipboard.writeText(app.appUrl);
      notify.success(`${app.title} link copied!`);
    } catch {
      notify.error('Could not copy link');
    }
  };

  const handleSupportWhatsApp = (app) => {
    const text = encodeURIComponent(
      `Hi DESH Digital Hub! මම DESH App Store එකේ [${app.title}] භාවිතා කරනවා. ඒ ගැන පොඩි උදව්වක් / විස්තරයක් දැනගන්න පුළුවන්ද?`
    );
    window.open(`https://wa.me/94719989000?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  if (!isFullPage && activeApps.length === 0) {
    return null;
  }

  return (
    <section
      id="app-store"
      className={`${isFullPage ? 'py-6 sm:py-10' : 'py-14 sm:py-20 border-t border-[#1E293B]'} relative overflow-hidden bg-[#0B0F17]`}
    >
      <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10">
        {/* Home Section Header */}
        {!isFullPage && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/25 text-[#60A5FA] text-[11px] font-bold uppercase tracking-wider mb-3">
                <Store className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>DESH App Store • Free Tools & Platforms</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
                DESH App Store
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-[#94A3B8] mt-2 leading-relaxed">
                අප විසින් නිර්මාණය කළ <span className="text-[#38BDF8] font-semibold">Web Apps, Study Portals සහ Desktop Software</span> සෘජුවම Open කර හෝ Download කර භාවිතා කරන්න — 100% නොමිලේ!
              </p>
            </div>

            <Link
              to="/store"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 self-start md:self-auto group"
            >
              <span>App Store එකට යන්න ({activeApps.length})</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        )}

        {/* Store Category Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STORE_CATEGORIES.map((cat) => {
              const count = cat === 'All Apps'
                ? activeApps.length
                : activeApps.filter((a) => a.category === cat).length;
              if (cat !== 'All Apps' && count === 0) return null;
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                      : 'bg-[#141B2A] text-[#94A3B8] hover:text-[#F8FAFC] border-[#1F2A3F] hover:border-[#2A354D]'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded-md ${
                      isSelected ? 'bg-white/20 text-white font-bold' : 'bg-[#0F1521] text-[#94A3B8]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {isFullPage && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search apps, PDF, OCR, past papers..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:outline-none text-xs sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
              />
            </div>
          )}
        </div>

        {/* App Store Cards Grid */}
        {visibleApps.length === 0 ? (
          <div className="rounded-2xl border border-[#1F2A3F] bg-[#141B2A] p-10 text-center space-y-2">
            <Store className="w-8 h-8 text-[#64748B] mx-auto" />
            <p className="text-sm font-bold text-[#F8FAFC]">No apps matched your search.</p>
            <p className="text-xs text-[#94A3B8]">Try clearing the filter or search query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleApps.map((app) => {
              const theme = ACCENT_THEMES[app.accent] || ACCENT_THEMES.sky;
              const isDownload = app.actionType === 'download';

              return (
                <article
                  key={app.id}
                  className="group rounded-2xl bg-[#141B2A] border border-[#1F2A3F] hover:border-[#3B82F6]/50 transition-all duration-200 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Top Store Preview Image (Unobstructed Artwork) */}
                    <div
                      onClick={() => openAppModal(app)}
                      className="relative aspect-[16/9] overflow-hidden bg-[#0F1521] cursor-pointer border-b border-[#1E293B]"
                    >
                      <img
                        src={app.image || FALLBACK_IMAGE}
                        alt={app.title}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>

                    {/* App Icon + Title Row (App Store Style) */}
                    <div className="p-5 space-y-3.5">
                      <div className="flex items-start gap-3.5">
                        <div
                          onClick={() => openAppModal(app)}
                          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${theme.iconBox} flex items-center justify-center shrink-0 cursor-pointer group-hover:scale-105 transition-transform`}
                        >
                          <AppStoreIcon app={app} className="w-6 h-6" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              onClick={() => openAppModal(app)}
                              className="text-lg font-bold text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors truncate cursor-pointer"
                            >
                              {app.title}
                            </h3>
                            {app.version && (
                              <span className="text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-md bg-[#0F1521] text-[#94A3B8] border border-[#1E293B] shrink-0">
                                {app.version}
                              </span>
                            )}
                          </div>
                          {app.subtitle && (
                            <p className="text-xs font-semibold text-[#38BDF8] truncate mt-0.5">
                              {app.subtitle}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${theme.badge}`}>
                              {app.platform}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                              {app.priceBadge || 'Free'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-3">
                        {app.description}
                      </p>

                      {/* Highlight Chips */}
                      {app.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {app.highlights.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#0F1521] text-[#94A3B8] border border-[#1E293B]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Store Action Row */}
                  <div className="px-5 py-3.5 border-t border-[#1E293B] bg-[#0F1521]/60 flex items-center gap-2.5">
                    {app.appUrl && (
                      <a
                        href={app.appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                      >
                        {isDownload ? (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Download</span>
                          </>
                        ) : (
                          <>
                            <span>Open App</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </>
                        )}
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => openAppModal(app)}
                      className={`${app.appUrl ? '' : 'flex-1 '}inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-[#1A2234] hover:bg-[#232E45] text-[#F8FAFC] border border-[#2A354D] text-xs font-semibold transition-colors cursor-pointer`}
                      title="App Details & Features"
                    >
                      <Info className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>විස්තර</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* APP STORE LISTING DETAIL MODAL                           */}
      {/* ======================================================== */}
      {selectedApp && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#0B0F17]/90 backdrop-blur-md"
          onClick={() => setSelectedApp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#141B2A] border border-[#1F2A3F] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* App Store Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[#1E293B] bg-[#0F1521] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br ${(ACCENT_THEMES[selectedApp.accent] || ACCENT_THEMES.sky).iconBox} flex items-center justify-center shrink-0`}
                >
                  <AppStoreIcon app={selectedApp} className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-xl font-bold text-[#F8FAFC] truncate">
                      {selectedApp.title}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 uppercase">
                      {selectedApp.priceBadge || 'Free'}
                    </span>
                  </div>
                  <p className="text-xs text-[#38BDF8] font-medium truncate">
                    {selectedApp.subtitle || selectedApp.category}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-2 rounded-xl bg-[#1A2234] hover:bg-rose-600 text-[#94A3B8] hover:text-white border border-[#2A354D] transition-colors cursor-pointer shrink-0"
                aria-label="Close App Details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 custom-scrollbar">
              {/* Screenshot Stage */}
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-[#1E293B] bg-[#0B0F17] aspect-video flex items-center justify-center">
                  <img
                    src={modalImages[activeImageIdx] || FALLBACK_IMAGE}
                    alt={`${selectedApp.title} preview ${activeImageIdx + 1}`}
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                    className="w-full h-full object-contain bg-[#0B0F17]"
                  />

                  {modalImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#141B2A]/90 hover:bg-[#3B82F6] text-[#F8FAFC] border border-[#2A354D] flex items-center justify-center cursor-pointer transition-colors"
                        aria-label="Previous Preview"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextImage}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#141B2A]/90 hover:bg-[#3B82F6] text-[#F8FAFC] border border-[#2A354D] flex items-center justify-center cursor-pointer transition-colors"
                        aria-label="Next Preview"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <span className="absolute bottom-3 right-3 text-[11px] font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-[#0B0F17]/90 text-[#38BDF8] border border-[#1E293B]">
                        {activeImageIdx + 1} / {modalImages.length}
                      </span>
                    </>
                  )}
                </div>

                {modalImages.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {modalImages.map((imgUrl, idx) => (
                      <button
                        key={imgUrl + idx}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`w-20 h-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                          activeImageIdx === idx
                            ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/30'
                            : 'border-[#1E293B] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Description + Action Sidebar */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
                      <span>About This App</span>
                    </h4>
                    <p className="text-sm text-[#94A3B8] leading-relaxed whitespace-pre-line">
                      {selectedApp.fullDescription || selectedApp.description}
                    </p>
                  </div>

                  {selectedApp.features.length > 0 && (
                    <div className="pt-2 space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                        Key Features
                      </h4>
                      <ul className="space-y-2">
                        {selectedApp.features.map((feat, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#F8FAFC]">
                            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Right Info & Launch Panel */}
                <div className="space-y-4 bg-[#0F1521] border border-[#1E293B] rounded-xl p-4 h-fit">
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-[#1E293B]">
                      <span className="text-[#94A3B8]">Platform</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedApp.platform}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-[#1E293B]">
                      <span className="text-[#94A3B8]">Version</span>
                      <span className="font-mono tabular-nums font-bold text-[#38BDF8]">{selectedApp.version || 'Latest'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-[#1E293B]">
                      <span className="text-[#94A3B8]">Access</span>
                      <span className="font-semibold text-[#4ADE80]">{selectedApp.priceBadge || 'Free'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[#94A3B8]">Publisher</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedApp.developer || 'DESH Digital Hub'}</span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    {selectedApp.appUrl && (
                      <a
                        href={selectedApp.appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        {selectedApp.actionType === 'download' ? (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Download Installer (.exe)</span>
                          </>
                        ) : (
                          <>
                            <ExternalLink className="w-4 h-4" />
                            <span>Open & Use Now</span>
                          </>
                        )}
                      </a>
                    )}

                    {selectedApp.appUrl && (
                      <button
                        type="button"
                        onClick={() => handleCopyAppLink(selectedApp)}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#1A2234] hover:bg-[#232E45] text-[#F8FAFC] border border-[#2A354D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Copy App Link</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSupportWhatsApp(selectedApp)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#22C55E]/10 hover:bg-[#22C55E] text-[#4ADE80] hover:text-slate-950 border border-[#22C55E]/30 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>App Support (WhatsApp)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
