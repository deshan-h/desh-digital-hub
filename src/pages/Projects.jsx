import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Store, Sparkles } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import SoftwareProjectsShowcase from '../components/home/SoftwareProjectsShowcase';
import WhatsAppIcon from '../components/common/WhatsAppIcon';

export default function Projects() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <MainLayout>
      <div className="bg-[#0B0F17] text-[#F8FAFC]">
        {/* Top App Store Hero */}
        <section className="relative pt-8 sm:pt-12 pb-6 sm:pb-8 overflow-hidden border-b border-[#1E293B]">
          <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10 space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#141B2A] hover:bg-[#1A2234] border border-[#1F2A3F] hover:border-[#3B82F6]/50 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>මුල් පිටුවට ආපසු (Home)</span>
            </Link>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/25 text-[#60A5FA] text-xs font-bold uppercase tracking-wider">
                  <Store className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Official DESH Digital Ecosystem</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-bold text-[#F8FAFC] tracking-tight leading-tight">
                  DESH <span className="text-[#38BDF8]">App Store</span>
                </h1>
                <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                  DESH Digital Hub විසින් නිර්මාණය කළ <span className="text-[#38BDF8] font-semibold">DocNook, DESH EduHub සහ DESH Orbit</span> ඇතුළු සියලුම Web Apps, Study Portals සහ Windows Desktop Software කෙලින්ම Open කර හෝ Download කර භාවිතා කරන්න.
                </p>
              </div>

              <a
                href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub!%20DESH%20App%20Store%20එකේ%20App%20එකක්%20ගැන%20විස්තර%20දැනගන්න%20අවශ්‍යයි."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-slate-950 text-xs sm:text-sm font-bold transition-colors shrink-0 self-start lg:self-auto"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>App Support & Feedback</span>
              </a>
            </div>
          </div>
        </section>

        {/* Full Searchable App Store Grid */}
        <SoftwareProjectsShowcase mode="page" />

        {/* Bottom Store Footer Strip */}
        <section className="container mx-auto px-4 md:px-6 max-w-7xl pt-6 pb-8">
          <div className="rounded-2xl bg-[#141B2A] border border-[#1F2A3F] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Sparkles className="w-4 h-4" />
                <span>100% Free & Safe Tools • Built by DESH Digital Hub</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                අලුත් Feature එකක් හෝ Custom Software Solution එකක් අවශ්‍යද?
              </h2>
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                අපේ Apps භාවිතා කිරීමේදී ගැටලුවක් ඇත්නම් හෝ ඔබේ ව්‍යාපාරයට විශේෂ Software/Website එකක් නිර්මාණය කරගැනීමට අවශ්‍ය නම් අප හා සම්බන්ධ වන්න.
              </p>
            </div>

            <a
              href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub!%20මට%20DESH%20Apps%20/%20Custom%20Software%20ගැන%20විමසන්න%20අවශ්‍යයි."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>WhatsApp (+94 71 998 9000)</span>
            </a>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
