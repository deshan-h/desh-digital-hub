import { useState, useMemo, useRef } from 'react';
import { FileText, Loader2, RotateCcw, Save } from 'lucide-react';
import {
  DEFAULT_SMS_TEMPLATES,
  SMS_TEMPLATE_FIELDS,
  estimateSmsSegments,
  renderSmsTemplate
} from '../../services/smsService';
import { notify } from '../../utils/toast';

const CARD_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg outline-none transition-colors duration-150 font-mono';
const LABEL_CLASS = 'text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1.5';

export default function SmsTemplatesPanel({
  smsConfig,
  onChangeSmsConfig,
  onSaveSmsConfig,
  savingSmsConfig = false,
  canSave = true
}) {
  const [activeTemplateKey, setActiveTemplateKey] = useState(SMS_TEMPLATE_FIELDS[0].key);
  const templateTextareaRef = useRef(null);

  const templatesMap = useMemo(
    () => ({ ...DEFAULT_SMS_TEMPLATES, ...(smsConfig?.templates || {}) }),
    [smsConfig?.templates]
  );

  const activeTemplateMeta = useMemo(
    () => SMS_TEMPLATE_FIELDS.find((t) => t.key === activeTemplateKey) || SMS_TEMPLATE_FIELDS[0],
    [activeTemplateKey]
  );

  const activeTemplateValue =
    templatesMap[activeTemplateMeta.key] || DEFAULT_SMS_TEMPLATES[activeTemplateMeta.key];
  const activeTemplatePreview = useMemo(
    () => renderSmsTemplate(activeTemplateValue, activeTemplateMeta.sampleVars),
    [activeTemplateValue, activeTemplateMeta]
  );
  const activeTemplateStats = useMemo(
    () => estimateSmsSegments(activeTemplatePreview),
    [activeTemplatePreview]
  );

  const handleTemplateChange = (key, value) => {
    onChangeSmsConfig({
      ...smsConfig,
      templates: {
        ...templatesMap,
        [key]: value
      }
    });
  };

  const handleResetTemplate = (key) => {
    handleTemplateChange(key, DEFAULT_SMS_TEMPLATES[key]);
    notify.success('Template reset to default text (click Save Templates to apply to cloud).');
  };

  const handleInsertVariable = (varName) => {
    const token = `{{${varName}}}`;
    const el = templateTextareaRef.current;
    if (!el) {
      handleTemplateChange(activeTemplateMeta.key, `${activeTemplateValue}${token}`);
      return;
    }
    const start = el.selectionStart ?? activeTemplateValue.length;
    const end = el.selectionEnd ?? activeTemplateValue.length;
    const updated =
      activeTemplateValue.slice(0, start) + token + activeTemplateValue.slice(end);
    handleTemplateChange(activeTemplateMeta.key, updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + token.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  return (
    <div className={CARD_CLASS}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F8FAFC]">SMS Templates</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Inspect and customize the exact SMS messages sent across POS, Repairs, Dues, Inquiries, Reports, and Bulk SMS.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSaveSmsConfig}
          disabled={savingSmsConfig || !canSave}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {savingSmsConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{savingSmsConfig ? 'Saving...' : 'Save Templates'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Area / Trigger Selector List */}
        <div className="lg:col-span-4 space-y-2 max-h-[380px] overflow-y-auto custom-scrollbar pr-1">
          {SMS_TEMPLATE_FIELDS.map((tpl) => {
            const isSelected = tpl.key === activeTemplateMeta.key;
            const isCustomized =
              templatesMap[tpl.key]?.trim() !== DEFAULT_SMS_TEMPLATES[tpl.key]?.trim();
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => setActiveTemplateKey(tpl.key)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#F8FAFC]'
                    : 'bg-[#0F1521] border-[#1E293B] hover:border-[#2A354D] text-[#CBD5E1]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{tpl.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                      isCustomized
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D]'
                    }`}
                  >
                    {isCustomized ? 'Custom' : 'Default'}
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1 truncate">{tpl.area}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Active Template Editor + Live Sample Preview */}
        <div className="lg:col-span-8 bg-[#0F1521] border border-[#1E293B] rounded-xl p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-2.5">
            <div>
              <h4 className="text-xs font-semibold text-[#F8FAFC]">{activeTemplateMeta.label}</h4>
              <p className="text-[11px] text-[#94A3B8]">{activeTemplateMeta.area}</p>
            </div>
            <button
              type="button"
              onClick={() => handleResetTemplate(activeTemplateMeta.key)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[11px] font-medium text-[#CBD5E1] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-[#60A5FA]" />
              <span>Reset Default</span>
            </button>
          </div>

          {/* Variable Chips */}
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block mb-1.5">
              Click variable to insert into template
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeTemplateMeta.variables.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleInsertVariable(v)}
                  className="px-2 py-0.5 rounded bg-[#1A2234] hover:bg-[#3B82F6]/20 border border-[#2A354D] hover:border-[#3B82F6]/50 text-[11px] font-mono text-[#60A5FA] cursor-pointer transition-colors"
                >
                  {`{{${v}}}`}
                </button>
              ))}
            </div>
          </div>

          {/* Editor & Preview Split */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Template Body</label>
              <textarea
                ref={templateTextareaRef}
                rows={8}
                value={activeTemplateValue}
                onChange={(e) => handleTemplateChange(activeTemplateMeta.key, e.target.value)}
                className={`${INPUT_CLASS} resize-none leading-relaxed`}
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Live SMS Preview
                </span>
                <span className="text-[10px] font-mono text-[#64748B] tabular-nums">
                  {activeTemplateStats.length} chars • {activeTemplateStats.segments}{' '}
                  {activeTemplateStats.segments === 1 ? 'SMS' : 'SMS parts'}
                </span>
              </div>
              <div className="flex-1 bg-[#141B2A] border border-[#1F2A3F] rounded-lg p-3 text-xs font-mono text-[#E2E8F0] whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-[195px] custom-scrollbar">
                {activeTemplatePreview}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
