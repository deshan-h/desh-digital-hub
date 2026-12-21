import { useState, useEffect } from 'react';
import { Clock, MapPin, Phone, Navigation, ExternalLink, CheckCircle2, Globe } from 'lucide-react';
import WhatsAppIcon from '../common/WhatsAppIcon';

function getPhysicalShopOpenStatus() {
  try {
    const now = new Date();
    const slTimeString = now.toLocaleString('en-US', { timeZone: 'Asia/Colombo' });
    const slDate = new Date(slTimeString);
    const day = slDate.getDay(); // 0 = Sunday, 1..6 = Mon..Sat
    const currentMinuteOfDay = slDate.getHours() * 60 + slDate.getMinutes();

    // Schedule:
    // Mon (1) - Fri (5): 7:00 AM (420) - 5:00 PM (1020) AND 7:00 PM (1140) - 10:00 PM (1320)
    // Sat (6): 7:00 AM (420) - 6:00 PM (1080)
    // Sun (0): 7:00 AM (420) - 10:00 PM (1320)
    if (day >= 1 && day <= 5) {
      return (
        (currentMinuteOfDay >= 420 && currentMinuteOfDay < 1020) ||
        (currentMinuteOfDay >= 1140 && currentMinuteOfDay < 1320)
      );
    }
    if (day === 6) {
      return currentMinuteOfDay >= 420 && currentMinuteOfDay < 1080;
    }
    return currentMinuteOfDay >= 420 && currentMinuteOfDay < 1320;
  } catch {
    return true;
  }
}

export default function WorkingHoursAndLocation() {
  const [isOpenNow, setIsOpenNow] = useState(() => getPhysicalShopOpenStatus());

  // Compute live open/closed status based on Sri Lanka Time (Asia/Colombo GMT+5:30)
  useEffect(() => {
    const interval = setInterval(() => {
      setIsOpenNow(getPhysicalShopOpenStatus());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="location" className="py-20 relative overflow-hidden bg-[#0F1521] border-t border-[#1E293B]">

      <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#22C55E]/10 border border-[#22C55E]/25 text-[#4ADE80] text-xs font-semibold uppercase tracking-wider mb-4">
            <Clock className="w-3.5 h-3.5" />
            <span>Store Hours & Location • අපගේ වේලාවන් සහ ස්ථානය</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#F8FAFC] tracking-tight leading-tight">
            Visit Us or Get in Touch
          </h2>

          <p className="text-sm sm:text-base text-[#94A3B8] mt-3 font-medium">
            සතියේ සෑම දිනකම අප ආයතනය ඔබගේ සියලු ඩිජිටල් හා පරිගණක සේවා සඳහා විවෘතව පවතී.
          </p>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          
          {/* Left Column: Working Hours Card (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 bg-[#141B2A] border border-[#1F2A3F] flex flex-col justify-between space-y-6">
            
            <div className="space-y-6">
              {/* Live Status Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E293B]">
                <div className="flex items-center gap-2.5">
                  <div className={`w-3.5 h-3.5 rounded-full ${isOpenNow ? 'bg-[#22C55E] animate-pulse' : 'bg-rose-500'}`} />
                  <span className="text-sm font-bold text-[#F8FAFC] tracking-wide">
                    {isOpenNow ? 'Physical Shop Open' : 'Physical Shop Closed'}
                  </span>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/30 inline-flex items-center gap-1.5">
                  <Globe className="w-3 h-3" />
                  <span>24/7 Online Active</span>
                </span>
              </div>

              {/* 24 Hours Online Service Callout */}
              <div className="p-3.5 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/25 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#4ADE80] shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4ADE80]">
                    24 Hours Online Services Available
                  </p>
                  <p className="text-[11px] text-[#CBD5E1] mt-0.5 leading-relaxed">
                    භෞතික වෙළඳසැල (Physical Shop) වසා තිබුණද, Online සේවාවන් WhatsApp හරහා පැය 24 පුරාම ලබාගත හැක.
                  </p>
                </div>
              </div>

              {/* Schedule List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                    Weekly Operating Schedule
                  </h4>
                  <span className="text-[10px] font-mono text-[#64748B]">Physical Shop</span>
                </div>

                <div className="p-3 rounded-xl bg-[#0F1521] border border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6] shrink-0"></span>
                    <span className="font-semibold text-[#F8FAFC]">Monday – Friday</span>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-[#60A5FA] text-xs sm:text-right pl-4 sm:pl-0">
                    <span>7:00 AM – 5:00 PM</span>
                    <span className="text-[#64748B] mx-1.5">&amp;</span>
                    <span>7:00 PM – 10:00 PM</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0F1521] border border-[#1E293B] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    <span className="font-semibold text-[#F8FAFC]">Saturday</span>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-amber-300">7:00 AM – 6:00 PM</span>
                </div>

                <div className="p-3 rounded-xl bg-[#0F1521] border border-[#1E293B] flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#A855F7]"></span>
                    <span className="font-semibold text-[#F8FAFC]">Sunday</span>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-[#C084FC]">7:00 AM – 10:00 PM</span>
                </div>

                <div className="p-3 rounded-xl bg-[#0B0F17]/60 border border-[#1E293B] flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-medium text-[#94A3B8]">Poya Days &amp; Special Holidays</span>
                  <span className="font-mono tabular-nums font-semibold text-[#F8FAFC]">7:00 AM – 10:00 PM</span>
                </div>
              </div>

              {/* Quick Contact Numbers */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  Direct Inquiries & Support
                </h4>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href="tel:0719989000"
                    className="p-3 rounded-xl bg-[#0F1521] border border-[#1E293B] hover:border-[#3B82F6]/50 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors flex items-center gap-2.5 group cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-[#3B82F6] group-hover:scale-110 transition-transform" />
                    <div>
                      <span className="text-[10px] text-[#64748B] block uppercase">Phone Call</span>
                      <span className="text-xs font-bold font-mono tabular-nums text-[#F8FAFC]">071 998 9000</span>
                    </div>
                  </a>

                  <a
                    href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-[#0F1521] border border-[#1E293B] hover:border-[#22C55E]/50 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors flex items-center gap-2.5 group cursor-pointer"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform text-[#22C55E]" />
                    <div>
                      <span className="text-[10px] text-[#64748B] block uppercase">WhatsApp</span>
                      <span className="text-xs font-bold font-mono text-[#F8FAFC]">Chat Online</span>
                    </div>
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1E293B] text-xs text-[#94A3B8] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
              <span>Dedicated customer service counter with instant order processing.</span>
            </div>

          </div>

          {/* Right Column: Address & Google Maps (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl p-6 sm:p-8 bg-[#141B2A] border border-[#1F2A3F] flex flex-col justify-between space-y-6">
            
            <div className="space-y-5">
              {/* Address Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E293B]">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/25 text-[#3B82F6] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#F8FAFC]">Our Physical Location</h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5 leading-relaxed font-medium">
                      204/1, Pitapahamuna, Hiriyala, Lenawa, Melsiripura, 60540, LK
                    </p>
                  </div>
                </div>

                <a
                  href="https://maps.app.goo.gl/9vC3Xq2K7sKjX9n28"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors self-start sm:self-center cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Get Directions</span>
                </a>
              </div>

              {/* Styled Interactive Google Map Embed */}
              <div className="relative rounded-xl overflow-hidden border border-[#1E293B] aspect-video w-full bg-[#0B0F17] group">
                <iframe
                  title="DESH Digital Hub Location Map"
                  src="https://maps.google.com/maps?q=DESH+Digital+Hub,+Melsiripura&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full opacity-90 group-hover:opacity-100 transition-opacity"
                />

                {/* Floating Map Overlay Badge */}
                <div className="absolute top-3 left-3 bg-[#141B2A]/95 border border-[#2A354D] px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs">
                  <MapPin className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span className="font-semibold text-[#F8FAFC]">DESH Digital Hub • Melsiripura</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-2">
              <span>Easy roadside parking available for customers.</span>
              <a
                href="https://maps.app.goo.gl/9vC3Xq2K7sKjX9n28"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#60A5FA] hover:text-[#93C5FD] font-semibold flex items-center gap-1"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
