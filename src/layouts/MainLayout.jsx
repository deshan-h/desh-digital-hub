import { useEffect } from 'react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import ScrollToTop from '../components/common/ScrollToTop';
import FloatingInquiryButton from '../components/common/FloatingInquiryButton';

const CLARITY_PROJECT_ID = 'zmcihg16gd';

export default function MainLayout({ children }) {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.clarity ||
      document.querySelector(`script[src*="clarity.ms/tag/${CLARITY_PROJECT_ID}"]`)
    ) {
      return;
    }

    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r);
      t.async = 1;
      t.src = `https://www.clarity.ms/tag/${i}`;
      y = l.getElementsByTagName(r)[0];
      if (y && y.parentNode) {
        y.parentNode.insertBefore(t, y);
      } else {
        l.head.appendChild(t);
      }
    })(window, document, 'clarity', 'script', CLARITY_PROJECT_ID);
  }, []);

  return (
    <div
      className="min-h-screen bg-[#0B0F17] text-[#F8FAFC] font-sans selection:bg-[#3B82F6]/30 selection:text-white flex flex-col relative overflow-hidden"
    >
      {/* Top Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-grow w-full bg-[#0B0F17] relative z-10 pt-0 sm:pt-4 pb-12 sm:pb-16 overflow-hidden">
        {children}
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating Support Agent & Quick Inquiry Widget */}
      <FloatingInquiryButton />

      {/* Floating Back to Top Button */}
      <ScrollToTop />
    </div>
  );
}
