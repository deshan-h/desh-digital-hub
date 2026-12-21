import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';

export default function FloatingInquiryButton() {
  const [showBubble, setShowBubble] = useState(false);
  const [isDismissed, setIsDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('desh_support_bubble_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Auto-trigger the support agent speech bubble shortly after page load
  useEffect(() => {
    if (isDismissed) return;

    const timer = setTimeout(() => {
      setShowBubble(true);
    }, 1200);

    return () => clearTimeout(timer);
  }, [isDismissed]);

  const handleScrollToInquiry = (e) => {
    e?.stopPropagation?.();
    setShowBubble(false);
    const formElement = document.getElementById('inquiry');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // Focus name input after scrolling
      setTimeout(() => {
        const nameInput = formElement.querySelector('input[type="text"]');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 700);
    } else {
      window.location.href = '/#inquiry';
    }
  };

  // Listen for global open inquiry event (e.g. from Hero buttons)
  useEffect(() => {
    const handleOpen = () => {
      handleScrollToInquiry();
    };

    window.addEventListener('open-inquiry-modal', handleOpen);
    return () => window.removeEventListener('open-inquiry-modal', handleOpen);
  }, []);

  const handleDismissBubble = (e) => {
    e?.stopPropagation?.();
    setShowBubble(false);
    setIsDismissed(true);
    try {
      sessionStorage.setItem('desh_support_bubble_dismissed', 'true');
    } catch {
      // Ignore sessionStorage access errors
    }
  };

  const handleDirectWhatsApp = (e) => {
    e?.stopPropagation?.();
    setShowBubble(false);
    const text = encodeURIComponent('Hello DESH Digital Hub, I need some information about your services.');
    window.open(`https://wa.me/94719989000?text=${text}`, '_blank');
  };

  return (
    <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end pointer-events-none">
      
      {/* Support Agent Proactive Speech Bubble */}
      <AnimatePresence>
        {showBubble && !isDismissed && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.9 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="pointer-events-auto relative mb-3.5 w-72 sm:w-80 bg-[#141B2A]/95 backdrop-blur-xl rounded-2xl p-3.5 sm:p-4 shadow-2xl border border-[#2A354D]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#1E293B]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full overflow-hidden border border-[#3B82F6]/60 shrink-0 bg-[#0F1521] p-0.5 flex items-center justify-center">
                  <img
                    src="/pwa-192x192.png"
                    alt="DESH Support"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#F8FAFC] flex items-center gap-1.5 leading-none">
                    <span>Desh Hub Support</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                  </span>
                  <span className="text-[9px] font-semibold text-[#4ADE80] block mt-0.5">
                    Online • Help Desk
                  </span>
                </div>
              </div>

              {/* Dismiss Button */}
              <button
                type="button"
                onClick={handleDismissBubble}
                className="text-[#94A3B8] hover:text-[#F8FAFC] p-1 rounded-md hover:bg-[#1A2234] transition cursor-pointer"
                title="Close notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Message Content */}
            <div className="space-y-1.5 text-xs text-[#F8FAFC]">
              <p className="font-bold text-[#38BDF8] flex items-center gap-1.5">
                <span>👋 ඔබට අවශ්‍ය සේවාවක් හෝ විමසීමක් තිබේද?</span>
              </p>
              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                ඔබට අවශ්‍ය සේවාව ගැන විමසීමට <b className="text-[#F8FAFC]">Send Message</b> කරන්න හෝ <b className="text-[#F8FAFC]">WhatsApp</b> හරහා අපට එවන්න!
              </p>
            </div>

            {/* Quick Action Pills */}
            <div className="mt-3 pt-2.5 border-t border-[#1E293B] flex items-center gap-2">
              <button
                type="button"
                onClick={handleScrollToInquiry}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[11px] font-semibold transition-colors active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1.5 truncate"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>Send Message</span>
              </button>
              <button
                type="button"
                onClick={handleDirectWhatsApp}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-[#1A2234] hover:bg-[#232E45] text-[#F8FAFC] text-[11px] font-semibold transition-colors active:scale-95 cursor-pointer text-center border border-[#2A354D] flex items-center justify-center gap-1.5 truncate"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 shrink-0 text-[#22C55E]" />
                <span>WhatsApp</span>
              </button>
            </div>

            {/* Chat Bubble Tail pointing directly to the round button */}
            <div className="absolute -bottom-1.5 right-6 w-3.5 h-3.5 bg-[#141B2A] border-r border-b border-[#2A354D] rotate-45 transform" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Round Support Agent Button */}
      <div className="pointer-events-auto relative group">
        <button
          type="button"
          onClick={handleScrollToInquiry}
          className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#141B2A] p-1 shadow-2xl border-2 border-[#3B82F6] hover:border-[#60A5FA] hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer"
          title="Go to Message Form (පණිවිඩයක් එවන්න)"
          aria-label="DESH Support Agent"
        >
          {/* Logo inside Circle */}
          <div className="w-full h-full rounded-full overflow-hidden bg-[#0F1521] border border-[#1E293B] flex items-center justify-center p-1.5 sm:p-2">
            <img
              src="/pwa-192x192.png"
              alt="DESH Support"
              className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105 pointer-events-none"
            />
          </div>

          {/* Active Online Indicator Beacon */}
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-[#22C55E] border-2 border-[#141B2A]" />
          </span>
        </button>
      </div>

    </div>
  );
}
