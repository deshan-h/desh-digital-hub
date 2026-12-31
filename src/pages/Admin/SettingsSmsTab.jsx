import { useState, useMemo } from 'react';
import {
  MessageSquare,
  Save,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  Radio,
  Globe
} from 'lucide-react';
import {
  DEFAULT_TEXTLK_HTTP_URL,
  DEFAULT_TEXTLK_OAUTH_URL,
  formatLkRecipient,
  sendSms,
  validateSenderId
} from '../../services/smsService';
import { notify } from '../../utils/toast';
import SmsTemplatesPanel from '../../components/sms/SmsTemplatesPanel';
import SmsLogsPanel from '../../components/sms/SmsLogsPanel';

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

      {/* Reusable Templates & Logs Panels */}
      <SmsTemplatesPanel
        smsConfig={smsConfig}
        onChangeSmsConfig={onChangeSmsConfig}
        onSaveSmsConfig={onSaveSmsConfig}
        savingSmsConfig={savingSmsConfig}
        canSave={senderCheck.valid}
      />

      <SmsLogsPanel autoLoad={false} limit={12} />
    </div>
  );
}
