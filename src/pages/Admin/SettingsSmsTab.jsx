import { useState, useMemo, useRef } from 'react';
import {
  MessageSquare,
  Save,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Loader2,
  KeyRound,
  Radio,
  Globe,
  Clock,
  FileText,
  RotateCcw
} from 'lucide-react';
import {
  DEFAULT_SMS_TEMPLATES,
  DEFAULT_TEXTLK_HTTP_URL,
  DEFAULT_TEXTLK_OAUTH_URL,
  SMS_TEMPLATE_FIELDS,
  estimateSmsSegments,
  fetchAllSmsReports,
  formatLkRecipient,
  renderSmsTemplate,
  sendSms,
  validateSenderId
} from '../../services/smsService';
import { notify } from '../../utils/toast';

const CARD_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-5';
const SUBCARD_CLASS = 'bg-[#0F1521] border border-[#1E293B] rounded-[12px] p-4';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg outline-none transition-colors duration-150 font-mono';
const LABEL_CLASS = 'text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1.5';

export default function SettingsSmsTab({
  smsConfig,
  onChangeSmsConfig,
  onSaveSmsConfig,
  savingSmsConfig
}) {
  const [showToken, setShowToken] = useState(false);
  const [testPhone, setTestPhone] = useState('0719989000');
  const [testMessage, setTestMessage] = useState(
    'DESH Digital Hub: Text.lk SMS Gateway test message. System connected!'
  );
  const [sendingTest, setSendingTest] = useState(false);
  const [lastTestResult, setLastTestResult] = useState(null);

  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [activeTemplateKey, setActiveTemplateKey] = useState(SMS_TEMPLATE_FIELDS[0].key);
  const templateTextareaRef = useRef(null);

  const templatesMap = useMemo(
    () => ({ ...DEFAULT_SMS_TEMPLATES, ...(smsConfig.templates || {}) }),
    [smsConfig.templates]
  );

  const activeTemplateMeta = useMemo(
    () => SMS_TEMPLATE_FIELDS.find((t) => t.key === activeTemplateKey) || SMS_TEMPLATE_FIELDS[0],
    [activeTemplateKey]
  );

  const activeTemplateValue = templatesMap[activeTemplateMeta.key] || DEFAULT_SMS_TEMPLATES[activeTemplateMeta.key];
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

  const senderCheck = useMemo(() => validateSenderId(smsConfig.senderId), [smsConfig.senderId]);
  const testPhoneCheck = useMemo(() => formatLkRecipient(testPhone), [testPhone]);

  const handleFieldChange = (field, value) => {
    onChangeSmsConfig({
      ...smsConfig,
      [field]: value
    });
  };

  const handleSendTestSms = async (e) => {
    e.preventDefault();
    if (!testPhoneCheck.valid) {
      notify.error(testPhoneCheck.error || 'Invalid test recipient number');
      return;
    }
    if (!senderCheck.valid) {
      notify.error(senderCheck.error || 'Invalid Sender ID');
      return;
    }
    if (!smsConfig.apiToken?.trim()) {
      notify.error('Please enter your Text.lk API Token first.');
      return;
    }

    setSendingTest(true);
    setLastTestResult(null);
    try {
      const res = await sendSms({
        recipient: testPhoneCheck.formatted,
        message: testMessage.trim(),
        senderId: smsConfig.senderId,
        apiToken: smsConfig.apiToken,
        apiUrl: smsConfig.apiUrl
      });
      setLastTestResult({
        ok: true,
        detail: `Delivered to +${res.recipient} using Sender ID "${res.senderId}"`
      });
      notify.success(`Test SMS sent to +${res.recipient}!`);
    } catch (err) {
      setLastTestResult({
        ok: false,
        detail: err.message || 'Test SMS failed'
      });
      notify.error(err.message || 'Failed to send test SMS');
    } finally {
      setSendingTest(false);
    }
  };

  const handleLoadLogs = async () => {
    setLoadingLogs(true);
    setLogsError('');
    try {
      const res = await fetchAllSmsReports();
      const rawData = res?.data?.data || res?.data || [];
      setLogs(Array.isArray(rawData) ? rawData.slice(0, 12) : []);
      if (!Array.isArray(rawData) || rawData.length === 0) {
        notify.success('Connected to Text.lk, no recent SMS logs returned.');
      }
    } catch (err) {
      setLogsError(err.message || 'Could not load SMS logs');
      notify.error(err.message || 'Failed to fetch SMS logs');
    } finally {
      setLoadingLogs(false);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Gateway Credentials & Behavior */}
        <div className={`${CARD_CLASS} lg:col-span-7 space-y-4`}>
          <div className="flex items-start justify-between gap-3 border-b border-[#1E293B] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">
                  Text.lk SMS Gateway Configuration
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Configure HTTP/OAuth endpoints, Sender ID, and API token for customer bill SMS delivery.
                </p>
              </div>
            </div>

            <span
              className={`text-[11px] font-mono px-2.5 py-1 rounded-full border shrink-0 ${
                smsConfig.apiToken
                  ? 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              {smsConfig.apiToken ? 'Token Ready' : 'Token Missing'}
            </span>
          </div>

          <div className="space-y-3.5">
            {/* API Token */}
            <div>
              <label className={LABEL_CLASS}>
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="w-3 h-3 text-[#60A5FA]" />
                  API Token (Text.lk Developers)
                </span>
              </label>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={smsConfig.apiToken || ''}
                  onChange={(e) => handleFieldChange('apiToken', e.target.value)}
                  placeholder="10254|..."
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  title={showToken ? 'Hide API Token' : 'Show API Token'}
                >
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Sender ID + HTTP URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={LABEL_CLASS}>
                  <span className="inline-flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-[#60A5FA]" />
                    Sender ID (Max 11 Chars)
                  </span>
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={smsConfig.senderId || ''}
                  onChange={(e) => handleFieldChange('senderId', e.target.value)}
                  placeholder="TextLKDemo"
                  className={INPUT_CLASS}
                />
                <p className={`mt-1 text-[11px] font-mono ${senderCheck.valid ? 'text-[#64748B]' : 'text-amber-400'}`}>
                  {senderCheck.valid
                    ? `${(smsConfig.senderId || '').trim().length}/11 characters • Approved ID or TextLKDemo`
                    : senderCheck.error}
                </p>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-[#60A5FA]" />
                    HTTP API Endpoint
                  </span>
                </label>
                <input
                  type="url"
                  value={smsConfig.apiUrl || DEFAULT_TEXTLK_HTTP_URL}
                  onChange={(e) => handleFieldChange('apiUrl', e.target.value)}
                  placeholder={DEFAULT_TEXTLK_HTTP_URL}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* OAuth v3 Endpoint */}
            <div>
              <label className={LABEL_CLASS}>OAuth 2.0 API v3 Endpoint (Status / Logs)</label>
              <input
                type="url"
                value={smsConfig.oauthUrl || DEFAULT_TEXTLK_OAUTH_URL}
                onChange={(e) => handleFieldChange('oauthUrl', e.target.value)}
                placeholder={DEFAULT_TEXTLK_OAUTH_URL}
                className={INPUT_CLASS}
              />
            </div>

            {/* Default POS Auto-Send Toggle */}
            <label className={`${SUBCARD_CLASS} flex items-center justify-between gap-3 cursor-pointer hover:border-[#2A354D] transition-colors`}>
              <div>
                <div className="text-xs font-semibold text-[#F8FAFC]">
                  Enable &quot;Send Bill via SMS&quot; by default on POS
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  When checked, POS automatically sends a bill SMS after checkout whenever a customer phone number is filled.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(smsConfig.autoSendOnPos)}
                onChange={(e) => handleFieldChange('autoSendOnPos', e.target.checked)}
                className="w-4 h-4 rounded border-[#2A354D] text-[#3B82F6] focus:ring-[#3B82F6] bg-[#1A2234] cursor-pointer shrink-0"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2 border-t border-[#1E293B]">
            <button
              type="button"
              onClick={onSaveSmsConfig}
              disabled={savingSmsConfig || !senderCheck.valid}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {savingSmsConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{savingSmsConfig ? 'Saving...' : 'Save SMS Settings'}</span>
            </button>
          </div>
        </div>

        {/* Right: Live Test SMS Sender */}
        <div className={`${CARD_CLASS} lg:col-span-5 flex flex-col justify-between space-y-4`}>
          <form onSubmit={handleSendTestSms} className="space-y-3.5">
            <div className="border-b border-[#1E293B] pb-3.5">
              <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <Send className="w-4 h-4 text-[#4ADE80]" />
                Send Test SMS
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Verify your Text.lk token, Sender ID, and delivery route immediately.
              </p>
            </div>

            <div>
              <label className={LABEL_CLASS}>Test Recipient Mobile</label>
              <input
                type="text"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="0719989000"
                className={INPUT_CLASS}
              />
              {testPhone.trim() && (
                <p className={`mt-1 text-[11px] font-mono ${testPhoneCheck.valid ? 'text-[#4ADE80]' : 'text-amber-400'}`}>
                  {testPhoneCheck.valid ? `Formatted: ${testPhoneCheck.formatted}` : testPhoneCheck.error}
                </p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Test Message Body</label>
              <textarea
                rows={4}
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                className={`${INPUT_CLASS} resize-none leading-relaxed`}
              />
            </div>

            {lastTestResult && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  lastTestResult.ok
                    ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#4ADE80]'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                {lastTestResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{lastTestResult.detail}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={sendingTest || !testPhoneCheck.valid || !senderCheck.valid}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border border-[#22C55E]/30 text-[#4ADE80] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {sendingTest ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{sendingTest ? 'Sending Test SMS...' : 'Send Test SMS Now'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#1E293B] text-[11px] text-[#64748B] leading-relaxed">
            Tip: Use your approved business Sender ID from Text.lk once verified, or keep <span className="font-mono text-[#94A3B8]">TextLKDemo</span> for sandbox testing.
          </div>
        </div>
      </div>

      {/* Middle: SMS Templates Section (Per-Field View & Editor) */}
      <div className={CARD_CLASS}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                SMS Templates
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Inspect and customize the exact SMS messages sent across POS, Repairs, Dues, Inquiries, and Reports.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSaveSmsConfig}
            disabled={savingSmsConfig || !senderCheck.valid}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            {savingSmsConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savingSmsConfig ? 'Saving...' : 'Save Templates'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Area / Trigger Selector List */}
          <div className="lg:col-span-4 space-y-2">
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

      {/* Bottom: Recent Outbound SMS Logs via Text.lk API */}
      <div className={CARD_CLASS}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5 mb-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#60A5FA]" />
              Recent Text.lk SMS Reports
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Fetch latest outbound SMS delivery reports directly from Text.lk.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadLogs}
            disabled={loadingLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#60A5FA] ${loadingLogs ? 'animate-spin' : ''}`} />
            <span>{loadingLogs ? 'Loading...' : 'Fetch SMS Logs'}</span>
          </button>
        </div>

        {logsError && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
            {logsError}
          </div>
        )}

        {!logsError && logs.length === 0 ? (
          <div className="text-xs text-[#64748B] py-6 text-center">
            Click &quot;Fetch SMS Logs&quot; to inspect outbound message statuses from Text.lk.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2A3F] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-2 pr-3">UID</th>
                  <th className="py-2 px-3">Recipient</th>
                  <th className="py-2 px-3">Sender</th>
                  <th className="py-2 px-3">Message</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A3F]">
                {logs.map((row, idx) => (
                  <tr key={row.uid || row.id || idx} className="hover:bg-[#1A2234]/40">
                    <td className="py-2.5 pr-3 font-mono text-[#60A5FA]">{row.uid || row.id || '-'}</td>
                    <td className="py-2.5 px-3 font-mono text-[#F8FAFC]">{row.to || row.recipient || '-'}</td>
                    <td className="py-2.5 px-3 font-mono text-[#94A3B8]">{row.from || row.sender_id || '-'}</td>
                    <td className="py-2.5 px-3 text-[#CBD5E1] max-w-xs truncate">{row.message || '-'}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                        {row.status || 'Sent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
