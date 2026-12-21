import { Link } from 'react-router-dom';
import WhatsAppIcon from './WhatsAppIcon';
import { APP_VERSION } from '../../config/version';
import { 
  Phone, 
  MapPin, 
  Clock, 
  Lock, 
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export default function Footer() {
  return (
    <footer id="contact" className="bg-[#0F1B35] border-t border-[#1E293B] text-[#94A3B8] pt-12 pb-8 relative overflow-hidden">
      <div className="container mx-auto px-4 md:px-6 max-w-7xl relative z-10">

        {/* Main 3-Column Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12 pb-10 border-b border-white/10">

          {/* Column 1: Brand & Operational Hours */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#162544] p-1.5 border border-white/10 flex items-center justify-center">
                <img src="/pwa-192x192.png" alt="DESH Logo" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-lg font-bold text-[#F8FAFC] tracking-tight leading-normal">
                  DESH Digital Hub
                </span>
                <span className="text-[10px] text-[#60A5FA] font-semibold uppercase tracking-wider leading-normal">
                  Your One Step Digital Solution
                </span>
              </div>
            </Link>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Your premier destination for professional computer repairs, high-speed laser printing, laminating, book binding, and all digital online services under one roof.
            </p>

            {/* Operating Hours Badge */}
            <div className="p-3.5 rounded-xl bg-[#141B2A] border border-[#1F2A3F] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  <span className="text-xs font-semibold text-[#F8FAFC]">Store Operating Hours</span>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30">
                  24/7 Online
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8] flex items-start gap-1.5 pl-4 font-mono tabular-nums leading-relaxed">
                <Clock className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>Mon–Fri 7am–5pm &amp; 7pm–10pm | Sat 7am–6pm | Sun &amp; Holidays 7am–10pm</span>
              </p>
            </div>
          </div>

          {/* Column 2: Contact Information & Location Address */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#3B82F6]" />
              <span>Contact &amp; Location</span>
            </h4>

            <div className="space-y-2.5 text-xs">
              <a
                href="https://maps.app.goo.gl/9vC3Xq2K7sKjX9n28"
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 p-3 rounded-xl bg-[#141B2A] border border-[#1F2A3F] hover:border-[#3B82F6]/40 transition-colors group cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="text-[10px] text-[#64748B] block uppercase font-semibold tracking-wider">Our Address</span>
                  <p className="text-[#CBD5E1] leading-relaxed group-hover:text-white transition-colors mt-0.5">
                    204/1, Pitapahamuna, Hiriyala,<br />
                    Lenawa, Melsiripura, 60540, LK
                  </p>
                  <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#60A5FA] mt-2">
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </div>
              </a>

              <a
                href="tel:0719989000"
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#141B2A] border border-[#1F2A3F] hover:border-[#3B82F6]/40 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#38BDF8]" />
                <div>
                  <span className="text-[10px] text-[#64748B] block">Hotline Phone</span>
                  <span className="font-bold font-mono text-sm text-[#60A5FA] tabular-nums">071 998 9000</span>
                </div>
              </a>

              <a
                href="https://wa.me/94719989000?text=Hi%20DESH%20Digital%20Hub"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/25 hover:border-[#22C55E]/50 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <div>
                  <span className="text-[10px] text-[#4ADE80] font-semibold block">WhatsApp Direct Order</span>
                  <span className="font-bold font-mono text-xs text-white tabular-nums">071 998 9000</span>
                </div>
              </a>
            </div>
          </div>

          {/* Column 3: Quick Portals & Social Media */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#A855F7]" />
              <span>Social Media &amp; Portals</span>
            </h4>

            <div className="flex items-center gap-2.5">
              <a
                href="https://desh.s.gy/desh-fb-page"
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#141B2A] hover:bg-[#1877F2] text-[#60A5FA] hover:text-white border border-[#1F2A3F] flex items-center justify-center transition-colors"
                title="Facebook"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>

              <a
                href="https://desh.s.gy/desh-youtube"
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#141B2A] hover:bg-[#FF0000] text-rose-400 hover:text-white border border-[#1F2A3F] flex items-center justify-center transition-colors"
                title="YouTube"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>

              <a
                href="https://wa.me/94719989000"
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#141B2A] hover:bg-[#22C55E] text-[#4ADE80] hover:text-slate-950 border border-[#1F2A3F] flex items-center justify-center transition-colors"
                title="WhatsApp Channel"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
              </a>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                to="/admin"
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#141B2A] border border-[#1F2A3F] hover:border-[#3B82F6]/40 text-xs text-[#94A3B8] hover:text-white transition-colors group"
              >
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>Admin Management Portal</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#64748B] group-hover:text-white" />
              </Link>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Developed By Strip */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B] font-medium">
          <div className="flex flex-wrap items-center gap-2.5">
            <p>&copy; {new Date().getFullYear()} DESH Digital Hub. All Rights Reserved.</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#141B2A] text-[#60A5FA] border border-[#1F2A3F]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              v{APP_VERSION}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#94A3B8]">Developed by</span>
            <span className="font-bold text-[#60A5FA]">DESH</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
