import { createPortal } from 'react-dom';
import {
  Edit,
  X,
  Check,
  UploadCloud,
  Sparkles,
  Save,
  Zap,
  Wand2,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  Palette,
  Layers
} from 'lucide-react';

const MODAL_OVERLAY_CLASS =
  'fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-[#0B0F17]/80 animate-in fade-in duration-150';
const MODAL_CARD_CLASS =
  'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] w-full max-h-[90vh] flex flex-col overflow-hidden text-[#F8FAFC] shadow-2xl';
const MODAL_HEADER_CLASS =
  'px-5 sm:px-6 py-4 border-b border-[#1E293B] bg-[#0F1521] flex items-center justify-between gap-3 shrink-0';
const MODAL_FOOTER_CLASS =
  'shrink-0 px-5 sm:px-6 py-3.5 border-t border-[#1E293B] bg-[#0F1521] flex items-center justify-end gap-2.5';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg outline-none transition-colors duration-150';
const LABEL_CLASS =
  'text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1.5';
const SECONDARY_BTN_CLASS =
  'px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors duration-150 cursor-pointer';
const PRIMARY_BTN_CLASS =
  'px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

/**
 * Modal to edit an existing Promotional Web Banner / Wallpaper
 */
export function BannerEditModal({
  editingBanner,
  setEditingBanner,
  banners = [],
  editImageInputMode,
  setEditImageInputMode,
  editUploading,
  handleEditFileUpload,
  handleOpenAiModal,
  handleSaveEditedBanner
}) {
  if (!editingBanner) return null;

  return createPortal(
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CARD_CLASS} max-w-2xl`}>
        {/* Modal Header */}
        <div className={MODAL_HEADER_CLASS}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
              <Edit className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
                Edit Promotional Banner
              </h3>
              <p className="text-xs text-[#94A3B8] truncate">
                Update headline, graphic flyer, play order, or link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingBanner(null)}
            className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSaveEditedBanner} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
            {/* Image Upload / URL */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Banner Image Flyer
                </label>
                <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEditImageInputMode('file')}
                    className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      editImageInputMode === 'file'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Upload New
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditImageInputMode('url')}
                    className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      editImageInputMode === 'url'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Edit URL
                  </button>
                </div>
              </div>

              {editImageInputMode === 'file' ? (
                <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-4 text-center bg-[#0F1521] transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditFileUpload}
                    disabled={editUploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <UploadCloud className="w-6 h-6 text-[#60A5FA]" />
                    <p className="text-xs font-semibold text-[#F8FAFC]">
                      {editUploading ? 'Uploading to Cloudflare...' : 'Click or drop new flyer image'}
                    </p>
                  </div>
                </div>
              ) : (
                <input
                  type="url"
                  value={editingBanner.imageUrl}
                  onChange={(e) => setEditingBanner({ ...editingBanner, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className={`${INPUT_CLASS} font-mono`}
                />
              )}

              {/* Live Preview */}
              {editingBanner.imageUrl && (
                <div className="p-2.5 bg-[#0F1521] rounded-[12px] border border-[#1E293B] flex items-center gap-3">
                  <img
                    src={editingBanner.imageUrl}
                    alt="Preview"
                    className="w-14 h-14 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Image Active
                    </span>
                    <p className="text-[11px] text-[#94A3B8] truncate font-mono mt-0.5">{editingBanner.imageUrl}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Banner Headline Title
                  </label>
                  <button
                    type="button"
                    onClick={() => handleOpenAiModal('edit')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/40 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>AI Rewrite Copy</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={editingBanner.title}
                  onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="Headline title..."
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Subtext / Promotional Description
                </label>
                <textarea
                  rows={2}
                  value={editingBanner.subtitle}
                  onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })}
                  className={`${INPUT_CLASS} resize-none`}
                  placeholder="Description..."
                />
              </div>
            </div>

            {/* Badge, Play Order, Visibility */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  Badge Tag
                </label>
                <select
                  value={editingBanner.badge}
                  onChange={(e) => setEditingBanner({ ...editingBanner, badge: e.target.value })}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  <option value="PROMOTION">PROMOTION</option>
                  <option value="FEATURED">FEATURED</option>
                  <option value="NEW SERVICE">NEW SERVICE</option>
                  <option value="SPECIAL OFFER">SPECIAL OFFER</option>
                  <option value="EDUCATIONAL">EDUCATIONAL</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Play Order (Sequence #)
                </label>
                <select
                  value={editingBanner.order}
                  onChange={(e) => setEditingBanner({ ...editingBanner, order: Number(e.target.value) })}
                  className={`${INPUT_CLASS} text-[#60A5FA] font-semibold font-mono cursor-pointer`}
                >
                  {banners.map((_, i) => (
                    <option key={i} value={i + 1} className="bg-[#141B2A] text-[#F8FAFC]">
                      Position #{i + 1} {i === 0 ? '(Plays First)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Visibility Status
                </label>
                <select
                  value={editingBanner.active ? 'active' : 'hidden'}
                  onChange={(e) => setEditingBanner({ ...editingBanner, active: e.target.value === 'active' })}
                  className={`${INPUT_CLASS} font-semibold cursor-pointer ${
                    editingBanner.active ? 'text-emerald-400' : 'text-[#94A3B8]'
                  }`}
                >
                  <option value="active" className="bg-[#141B2A] text-emerald-400 font-semibold">
                    Active (Show on Website)
                  </option>
                  <option value="hidden" className="bg-[#141B2A] text-[#94A3B8] font-semibold">
                    Hidden (Draft)
                  </option>
                </select>
              </div>
            </div>

            {/* Target Link & Button Text */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  Button Action Link
                </label>
                <input
                  type="text"
                  value={editingBanner.linkUrl}
                  onChange={(e) => setEditingBanner({ ...editingBanner, linkUrl: e.target.value })}
                  className={`${INPUT_CLASS} font-mono`}
                  placeholder="e.g. #services or https://..."
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Button Label
                </label>
                <input
                  type="text"
                  value={editingBanner.linkText}
                  onChange={(e) => setEditingBanner({ ...editingBanner, linkText: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="e.g. View Details"
                />
              </div>
            </div>
          </div>

          {/* Modal Fixed Footer Actions */}
          <div className={MODAL_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setEditingBanner(null)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={PRIMARY_BTN_CLASS}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Update Banner</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/**
 * Cloudflare Workers AI Copywriter Modal
 */
export function WorkersAiModal({
  isOpen,
  onClose,
  aiTarget,
  aiPrompt,
  setAiPrompt,
  aiLanguage,
  setAiLanguage,
  aiStyle,
  setAiStyle,
  aiBadge,
  setAiBadge,
  aiGenerating,
  aiResult,
  handleGenerateAiCopy,
  handleApplyAiCopy
}) {
  if (!isOpen) return null;

  return createPortal(
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CARD_CLASS} max-w-xl`}>
        {/* Header */}
        <div className={MODAL_HEADER_CLASS}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 flex items-center justify-center text-[#60A5FA] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2 flex-wrap">
                <span>Cloudflare Workers AI Copywriter</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40 uppercase">
                  Free Llama 3.1
                </span>
              </h3>
              <p className="text-xs text-[#94A3B8] truncate">
                Draft catchy banner titles, subtitles & badges tailored for DESH Digital Hub.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar">
          {/* Target indicator */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[12px] bg-[#0F1521] border border-[#1E293B] text-xs">
            <span className="text-[#94A3B8]">Applying copy to:</span>
            <span className="font-semibold text-[#60A5FA]">
              {aiTarget === 'new' ? '+ Add New Banner Form' : 'Current Banner in Edit'}
            </span>
          </div>

          {/* Quick Idea Presets */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mb-2 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Quick Idea Presets (ක්ෂණික අදහස්)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '🚀 SSD & RAM වේගය', prompt: 'පරිගණකයේ වේගය වැඩි කරගන්න NVMe SSD සහ RAM Upgrade විශේෂ වට්ටම්' },
                { label: '💻 ලැප්ටොප් Chip රෙපයාර්', prompt: 'විශ්වාසනීය ලැප්ටොප් මදර්බෝඩ් චිප් ලෙවල් රෙපයාර් සහ නොමිලේ දෝෂ පරීක්ෂාව' },
                { label: '🖨️ Color Print & Binding', prompt: 'උසස් තත්වයේ වර්ණ මුද්‍රණ, ඡායා පිටපත්, සහ පොත් බැඳීම' },
                { label: '🌐 Online අයදුම්පත් (Passport)', prompt: 'මාර්ගගත පාස්පෝට් දිනයන්, රියදුරු බලපත්‍ර සහ රජයේ විභාග අයදුම්පත්' },
                { label: '🎧 පරිගණක උපාංග', prompt: 'Gaming Keyboards, Wireless Mice, Cables සහ CCTV කැමරා උපාංග' },
                { label: '⚡ සති අන්ත 20% Discount', prompt: 'සති අන්ත විශේෂ දීමනා පරිගණක උපාංග සහ සේවාවන් සඳහා 20%ක වට්ටමක්' },
              ].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAiPrompt(preset.prompt);
                    handleGenerateAiCopy(preset.prompt);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] hover:text-[#F8FAFC] border border-[#2A354D] hover:border-[#3B82F6]/50 text-[11px] font-medium transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Input & Style */}
          <div className="space-y-3">
            <div>
              <label className={LABEL_CLASS}>
                Describe what you want to promote (ප්‍රවර්ධනය කිරීමට අවශ්‍ය දේ ඇතුළත් කරන්න) *
              </label>
              <textarea
                rows={2}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="උදා: ලැප්ටොප් SSD upgrade එකක් සමඟ Windows 11 දැමීම 15%ක වට්ටමක් සහිතව..."
                className={`${INPUT_CLASS} resize-none leading-relaxed`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  Language (භාෂාව)
                </label>
                <select
                  value={aiLanguage}
                  onChange={(e) => setAiLanguage(e.target.value)}
                  className={`${INPUT_CLASS} text-[#60A5FA] font-semibold cursor-pointer`}
                >
                  <option value="sinhala">🇱🇰 සිංහල (Sinhala)</option>
                  <option value="singlish">🇱🇰 Singlish (සිංග්ලිෂ්)</option>
                  <option value="english">🇬🇧 English</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Marketing Tone
                </label>
                <select
                  value={aiStyle}
                  onChange={(e) => setAiStyle(e.target.value)}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  <option value="promotional">High-Converting (ආකර්ෂණීය)</option>
                  <option value="urgent">Urgent Offer (සීමිත කාලීන)</option>
                  <option value="premium">Tech Premium (වෘත්තීය)</option>
                  <option value="educational">Educational (පැහැදිලි)</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Preferred Badge
                </label>
                <select
                  value={aiBadge}
                  onChange={(e) => setAiBadge(e.target.value)}
                  className={`${INPUT_CLASS} cursor-pointer`}
                >
                  <option value="">AI Recommended (Auto)</option>
                  <option value="PROMOTION">PROMOTION</option>
                  <option value="FEATURED">FEATURED</option>
                  <option value="NEW SERVICE">NEW SERVICE</option>
                  <option value="SPECIAL OFFER">SPECIAL OFFER</option>
                  <option value="EDUCATIONAL">EDUCATIONAL</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateAiCopy()}
              disabled={aiGenerating || !aiPrompt.trim()}
              className="w-full py-2.5 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Generating Copy with Cloudflare AI...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Generate Banner Copy</span>
                </>
              )}
            </button>
          </div>

          {/* AI Generated Output Preview */}
          {aiResult && (
            <div className="p-4 rounded-[12px] bg-[#0F1521] border border-[#1E293B] space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-[#1E293B] pb-2.5">
                <span className="text-[11px] font-semibold text-[#60A5FA] flex items-center gap-1.5 uppercase tracking-wider">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Generated Output Preview
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40">
                  {aiResult.engine || 'Cloudflare Workers AI'}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {aiResult.badge || 'PROMOTION'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#F8FAFC] leading-snug">
                  {aiResult.title}
                </h4>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {aiResult.subtitle}
                </p>
                <div className="pt-1 flex items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg bg-[#3B82F6] text-white text-[11px] font-semibold inline-flex items-center gap-1">
                    {aiResult.linkText || 'Learn More'}
                    <ArrowRight className="w-3 h-3" />
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B]">
                    Action: {aiResult.linkUrl || '#services'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1E293B] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateAiCopy()}
                  disabled={aiGenerating}
                  className={SECONDARY_BTN_CLASS}
                >
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleApplyAiCopy}
                  className={PRIMARY_BTN_CLASS}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Use This Copy (Apply)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-3 border-t border-[#1E293B] text-[11px] text-[#64748B] bg-[#0F1521]">
          <span>Runs on Cloudflare Free Tier (10,000 free neurons/day)</span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Modal to edit an existing Service Category
 */
export function ServiceEditModal({
  editingService,
  setEditingService,
  editServiceImageMode,
  setEditServiceImageMode,
  editServiceAiPrompt,
  setEditServiceAiPrompt,
  editAiGeneratingServiceImage,
  handleGenerateServiceAiImage,
  editServiceUploading,
  setEditServiceUploading,
  uploadToCloudflare,
  notify,
  handleGenerateServiceDescription,
  editAiGeneratingServiceDesc,
  editSubInput,
  setEditSubInput,
  servicesList = [],
  handleUpdateEditingService
}) {
  if (!editingService) return null;

  return createPortal(
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CARD_CLASS} max-w-2xl`}>
        {/* Modal Header */}
        <div className={MODAL_HEADER_CLASS}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
              <Edit className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
                Edit Service Category • {editingService.title}
              </h3>
              <p className="text-xs text-[#94A3B8] truncate">
                Update category details, Sinhala translation, icon and sub-services
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingService(null)}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleUpdateEditingService} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  Category Title (English) *
                </label>
                <input
                  type="text"
                  value={editingService.title}
                  onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Category Title (Sinhala) *
                </label>
                <input
                  type="text"
                  value={editingService.sinhala}
                  onChange={(e) => setEditingService({ ...editingService, sinhala: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Image section */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Category Visual Image
                </label>
                <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEditServiceImageMode('ai')}
                    className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                      editServiceImageMode === 'ai'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Cloudflare AI
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditServiceImageMode('file')}
                    className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                      editServiceImageMode === 'file'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditServiceImageMode('url')}
                    className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                      editServiceImageMode === 'url'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    URL
                  </button>
                </div>
              </div>

              {editServiceImageMode === 'ai' && (
                <div className="p-3 rounded-[12px] bg-[#0F1521] border border-[#1E293B] flex gap-2">
                  <input
                    type="text"
                    placeholder="Prompt for AI image generation..."
                    value={editServiceAiPrompt}
                    onChange={(e) => setEditServiceAiPrompt(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() => handleGenerateServiceAiImage('edit')}
                    disabled={editAiGeneratingServiceImage}
                    className={`${PRIMARY_BTN_CLASS} shrink-0`}
                  >
                    {editAiGeneratingServiceImage ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Palette className="w-3.5 h-3.5" />
                    )}
                    <span>Generate</span>
                  </button>
                </div>
              )}

              {editServiceImageMode === 'file' && (
                <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-4 text-center bg-[#0F1521] transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={editServiceUploading}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (setEditServiceUploading) setEditServiceUploading(true);
                      try {
                        const res = await uploadToCloudflare(f);
                        setEditingService(prev => ({ ...prev, image: res.url }));
                        notify.success('Image uploaded!');
                      } catch (err) {
                        notify.error(err.message);
                      } finally {
                        if (setEditServiceUploading) setEditServiceUploading(false);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="flex flex-col items-center justify-center gap-1">
                    <UploadCloud className="w-5 h-5 text-[#60A5FA]" />
                    <p className="text-xs font-semibold text-[#F8FAFC]">
                      {editServiceUploading ? 'Uploading to Cloudflare...' : 'Click or drop category image'}
                    </p>
                  </div>
                </div>
              )}

              {editServiceImageMode === 'url' && (
                <input
                  type="url"
                  value={editingService.image}
                  onChange={(e) => setEditingService({ ...editingService, image: e.target.value })}
                  className={`${INPUT_CLASS} font-mono`}
                />
              )}

              {editingService.image && (
                <div className="p-2.5 bg-[#0F1521] rounded-[12px] border border-[#1E293B] flex items-center gap-3">
                  <img
                    src={editingService.image}
                    alt="Visual"
                    className="w-12 h-12 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                  />
                  <p className="text-[11px] text-[#94A3B8] truncate font-mono flex-1">{editingService.image}</p>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Description
                </label>
                <button
                  type="button"
                  onClick={() => handleGenerateServiceDescription('edit', 'sinhala')}
                  disabled={editAiGeneratingServiceDesc}
                  className="text-[11px] font-semibold text-[#60A5FA] hover:text-[#93C5FD] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI Rewrite Description</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={editingService.description}
                onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>

            {/* Sub-services */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Sub-Services ({editingService.items?.length || 0})
                </label>
                <button
                  type="button"
                  onClick={() => handleGenerateServiceDescription('edit', 'english')}
                  disabled={editAiGeneratingServiceDesc}
                  className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-3 h-3" />
                  <span>Suggest Items</span>
                </button>
              </div>

              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Type sub-service and press Enter..."
                  value={editSubInput}
                  onChange={(e) => setEditSubInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = editSubInput.trim();
                      if (!val) return;
                      setEditingService(prev => ({
                        ...prev,
                        items: [...(prev.items || []), { name: val }]
                      }));
                      setEditSubInput('');
                    }
                  }}
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = editSubInput.trim();
                    if (!val) return;
                    setEditingService(prev => ({
                      ...prev,
                      items: [...(prev.items || []), { name: val }]
                    }));
                    setEditSubInput('');
                  }}
                  className={`${SECONDARY_BTN_CLASS} shrink-0 py-1.5`}
                >
                  + Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar p-2 bg-[#0F1521] rounded-[12px] border border-[#1E293B]">
                {(!editingService.items || editingService.items.length === 0) ? (
                  <span className="text-[11px] text-[#64748B] italic p-1">No items</span>
                ) : (
                  editingService.items.map((item, idx) => {
                    const name = typeof item === 'string' ? item : item.name;
                    return (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#CBD5E1] text-[11px]"
                      >
                        <Check className="w-3 h-3 text-[#60A5FA]" />
                        <span>{name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingService(prev => ({
                              ...prev,
                              items: prev.items.filter((_, i) => i !== idx)
                            }));
                          }}
                          className="text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Order & Visibility */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className={LABEL_CLASS}>
                  Display Sequence (Order #)
                </label>
                <select
                  value={editingService.order || 1}
                  onChange={(e) => setEditingService({ ...editingService, order: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono cursor-pointer`}
                >
                  {servicesList.map((_, i) => (
                    <option key={i + 1} value={i + 1} className="bg-[#141B2A]">
                      Order #{i + 1}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Public Visibility
                </label>
                <select
                  value={editingService.active !== false ? 'active' : 'hidden'}
                  onChange={(e) => setEditingService({ ...editingService, active: e.target.value === 'active' })}
                  className={`${INPUT_CLASS} cursor-pointer ${
                    editingService.active !== false ? 'text-emerald-400' : 'text-[#94A3B8]'
                  }`}
                >
                  <option value="active" className="bg-[#141B2A] text-emerald-400">Visible on Public Site</option>
                  <option value="hidden" className="bg-[#141B2A] text-[#94A3B8]">Hidden (Draft)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Modal Fixed Footer */}
          <div className={MODAL_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setEditingService(null)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={PRIMARY_BTN_CLASS}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Update Category</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/**
 * Modal to edit an existing Our Work portfolio showcase item
 */
export function WorkEditModal({
  editingWork,
  setEditingWork,
  worksList = [],
  editWorkImageMode,
  setEditWorkImageMode,
  editWorkUploading,
  handleEditWorkFileUpload,
  handleSaveEditedWork
}) {
  if (!editingWork) return null;

  return createPortal(
    <div className={MODAL_OVERLAY_CLASS}>
      <div className={`${MODAL_CARD_CLASS} max-w-xl`}>
        {/* Header */}
        <div className={MODAL_HEADER_CLASS}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] truncate">Edit Work Item</h3>
              <p className="text-xs text-[#94A3B8] truncate">
                Update photo, title, small description, or display sequence
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingWork(null)}
            className="text-[#94A3B8] hover:text-[#F8FAFC] p-1.5 rounded-lg hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSaveEditedWork} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
            {/* Image Upload / URL */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Work Showcase Image (Portrait or Landscape) *
                </label>
                <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEditWorkImageMode('file')}
                    className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                      editWorkImageMode === 'file'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Upload File
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditWorkImageMode('url')}
                    className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                      editWorkImageMode === 'url'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Image URL
                  </button>
                </div>
              </div>

              {editWorkImageMode === 'file' ? (
                <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-4 text-center bg-[#0F1521] transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditWorkFileUpload}
                    disabled={editWorkUploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <UploadCloud className="w-6 h-6 text-[#60A5FA]" />
                    <p className="text-xs font-semibold text-[#F8FAFC]">
                      {editWorkUploading ? 'Uploading / Processing image...' : 'Click or drop new work photo'}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Supports JPG, PNG, WebP (Portrait or Landscape)</p>
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={editingWork.image || ''}
                  onChange={(e) => setEditingWork({ ...editingWork, image: e.target.value })}
                  placeholder="https://... or /images/services/..."
                  className={`${INPUT_CLASS} font-mono`}
                />
              )}

              {/* Image Preview */}
              {editingWork.image && (
                <div className="p-2.5 bg-[#0F1521] rounded-[12px] border border-[#1E293B] flex items-center gap-3">
                  <img
                    src={editingWork.image}
                    alt="Preview"
                    className="w-14 h-14 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Image Loaded
                    </span>
                    <p className="text-[11px] text-[#94A3B8] truncate font-mono mt-0.5">{editingWork.image}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <label className={LABEL_CLASS}>
                Work Title *
              </label>
              <input
                type="text"
                value={editingWork.title || ''}
                onChange={(e) => setEditingWork({ ...editingWork, title: e.target.value })}
                className={INPUT_CLASS}
                placeholder="e.g. Modern Executive ATS Resume"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className={LABEL_CLASS}>
                Small Description *
              </label>
              <textarea
                rows={3}
                value={editingWork.description || ''}
                onChange={(e) => setEditingWork({ ...editingWork, description: e.target.value })}
                className={`${INPUT_CLASS} resize-none leading-relaxed`}
                placeholder="Concise overview of the work sample or project details..."
                required
              />
            </div>

            {/* Order & Visibility */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className={LABEL_CLASS}>
                  Display Sequence (Order #)
                </label>
                <select
                  value={editingWork.order || 1}
                  onChange={(e) => setEditingWork({ ...editingWork, order: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono cursor-pointer`}
                >
                  {worksList.map((_, i) => (
                    <option key={i + 1} value={i + 1} className="bg-[#141B2A]">
                      Order #{i + 1}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Public Visibility
                </label>
                <select
                  value={editingWork.active !== false ? 'active' : 'hidden'}
                  onChange={(e) => setEditingWork({ ...editingWork, active: e.target.value === 'active' })}
                  className={`${INPUT_CLASS} cursor-pointer ${
                    editingWork.active !== false ? 'text-emerald-400' : 'text-[#94A3B8]'
                  }`}
                >
                  <option value="active" className="bg-[#141B2A] text-emerald-400">Visible on Public Site</option>
                  <option value="hidden" className="bg-[#141B2A] text-[#94A3B8]">Hidden (Draft)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className={MODAL_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setEditingWork(null)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={PRIMARY_BTN_CLASS}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Update Work</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
