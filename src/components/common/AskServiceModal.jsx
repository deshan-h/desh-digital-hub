import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Send, 
  CheckCircle2, 
  PhoneCall, 
  Phone, 
  User, 
  MessageSquare, 
  Sparkles
} from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { inquiryService } from '../../services/supabaseService';
import { notify } from '../../utils/toast';

/**
 * AskServiceModal
 * Reusable modal for "Ask More Details / Prices" across Online Services & Public Services.
 * Submits the inquiry directly to the internal system (inquiries dashboard).
 * Includes an instant WhatsApp / Phone call banner for rapid assistance.
 */
export default function AskServiceModal({
  isOpen,
  onClose,
  serviceTitle = 'General Service',
  serviceCategory = '',
  source = 'Public Services'
}) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    details: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      notify.error('කරුණාකර ඔබගේ නම ඇතුළත් කරන්න.');
      return;
    }

    if (!formData.phone.trim()) {
      notify.error('කරුණාකර ඔබගේ WhatsApp හෝ දුරකථන අංකය ඇතුළත් කරන්න.');
      return;
    }

    setSubmitting(true);
    try {
      await inquiryService.createInquiry({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        service: serviceTitle,
        message: formData.details.trim() || `Inquiry for ${serviceTitle}`,
        source: source
      });

      setIsSuccess(true);
      notify.success('ඔබගේ විමසීම සාර්ථකව පද්ධතියට ලැබුණි!');
    } catch (err) {
      console.error('Failed to submit inquiry:', err);
      notify.error('විමසීම යොමු කිරීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    setFormData({ name: '', phone: '', details: '' });
    onClose();
  };

  const handleWhatsAppCall = () => {
    // Open WhatsApp directly for the shop number
    window.open('https://wa.me/94719989000', '_blank');
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-[#0B0F17]/85 backdrop-blur-md"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="bg-[#141B2A] border border-[#1F2A3F] rounded-2xl p-5 sm:p-7 max-w-lg w-full shadow-2xl relative max-h-[92vh] flex flex-col justify-between overflow-y-auto no-scrollbar"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-3.5 border-b border-[#1E293B]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/25 flex items-center justify-center text-[#60A5FA] shrink-0">
                <Sparkles className="w-5 h-5 text-[#38BDF8]" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider block truncate">
                  {serviceCategory || 'Service Inquiry'}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-tight truncate">
                  Ask More Details / Prices
                </h3>
                <p className="text-xs font-semibold text-[#94A3B8] truncate mt-0.5">
                  {serviceTitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer shrink-0 ml-2"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          {isSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 mx-auto flex items-center justify-center text-[#4ADE80]">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold text-[#F8FAFC]">
                  ඔබගේ විමසීම සාර්ථකව ලැබුණි!
                </h4>
                <p className="text-xs text-[#94A3B8] max-w-sm mx-auto leading-relaxed">
                  <b className="text-[#F8FAFC]">{serviceTitle}</b> පිළිබඳ මිල ගණන් සහ වැඩිදුර තොරතුරු සමඟ අප කණ්ඩායම විසින් ඔබගේ WhatsApp අංකය වෙත කඩිනමින් පිළිතුරු ලබා දෙනු ඇත.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  හරි (Done)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              
              {/* INSTANT CALL BANNER */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/25 flex items-center justify-center text-[#4ADE80] shrink-0">
                      <PhoneCall className="w-4 h-4 text-[#4ADE80]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-[#38BDF8] block truncate">
                        ඉක්මනින් දැනගැනීමට අමතන්න
                      </span>
                      <a
                        href="tel:+94719989000"
                        className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#F8FAFC] hover:text-[#4ADE80] transition-colors whitespace-nowrap block tracking-wide"
                      >
                        +94 71 998 9000
                      </a>
                    </div>
                  </div>

                  {/* WhatsApp Call / Direct Connect Button */}
                  <button
                    type="button"
                    onClick={handleWhatsAppCall}
                    className="px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shrink-0"
                    title="WhatsApp Call (+94 71 998 9000)"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-slate-950 shrink-0" />
                    <span className="whitespace-nowrap">WhatsApp Call</span>
                  </button>
                </div>
              </div>

              {/* Inquiry Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider block mb-1">
                    Your Name (නම) *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. කසුන් පෙරේරා / Kasun Perera"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-[#1A2234] text-[#F8FAFC] placeholder-[#64748B] text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#2A354D] focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider block mb-1">
                    WhatsApp Number (දුරකථන අංකය) *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      placeholder="07x xxx xxxx"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-[#1A2234] text-[#F8FAFC] placeholder-[#64748B] text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#2A354D] focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30 outline-none transition-colors font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider block mb-1">
                    Requirements / Details (අවශ්‍යතාවය හෝ විමසීම) *
                  </label>
                  <div className="relative">
                    <MessageSquare className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <textarea
                      rows={3}
                      required
                      placeholder={`මට ${serviceTitle} පිළිබඳ මිල ගණන් සහ විස්තර දැනගැනීමට අවශ්‍යයි...`}
                      value={formData.details}
                      onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                      className="w-full bg-[#1A2234] text-[#F8FAFC] placeholder-[#64748B] text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#2A354D] focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30 outline-none resize-none transition-colors leading-relaxed"
                    />
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-3 border-t border-[#1E293B] flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <span>යොමු වෙමින්...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-white shrink-0" />
                        <span>Submit Inquiry (විමසීම යොමු කරන්න)</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

            </div>
          )}

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
