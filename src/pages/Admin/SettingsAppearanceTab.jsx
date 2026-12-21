import { Palette, Check, RotateCcw, Save, LayoutDashboard, ShoppingCart, Wrench, Plus } from 'lucide-react';
import {
  SIDEBAR_COLOR_PRESETS,
  BUTTON_COLOR_PRESETS,
  darkenHex
} from '../../utils/appearanceTheme';

export default function SettingsAppearanceTab({
  appearance,
  onChangeAppearance,
  onSaveAppearance,
  onResetAppearance,
  savingAppearance
}) {
  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Color Pickers & Presets */}
        <div className="lg:col-span-7 space-y-5">
          {/* Sidebar Frame Color */}
          <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 text-[#A78BFA] flex items-center justify-center">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">Sidebar &amp; Outer Frame Color</h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    Changes the left navigation sidebar and nested outer frame border live
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#0F1521] border border-[#1E293B] text-[#CBD5E1]">
                {appearance.sidebarColor}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SIDEBAR_COLOR_PRESETS.map((preset) => {
                const isSelected = appearance.sidebarColor.toUpperCase() === preset.color.toUpperCase();
                return (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => onChangeAppearance({ ...appearance, sidebarColor: preset.color })}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1A2234] border-[#3B82F6] ring-1 ring-[#3B82F6]/40 text-[#F8FAFC]'
                        : 'bg-[#0F1521] border-[#1E293B] hover:border-[#2A354D] text-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg border border-white/20 flex items-center justify-center shrink-0"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-medium block truncate">{preset.name}</span>
                      <span className="text-[10px] font-mono text-[#64748B]">{preset.color}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Hex Picker */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E293B]">
              <span className="text-xs text-[#94A3B8]">Custom Sidebar Color</span>
              <div className="flex items-center gap-2.5">
                <label className="relative flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F1521] border border-[#2A354D] hover:border-[#3B82F6] cursor-pointer text-xs font-mono text-[#F8FAFC]">
                  <input
                    type="color"
                    value={appearance.sidebarColor}
                    onChange={(e) =>
                      onChangeAppearance({ ...appearance, sidebarColor: e.target.value.toUpperCase() })
                    }
                    className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span>{appearance.sidebarColor}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Primary Button & Accent Color */}
          <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white border border-white/15"
                  style={{ backgroundColor: appearance.buttonColor }}
                >
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">Primary Button &amp; Action Color</h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    Updates primary action buttons and active highlights across POS, Repairs &amp; Admin
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#0F1521] border border-[#1E293B] text-[#CBD5E1]">
                {appearance.buttonColor}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {BUTTON_COLOR_PRESETS.map((preset) => {
                const isSelected = appearance.buttonColor.toUpperCase() === preset.color.toUpperCase();
                return (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() =>
                      onChangeAppearance({
                        ...appearance,
                        buttonColor: preset.color,
                        buttonHoverColor: preset.hover
                      })
                    }
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1A2234] border-[#3B82F6] ring-1 ring-[#3B82F6]/40 text-[#F8FAFC]'
                        : 'bg-[#0F1521] border-[#1E293B] hover:border-[#2A354D] text-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg border border-white/20 flex items-center justify-center shrink-0"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-medium block truncate">{preset.name}</span>
                      <span className="text-[10px] font-mono text-[#64748B]">{preset.color}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Button Hex Picker */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E293B]">
              <span className="text-xs text-[#94A3B8]">Custom Button Color</span>
              <div className="flex items-center gap-2.5">
                <label className="relative flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F1521] border border-[#2A354D] hover:border-[#3B82F6] cursor-pointer text-xs font-mono text-[#F8FAFC]">
                  <input
                    type="color"
                    value={appearance.buttonColor}
                    onChange={(e) => {
                      const nextColor = e.target.value.toUpperCase();
                      onChangeAppearance({
                        ...appearance,
                        buttonColor: nextColor,
                        buttonHoverColor: darkenHex(nextColor, 14)
                      });
                    }}
                    className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span>{appearance.buttonColor}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Mini Admin Preview + Save/Reset Actions */}
        <div className="lg:col-span-5 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Live Portal Preview</h3>
              <p className="text-[11px] text-[#94A3B8]">Real-time preview before saving</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
              Live Sync
            </span>
          </div>

          {/* Mini Shell Preview */}
          <div
            className="rounded-xl overflow-hidden border border-[#1E293B] flex h-56 shadow-xl"
            style={{ backgroundColor: appearance.sidebarColor }}
          >
            {/* Mini Sidebar */}
            <div className="w-32 p-3 flex flex-col justify-between shrink-0">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded bg-white/10" />
                  <div className="h-2.5 w-16 rounded bg-white/80" />
                </div>

                <div className="space-y-1 pt-2">
                  <div
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-white"
                    style={{ backgroundColor: `${appearance.buttonColor}33` }}
                  >
                    <LayoutDashboard className="w-3 h-3" style={{ color: appearance.buttonColor }} />
                    <span>Dashboard</span>
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] text-white/60">
                    <ShoppingCart className="w-3 h-3" />
                    <span>POS</span>
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] text-white/60">
                    <Wrench className="w-3 h-3" />
                    <span>Repairs</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <span className="text-[9px] font-mono text-white/50">DESH Hub</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              </div>
            </div>

            {/* Mini Inner Frame */}
            <div className="flex-1 pt-2 pr-1.5 pb-1.5 min-w-0">
              <div className="w-full h-full bg-[#0B0F17] rounded-tl-2xl rounded-tr-lg rounded-b-lg border-t border-l border-[#1E293B] p-3 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1E293B]">
                  <span className="text-[10px] text-[#94A3B8]">Settings &gt; Appearance</span>
                  <button
                    type="button"
                    className="px-2.5 py-1 rounded-full text-[10px] font-semibold text-white flex items-center gap-1"
                    style={{ backgroundColor: appearance.buttonColor }}
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>New Action</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 my-auto">
                  <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-lg p-2.5">
                    <div className="h-2 w-12 rounded bg-[#334155]" />
                    <div className="h-3.5 w-16 rounded bg-[#F8FAFC]/80 mt-2" />
                  </div>
                  <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-lg p-2.5">
                    <div className="h-2 w-10 rounded bg-[#334155]" />
                    <div className="h-3.5 w-14 rounded mt-2" style={{ backgroundColor: appearance.buttonColor }} />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#1E293B]">
                  <span className="px-2.5 py-1 rounded-md text-[10px] bg-[#1A2234] border border-[#2A354D] text-[#CBD5E1]">
                    Secondary
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-md text-[10px] font-semibold text-white"
                    style={{ backgroundColor: appearance.buttonColor }}
                  >
                    Primary Button
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E293B]">
            <button
              type="button"
              onClick={onResetAppearance}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-xs font-medium text-[#CBD5E1] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>

            <button
              type="button"
              onClick={onSaveAppearance}
              disabled={savingAppearance}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-50"
              style={{ backgroundColor: appearance.buttonColor }}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingAppearance ? 'Saving...' : 'Save Appearance'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
