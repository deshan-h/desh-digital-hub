import { motion } from 'framer-motion';
import { 
  Printer, 
  ShieldCheck, 
  Wrench, 
  Globe, 
  CheckCircle2, 
  Clock, 
  Award,
  HeartHandshake
} from 'lucide-react';

/**
 * About Section - Method 1: Modern Split-Grid Layout
 * Consolidates the previously scattered 3 layers (Header card, 4 middle cards, bottom stats bar)
 * into a single, cohesive, luxury 2-column quality & trust showcase.
 */
export default function About() {
  const qualityPillars = [
    {
      icon: Printer,
      iconColor: 'text-sky-400 bg-sky-500/10 border-sky-400/30',
      badge: 'Industrial Grade',
      title: 'High-DPI Precision Printing',
      sub: 'වෘත්තීය මුද්‍රණ ප්‍රමිතිය',
      desc: 'පැහැදිලි ලේඛන, නිවැරදි වර්ණ සංකලනය සහ කල් නොමැකෙන Original තීන්ත මඟින් උසස්ම මුද්‍රණ හා ඡායාරූප ගුණාත්මකභාවය.'
    },
    {
      icon: ShieldCheck,
      iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-400/30',
      badge: '100% Secure',
      title: 'Confidential Document Care',
      sub: 'පූර්ණ දත්ත රහස්‍යභාවය',
      desc: 'ජාතික හැඳුනුම්පත්, විභාග සහතිකපත් සහ රහස්‍ය ලේඛන වල උපරිම පුද්ගලිකත්වය සහ කල්පවත්නා තාප ලැමිනේටින් ආරක්ෂාව.'
    },
    {
      icon: Wrench,
      iconColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-400/30',
      badge: 'Certified Tech',
      title: 'Dedicated PC & Laptop Lab',
      sub: 'පරිගණක අලුත්වැඩියා අංශය',
      desc: 'පළපුරුදු කාර්මික ශිල්පීන් විසින් නිවැරදිව දෝෂ හඳුනාගැනීම, OS ස්ථාපනය සහ Original SSD යොදා පරිගණක වේගවත් කිරීම.'
    },
    {
      icon: Globe,
      iconColor: 'text-amber-400 bg-amber-500/10 border-amber-400/30',
      badge: 'Verified Portal',
      title: 'Government & Online Desk',
      sub: 'විශ්වාසදායී මාර්ගගත ද්වාරය',
      desc: 'රජයේ විභාග, විශ්වවිද්‍යාල ලියාපදිංචි, විදේශ රැකියා සහ මාර්ගගත පෝරම 100% නිරවද්‍යතාවයෙන් කඩිනමින් සම්පූර්ණ කිරීම.'
    }
  ];

  return (
    <section id="about" className="py-20 md:py-24 relative overflow-hidden bg-[#0B0F17] border-t border-[#1E293B]">

      <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10">
        
        {/* Unified 2-Column Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 items-stretch">
          
          {/* ======================================================== */}
          {/* LEFT COLUMN: The Trust & Quality Guarantee Anchor        */}
          {/* ======================================================== */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-8 md:p-9 rounded-2xl bg-[#141B2A] border border-[#1F2A3F] relative overflow-hidden"
          >
            <div className="relative z-10">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/25 text-[#60A5FA] text-xs font-bold uppercase tracking-wider mb-5">
                <Award className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>Why Choose DESH Digital Hub</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse ml-0.5" />
              </div>

              {/* Heading */}
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#F8FAFC] tracking-tight leading-tight mb-3">
                විශ්වාසදායී තාක්ෂණය සහ{' '}
                <span className="text-[#38BDF8]">උසස් පාරිභෝගික සේවාව</span>
              </h2>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-[#94A3B8] font-normal leading-relaxed mb-6">
                අපගේ මධ්‍යස්ථානය සතු නවීන තාක්ෂණික උපකරණ සහ වසර 6+ ක අඛණ්ඩ විශ්වාසය හරහා ඔබගේ සෑම ඩිජිටල් අවශ්‍යතාවක්ම ඉහළම ප්‍රමිතියෙන් හා කඩිනමින් ඉටු කරනු ලැබේ.
              </p>

              {/* Core Quality & Trust Guarantees */}
              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                  <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#F8FAFC] block">100% පුද්ගලිකත්ව ආරක්ෂාව</span>
                    <span className="text-[11px] text-[#94A3B8] block mt-0.5">
                      පාරිභෝගික ලේඛන සහ ඡායාරූප වල උපරිම රහස්‍යභාවය සුරැකේ.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                  <div className="w-8 h-8 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#4ADE80] shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#F8FAFC] block">උසස්ම ප්‍රමිතියේ නිමාව</span>
                    <span className="text-[11px] text-[#94A3B8] block mt-0.5">
                      Industrial High-DPI මුද්‍රණය සහ කල්පවත්නා ලැමිනේටින්.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                  <div className="w-8 h-8 rounded-lg bg-[#A855F7]/15 border border-[#A855F7]/30 flex items-center justify-center text-[#C084FC] shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#F8FAFC] block">කඩිනම් කාර්යක්ෂම සේවය</span>
                    <span className="text-[11px] text-[#94A3B8] block mt-0.5">
                      Same-Day Express Service සහ දින 365 ම විවෘත මධ්‍යස්ථානය.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                    <HeartHandshake className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#F8FAFC] block">මිත්‍රශීලී සේවාව (Friendly Service)</span>
                    <span className="text-[11px] text-[#94A3B8] block mt-0.5">
                      සෑම පාරිභෝගිකයෙකුටම ගෞරවනීය, කාරුණික සහ විශ්වාසදායී මඟපෙන්වීම.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Consolidated Stats Grid */}
            <div className="pt-4 border-t border-[#1E293B] grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5 text-center relative z-10">
              <div className="p-2.5 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                <span className="text-lg sm:text-xl font-bold text-[#60A5FA] font-mono tabular-nums block">6+ Years</span>
                <span className="text-[10px] font-semibold text-[#94A3B8] block mt-0.5">අඛණ්ඩ විශ්වාසය</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                <span className="text-lg sm:text-xl font-bold text-[#4ADE80] font-mono tabular-nums block">365 Days</span>
                <span className="text-[10px] font-semibold text-[#94A3B8] block mt-0.5">වසර පුරා විවෘතයි</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                <span className="text-lg sm:text-xl font-bold text-[#22D3EE] font-mono tabular-nums block">100%</span>
                <span className="text-[10px] font-semibold text-[#94A3B8] block mt-0.5">තත්ත්ව සහතිකය</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0F1521] border border-[#1E293B]">
                <span className="text-lg sm:text-xl font-bold text-[#C084FC] font-mono block">Online</span>
                <span className="text-[10px] font-semibold text-[#94A3B8] block mt-0.5">දිවයින පුරා සේවය</span>
              </div>
            </div>

          </motion.div>

          {/* ======================================================== */}
          {/* RIGHT COLUMN: 4 Technical Quality Pillars (2x2 Grid)     */}
          {/* ======================================================== */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {qualityPillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="p-5 sm:p-6 rounded-2xl bg-[#141B2A] hover:bg-[#1A2234] border border-[#1F2A3F] hover:border-[#3B82F6]/40 transition-all duration-200 flex flex-col justify-between group"
                >
                  <div>
                    {/* Icon & Badge Row */}
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl border flex items-center justify-center group-hover:scale-105 transition-transform ${pillar.iconColor}`}>
                        <Icon className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-[#0F1521] border border-[#1E293B] text-[#38BDF8] font-bold tracking-wider">
                        {pillar.badge}
                      </span>
                    </div>

                    {/* Titles */}
                    <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors leading-snug">
                      {pillar.title}
                    </h3>
                    <span className="text-xs font-semibold text-[#38BDF8] block mt-1 mb-2.5">
                      {pillar.sub}
                    </span>

                    {/* Description */}
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
}
