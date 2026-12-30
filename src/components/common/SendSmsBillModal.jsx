import { useState, useMemo } from 'react';
import { MessageSquare, Send, X, RotateCcw, Loader2, Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  buildBillSmsMessage,
  estimateSmsSegments,
  formatLkRecipient,
  getSmsConfig,
  sendSms
} from '../../services/smsService';
import { notify } from '../../utils/toast';

function SendSmsBillModalContent({
  onClose,
  invoiceData,
  options,
  initialPhone,
  presetMessage,
  modalTitle,
  modalSubtitle,
  messageLabel,
  submitLabel,
  onSent
}) {
  const defaultMessage = useMemo(() => {
    if (presetMessage !== undefined && presetMessage !== null) {
      return String(presetMessage);
    }
    return invoiceData ? buildBillSmsMessage(invoiceData, options) : '';
  }, [presetMessage, invoiceData, options]);

  const presetPhone =
    initialPhone ||
    invoiceData?.customerPhone ||
    invoiceData?.phone ||
    invoiceData?.whatsappNumber ||
    '';

  const [phoneInput, setPhoneInput] = useState(presetPhone);
  const [message, setMessage] = useState(defaultMessage);
  const [sending, setSending] = useState(false);

  const smsConfig = useMemo(() => getSmsConfig(), []);
  const recipientStatus = useMemo(() => formatLkRecipient(phoneInput), [phoneInput]);
  const segmentStats = useMemo(() => estimateSmsSegments(message), [message]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!recipientStatus.valid) {
      notify.error(recipientStatus.error || 'Please enter a valid mobile number');
      return;
    }
    if (!message.trim()) {
      notify.error('SMS message cannot be empty');
      return;
    }

    setSending(true);
    try {
      const result = await sendSms({
        recipient: recipientStatus.formatted,
        message: message.trim()
      });

      notify.success(`SMS sent to +${result.recipient} via ${result.senderId}`);
      if (typeof onSent === 'function') {
        await onSent(result, phoneInput.trim());
      }
      onClose();
    } catch (err) {
      console.error('SMS send failed:', err);
      notify.error(err.message || 'Failed to send SMS');
    } finally {
      setSending(false);
    }
  };

  const clientLabel = invoiceData?.customerName || invoiceData?.name || 'Customer';
  const refLabel =
    invoiceData?.invoiceNo ||
    (invoiceData?.id ? `#${String(invoiceData.id).slice(0, 8).toUpperCase()}` : 'Direct SMS');

  const resolvedTitle = modalTitle || 'Send Bill via SMS';
  const resolvedSubtitle = modalSubtitle || `${clientLabel} • ${refLabel}`;

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] shadow-2xl overflow-hidden text-[#F8FAFC]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
                {resolvedTitle}
              </h3>
              <p className="text-[11px] text-[#94A3B8] truncate font-mono">
                {resolvedSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {/* Recipient Phone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-[#60A5FA]" />
                Customer Mobile Number
              </label>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1A2234] border border-[#2A354D] text-[#94A3B8]">
                Sender: <strong className="text-[#F8FAFC]">{smsConfig.senderId}</strong>
              </span>
            </div>

            <input
              type="text"
              autoFocus
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0719989000 or 94719989000"
              className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] font-mono outline-none transition-colors"
            />

            {phoneInput.trim() ? (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-mono">
                {recipientStatus.valid ? (
                  <span className="text-[#4ADE80] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Normalized: {recipientStatus.formatted}
                  </span>
                ) : (
                  <span className="text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {recipientStatus.error}
                  </span>
                )}
              </div>
            ) : !presetPhone.trim() ? (
              <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                No number on file — enter a mobile number to save &amp; send in one step.
              </p>
            ) : null}
          </div>

          {/* Editable SMS Content */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                {messageLabel || 'SMS Message'}
              </label>
              <button
                type="button"
                onClick={() => setMessage(defaultMessage)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer"
                title="Reset to default SMS text"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-[#0F1521] border border-[#1E293B] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg p-3 text-xs text-[#E2E8F0] font-mono leading-relaxed outline-none resize-none custom-scrollbar transition-colors"
            />

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
              <span>
                {segmentStats.length} chars • {segmentStats.isUnicode ? 'Unicode (70/seg)' : 'GSM-7 (160/seg)'}
              </span>
              <span className={segmentStats.segments > 2 ? 'text-amber-400 font-semibold' : 'text-[#94A3B8]'}>
                {segmentStats.segments} SMS {segmentStats.segments === 1 ? 'part' : 'parts'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E293B]">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={sending || !recipientStatus.valid || !message.trim()}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitLabel || (!presetPhone.trim() ? 'Save & Send SMS' : 'Send SMS')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SendSmsBillModal({
  isOpen,
  onClose,
  invoiceData = null,
  options = {},
  initialPhone = '',
  presetMessage = null,
  modalTitle = '',
  modalSubtitle = '',
  messageLabel = '',
  submitLabel = '',
  onSent = null
}) {
  if (!isOpen || (!invoiceData && presetMessage === null)) return null;

  const modalKey = `${invoiceData?.id || invoiceData?.invoiceNo || modalTitle || 'sms'}-${initialPhone || ''}`;
  return (
    <SendSmsBillModalContent
      key={modalKey}
      onClose={onClose}
      invoiceData={invoiceData}
      options={options}
      initialPhone={initialPhone}
      presetMessage={presetMessage}
      modalTitle={modalTitle}
      modalSubtitle={modalSubtitle}
      messageLabel={messageLabel}
      submitLabel={submitLabel}
      onSent={onSent}
    />
  );
}
