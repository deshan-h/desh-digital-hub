import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { settingsService } from '../../services/supabaseService';
import AskServiceModal from '../common/AskServiceModal';
import { 
  Sparkles, 
  CheckCircle2, 
  X, 
  ArrowRight
} from 'lucide-react';

// ========================================================
// THE 12 CORE SERVICES (SPLIT & ENRICHED WITH 3D ISOMETRIC ART)
// ========================================================
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_SERVICES = [
  {
    id: 'pc-repair',
    title: 'PC & Laptop Repair',
    sinhala: 'පරිගණක අලුත්වැඩියා',
    image: '/images/services/computer_repair.webp',
    description: 'දෝෂ හඳුනාගැනීම, Windows OS Formatting, High-Speed SSD & RAM upgrades, motherboard servicing සහ ගැඹුරු පිරිසිදු කිරීම්.',
    items: [
      { name: 'Hardware Diagnostics & Fault Checking' },
      { name: 'Windows OS Formatting & Essential Setup' },
      { name: 'High-Speed SSD & RAM Installation' },
      { name: 'Thermal Paste Servicing & Fan Cleaning' },
      { name: 'Motherboard & Power Circuit Troubleshooting' }
    ]
  },
  {
    id: 'print-photocopy',
    title: 'Printout & Photocopy',
    sinhala: 'ප්‍රින්ට් අවුට් , ෆොටොකොපි (වර්ණ / කලුසුදු)',
    image: '/images/services/print_photocopy.webp',
    description: 'අධිවේගී ලේසර් කළු-සුදු සහ වර්ණ මුද්‍රණ, ෆොටෝකොපි සහ උසස් පැහැදිලි ලේඛන පිටපත් කිරීම.',
    items: [
      { name: 'Laser Printout [B/W & Full Color]' },
      { name: 'Fast Photocopy [A4, Legal, A3]' },
      { name: 'Bulk Printing & Exam Document Duplication' },
      { name: 'High-DPI Photo & Certificate Printing' },
      { name: 'Double-Sided (Duplex) Duplication' }
    ]
  },
  {
    id: 'laminating',
    title: 'Document Laminating',
    sinhala: 'ලැමිනේටින් සේවා',
    image: '/images/services/laminating.webp',
    description: 'ජාතික හැඳුනුම්පත් (NIC), A4, Legal, A3 ප්‍රමාණයේ වැදගත් සහතික සහ ලේඛන කල්පවත්නා ලෙස Thermal Laminating කිරීම.',
    items: [
      { name: 'NIC & Driving License Thermal Lamination' },
      { name: 'A4 & Legal Document Heavy Protection' },
      { name: 'A3 Certificate & Chart Lamination' },
      { name: 'High Gloss Crystal-Clear Pouch Sealing' },
      { name: 'Moisture, Dust & UV Fade Proof Coating' }
    ]
  },
  {
    id: 'book-binding',
    title: 'Book Binding',
    sinhala: 'පොත් බයින්ඩින් සේවා',
    image: '/images/services/book_binding.webp',
    description: 'පාසල් හා විශ්වවිද්‍යාල නිබන්ධන, ව්‍යාපෘති වාර්තා සහ පොත් සඳහා Plastic Spiral, Comb, Tape සහ Hardcover බයින්ඩින්.',
    items: [
      { name: 'Plastic Spiral & Wire-O Metal Binding' },
      { name: 'Executive Comb & Tape Binding' },
      { name: 'Project Reports & Thesis Hardcover Binding' },
      { name: 'Transparent Frosted/Gloss Cover Sheets' },
      { name: 'Gold & Silver Foil Title Embossing' }
    ]
  },
  {
    id: 'document-scanning',
    title: 'Document Scanning',
    sinhala: 'ලේඛන ස්කෑන් කිරීම',
    image: '/images/services/document_scanning.webp',
    description: 'ඔබගේ සහතික, අත්සන්, ඡායාරූප සහ වැදගත් ලේඛන 600+ DPI උසස් පැහැදිලි බවකින් යුතුව PDF හෝ JPG ලෙස ඩිජිටල්කරණය කිරීම.',
    items: [
      { name: 'High-Resolution Optical Scanning (600+ DPI)' },
      { name: 'Multi-Page Merged PDF Document Creation' },
      { name: 'Biometric Photos & Signature Digitalization' },
      { name: 'OCR Searchable PDF File Generation' },
      { name: 'Immediate Cloud & USB Storage Loading' }
    ]
  },
  {
    id: 'email-services',
    title: 'Email & Internet Services',
    sinhala: 'ඊ-මේල් සේවා',
    image: '/images/services/email_services.webp',
    description: 'විශ්වාසදායී ලෙස ඊ-මේල් පණිවිඩ යැවීම, ලේඛන ඇමුණුම් පරීක්ෂාව සහ ආරක්ෂිත ඩිජිටල් සන්නිවේදන විසඳුම්.',
    items: [
      { name: 'Official Email Composition & Fast Dispatch' },
      { name: 'Secure Document Dispatch & Cloud Links' },
      { name: 'Incoming Mail Checking & Quick Printouts' },
      { name: 'Job Application & Resume Direct HR Sending' },
      { name: 'Digital File Verification & Compressing' }
    ]
  },
  {
    id: 'online-applications',
    title: 'Online Applications',
    sinhala: 'මාර්ගගත අයදුම් පත්‍ර',
    image: '/images/services/online_applications.webp',
    description: 'විශ්වවිද්‍යාල, විභාග, රියදුරු බලපත්‍ර, ආදායම් බලපත්‍ර සහ රජයේ සියලුම මාර්ගගත අයදුම්පත් නිවැරදිව පිරවීම.',
    items: [
      { name: 'University & Examination Registrations' },
      { name: 'Vehicle Revenue License Online Renewal' },
      { name: 'Passport & Driving License Appointment Forms' },
      { name: 'Government Vacancy & Gazette Submissions' },
      { name: 'State Portal & Digital Identity Setup' }
    ]
  },
  {
    id: 'media-downloads',
    title: 'Entertainment & Downloads',
    sinhala: 'චිත්‍රපට, ගීත, වීඩියෝ, මෘදුකාංග ඩවුන්ලෝඩ්',
    image: '/images/services/media_downloads.webp',
    description: 'චිත්‍රපට, ගීත ඇල්බම්, වීඩියෝ, අත්‍යවශ්‍ය පරිගණක මෘදුකාංග සහ ක්‍රීඩා අධිවේගී ඩවුන්ලෝඩ්.',
    items: [
      { name: 'Sinhala, English & Tamil MP3 Song Collections' },
      { name: 'Full HD Movies & High Quality Series' },
      { name: 'Essential Windows Utility Software Packages' },
      { name: 'Offline PC Games & High-Speed Media Loading' },
      { name: 'Educational Documentaries & Revision Media' }
    ]
  },
  {
    id: 'graphic-design',
    title: 'Graphic Design',
    sinhala: 'Graphic Design & නිර්මාණ',
    image: '/images/services/graphic_design.webp',
    description: 'වෘත්තීය මට්ටමේ CV නිර්මාණය, ව්‍යාපාරික කාඩ්පත්, පෝස්ටර්, බැනර් සහ සමාජ මාධ්‍ය ප්‍රවර්ධන දැන්වීම්.',
    items: [
      { name: 'Professional CV & Modern ATS Resumes' },
      { name: 'Business Cards & Office Identity Tags' },
      { name: 'Flyers, Posters & Leaflet Graphic Design' },
      { name: 'Social Media Facebook & Instagram Graphics' },
      { name: 'Product Labels, Covers & Custom Stickers' }
    ]
  },
  {
    id: 'bill-payments',
    title: 'Utility Bill Payments',
    sinhala: 'බිල්පත් ගෙවීම්',
    image: '/images/services/bill_payments.webp',
    description: 'විදුලි, ජල, ස්ථාවර දුරකථන සහ රක්ෂණ බිල්පත් කඩිනමින් සහ විශ්වාසදායී රිසිට්පත් සහිතව ක්ෂණිකව ගෙවීම.',
    items: [
      { name: 'CEB & LECO Electricity Bill Settlement' },
      { name: 'National Water Supply & Drainage Board Bills' },
      { name: 'SLT Megaline & Fibre Broadband Postpaid Bills' },
      { name: 'Dialog, Mobitel, Airtel, Hutch Postpaid Bills' },
      { name: 'Instant Electronic Verified Payment Receipts' }
    ]
  },
  {
    id: 'reloads-packages',
    title: 'Mobile Reloads & Packages',
    sinhala: 'පැකේජ සක්‍රිය කිරීම් සහ Reload',
    image: '/images/services/mobile_reloads.webp',
    description: 'සියලුම දුරකථන ජාල සඳහා Reloads, 4G/5G Data Plans, Unlimited Voice Plans සහ DTV නාලිකා සක්‍රිය කිරීම්.',
    items: [
      { name: 'Instant Mobile Reloads for All Networks' },
      { name: 'Monthly & Weekly High-Speed Data Packs' },
      { name: 'Unlimited YouTube & Social Media Bundles' },
      { name: 'Dialog Television & DTV Channel Top-ups' },
      { name: 'International Calling Cards & Roaming Reloads' }
    ]
  },
  {
    id: 'web-development',
    title: 'Web Application Development',
    sinhala: 'වෙබ් අඩවි සහ මෘදුකාංග නිර්මාණය',
    image: '/images/services/web_development.webp',
    description: 'නවීන තාක්ෂණයෙන් යුත් Responsive වෙබ් අඩවි, Cloud Management Systems සහ E-Commerce විසඳුම් සැලසුම් කිරීම.',
    items: [
      { name: 'Custom Business & Portfolio Websites' },
      { name: 'Modern React & Node.js Cloud Web Apps' },
      { name: 'E-Commerce Online Stores' },
      { name: 'Cloud Inventory & Database Management Portals' }
    ]
  }
];

export default function Services() {
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [loading, setLoading] = useState(true);
  const [selectedServiceModal, setSelectedServiceModal] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [cycleIndex, setCycleIndex] = useState(0);

  // State for "Ask More Details / Prices" modal
  const [askModalTarget, setAskModalTarget] = useState(null);

  const handleOpenServiceModal = (service) => {
    setSelectedServiceModal(service);
  };

  const handleCloseServiceModal = () => {
    setSelectedServiceModal(null);
  };

  // Load dynamic services and hidden/visible state from Supabase
  useEffect(() => {
    async function loadPublicServices() {
      try {
        const publicServicesSetting = await settingsService.getSetting('public_services').catch(() => null);
        const hiddenIds = await settingsService.getPublicCategoryVisibility().catch(() => []);

        let serviceList = DEFAULT_SERVICES;
        if (publicServicesSetting && Array.isArray(publicServicesSetting.items) && publicServicesSetting.items.length > 0) {
          serviceList = publicServicesSetting.items;
        }

        // Automatically map any legacy .jpg paths to modern WebP
        serviceList = serviceList.map(s => ({
          ...s,
          image: (s.image || '').replace(/\.jpg$/i, '.webp')
        }));

        const visible = serviceList.filter(s => {
          if (s.active === false) return false;
          if (Array.isArray(hiddenIds) && hiddenIds.length > 0) {
            if (hiddenIds.includes(s.id) || hiddenIds.includes(s.title) || hiddenIds.includes(s.sinhala)) {
              return false;
            }
          }
          return true;
        });

        visible.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
        setServices(visible);
      } catch (err) {
        console.error('Error loading public services:', err);
        setServices(DEFAULT_SERVICES);
      } finally {
        setLoading(false);
      }
    }
    loadPublicServices();
  }, []);

  const serviceCount = services?.length || 0;

  // Idle cycle: Automatically alternate hover description overlay among tiles every 3 seconds
  useEffect(() => {
    if (hoveredId !== null || serviceCount === 0) return;

    const interval = setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % serviceCount);
    }, 3000);

    return () => clearInterval(interval);
  }, [hoveredId, serviceCount]);

  return (
    <section id="services" className="py-16 md:py-24 relative overflow-hidden bg-[#0F1521] border-t border-[#1E293B]">

      <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/25 text-[#60A5FA] text-xs font-bold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Comprehensive Solutions • අපගේ සේවාවන්</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#F8FAFC] tracking-tight leading-tight">
            Our Services
          </h2>

          <p className="text-sm sm:text-base text-[#94A3B8] mt-3 font-medium">
            ඔබේ සියලුම ලේඛන මුද්‍රණ, පරිගණක නඩත්තු සහ ඔන්ලයින් සේවා අවශ්‍යතා සඳහා උසස්ම ප්‍රමිතියෙන් යුතු විශ්වාසනීය සේවාව.
          </p>
        </div>

        {/* ======================================================== */}
        {/* 1:1 SQUARE TILES (FULL IMAGE BOX + DARK GRADIENT FADE)    */}
        {/* Hover description overlay + idle rotating auto-cycle     */}
        {/* ======================================================== */}
        {loading ? (
          <div className="py-20 text-center text-[#38BDF8] font-semibold text-sm">
            සේවා තොරතුරු පූරණය වෙමින් පවතී...
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
            {services.map((service, idx) => {
              // Active overlay is either explicitly hovered by the user or chosen by the idle rotation
              const isOverlayActive = hoveredId !== null 
                ? hoveredId === service.id 
                : cycleIndex === idx;

              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.45, delay: idx * 0.04 }}
                  onMouseEnter={() => setHoveredId(service.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => handleOpenServiceModal(service)}
                  className="group relative aspect-square rounded-2xl overflow-hidden border border-[#1F2A3F] hover:border-[#3B82F6]/60 shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer select-none bg-[#141B2A] isolate"
                >
                  {/* Shimmer Skeleton Placeholder while loading */}
                  <div className="absolute inset-0 bg-[#1A2234] animate-pulse pointer-events-none -z-10" />

                  {/* Full Box Edge-to-Edge Image */}
                  <img 
                    src={(service.image || '').replace(/\.jpg$/i, '.webp')} 
                    alt={service.title} 
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108 block"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.target.src && !e.target.src.endsWith('.webp')) {
                        e.target.src = e.target.src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
                      }
                    }}
                  />

                  {/* Bottom Dark Gradient Fade for Text */}
                  <div className={`absolute inset-x-0 bottom-0 pt-16 pb-3.5 sm:pb-4 px-3 sm:px-4 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/85 to-transparent text-center z-10 pointer-events-none transition-opacity duration-300 ${isOverlayActive ? 'opacity-0' : 'opacity-100'}`}>
                    <h3 className="text-xs sm:text-sm md:text-base font-bold text-[#F8FAFC] tracking-tight leading-snug">
                      {service.title}
                    </h3>
                    <p className="text-[10px] sm:text-xs font-medium text-[#38BDF8] mt-0.5 truncate">
                      {service.sinhala}
                    </p>
                  </div>

                  {/* Hover / Auto-Cycling Description Overlay Covering the FULL Tile Seamlessly */}
                  <div 
                    className={`absolute inset-0 w-full h-full rounded-2xl bg-[#141B2A]/95 backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between z-20 text-left transition-opacity duration-300 border border-[#3B82F6]/40 ${
                      isOverlayActive 
                        ? 'opacity-100 pointer-events-auto' 
                        : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <div>
                      <span className="text-[10px] sm:text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider block mb-1 truncate">
                        {service.sinhala}
                      </span>
                      <h4 className="text-xs sm:text-sm md:text-base font-bold text-[#F8FAFC] leading-snug tracking-tight">
                        {service.title}
                      </h4>
                      <p className="text-[11px] sm:text-xs text-[#94A3B8] mt-2 line-clamp-3 sm:line-clamp-4 leading-relaxed font-medium">
                        {service.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#1E293B] flex items-center justify-between text-[#60A5FA] text-[11px] sm:text-xs font-semibold">
                      <span>විස්තර බලන්න</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#3B82F6] group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>

                  {/* Subtle Top Accent Line */}
                  <div className={`absolute top-0 left-1/4 right-1/4 h-[2px] bg-[#3B82F6] transition-opacity z-10 ${isOverlayActive ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'}`} />
                </motion.div>
              );
            })}
          </div>
        )}

      </div>

      {/* Service Details Modal (Opened on clicking any Square Tile) */}
      <AnimatePresence>
        {selectedServiceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F17]/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              transition={{ duration: 0.25 }}
              className="bg-[#141B2A] border border-[#1F2A3F] rounded-2xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative max-h-[85vh] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between pb-4 border-b border-[#1E293B]">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-[#0F1521] border border-[#1F2A3F] overflow-hidden shrink-0">
                      <img 
                        src={selectedServiceModal.image} 
                        alt={selectedServiceModal.title} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
                        {selectedServiceModal.title}
                      </h3>
                      <p className="text-xs text-[#38BDF8] font-medium">
                        {selectedServiceModal.sinhala}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedServiceModal(null)}
                    className="p-1.5 rounded-xl text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="py-4 space-y-2.5 overflow-y-auto max-h-[48vh] no-scrollbar">
                  <p className="text-xs text-[#94A3B8] leading-relaxed mb-3">
                    {selectedServiceModal.description}
                  </p>

                  <div className="text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider mb-2">
                    ලබාගත හැකි ප්‍රධාන සේවාවන්:
                  </div>

                  {selectedServiceModal.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0F1521] border border-[#1E293B] text-xs text-[#F8FAFC]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                      <span className="font-medium">{item.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Bottom Actions */}
              <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleCloseServiceModal}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] transition-colors cursor-pointer"
                >
                  Close (වසන්න)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = selectedServiceModal;
                    setSelectedServiceModal(null);
                    setAskModalTarget(target);
                  }}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-white shrink-0" />
                  <span>Ask More Details / Prices</span>
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* ASK MORE DETAILS / PRICES MODAL (SYSTEM INQUIRY & CALL)  */}
      {/* ======================================================== */}
      <AskServiceModal
        isOpen={Boolean(askModalTarget)}
        onClose={() => setAskModalTarget(null)}
        serviceTitle={askModalTarget?.title}
        serviceCategory={askModalTarget?.sinhala}
        source="Public Services"
      />

    </section>
  );
}
