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
      <div className="bg-[#050c18] text-slate-200">
        {/* Top App Store Hero */}
        <section className="relative pt-8 sm:pt-12 pb-6 sm:pb-8 overflow-hidden border-b border-sky-500/10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[50rem] h-[20rem] bg-sky-500/10 rounded-full blur-[150px] pointer-events-none" />

          <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10 space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#071326] hover:bg-slate-900 border border-slate-800 hover:border-sky-500/40 text-xs font-bold text-slate-300 hover:text-sky-300 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>මුල් පිටුවට ආපසු (Home)</span>
            </Link>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-300 text-xs font-bold uppercase tracking-wider">
                  <Store className="w-3.5 h-3.5 text-sky-400" />
                  <span>Official DESH Digital Ecosystem</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                  DESH <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">App Store</span>
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  DESH Digital Hub විසින් නිර්මාණය කළ <span className="text-sky-300 font-semibold">DocNook, DESH EduHub සහ DESH Orbit</span> ඇතුළු සියලුම Web Apps, Study Portals සහ Windows Desktop Software කෙලින්ම Open කර හෝ Download කර භාවිතා කරන්න.
                </p>
              </div>

              <a
                href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub!%20DESH%20App%20Store%20එකේ%20App%20එකක්%20ගැන%20විස්තර%20දැනගන්න%20අවශ්‍යයි."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 text-xs sm:text-sm font-black transition-all shadow-lg shadow-emerald-950/40 shrink-0 self-start lg:self-auto"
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
          <div className="rounded-3xl bg-gradient-to-r from-[#081a34] via-[#0a1e3d] to-[#071326] border border-sky-500/25 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-2xl">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles className="w-4 h-4" />
                <span>100% Free & Safe Tools • Built by DESH Digital Hub</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                අලුත් Feature එකක් හෝ Custom Software Solution එකක් අවශ්‍යද?
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                අපේ Apps භාවිතා කිරීමේදී ගැටලුවක් ඇත්නම් හෝ ඔබේ ව්‍යාපාරයට විශේෂ Software/Website එකක් නිර්මාණය කරගැනීමට අවශ්‍ය නම් අප හා සම්බන්ධ වන්න.
              </p>
            </div>

            <a
              href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub!%20මට%20DESH%20Apps%20/%20Custom%20Software%20ගැන%20විමසන්න%20අවශ්‍යයි."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 text-xs sm:text-sm font-black transition-all shadow-lg shrink-0"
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
