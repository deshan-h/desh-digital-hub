import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Lock, ChevronRight, Phone, Sparkles } from 'lucide-react';
import BannerCarousel from '../home/BannerCarousel';
import WhatsAppIcon from './WhatsAppIcon';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPromotionsModalOpen, setIsPromotionsModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isPromotionsModalOpen) {
        setIsPromotionsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPromotionsModalOpen]);

  const location = useLocation();
  const navigate = useNavigate();

  const handleNavLinkClick = (e, item) => {
    if (item.to) {
      e.preventDefault();
      navigate(item.to);
      setIsMobileMenuOpen(false);
      return;
    }
    if (item.label === 'ප්‍රවර්ධන' || item.href === '#promotions') {
      e.preventDefault();
      setIsPromotionsModalOpen(true);
      setIsMobileMenuOpen(false);
    } else if (item.href?.startsWith('#') && location.pathname !== '/') {
      e.preventDefault();
      navigate(`/${item.href}`);
      setIsMobileMenuOpen(false);
    } else {
      setIsMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { label: 'මුල් පිටුව', href: '#home' },
    { label: 'සාම්පල', href: '#our-works' },
    { label: 'ඔන්ලයින් සේවා', href: '#online-services' },
    { label: 'App Store', to: '/store' },
    { label: 'සේවාවන්', href: '#services' },
    { label: 'ප්‍රවර්ධන', href: '#promotions' },
    { label: 'අප ගැන', href: '#about' },
    { label: 'සම්බන්ධ වන්න', href: '#contact' }
  ];

  return (
    <header className={`sticky top-0 z-40 w-full transition-all duration-200 bg-[#0F1B35]/95 backdrop-blur-xl border-b border-[#1E293B] ${
      scrolled
        ? 'shadow-lg shadow-black/40 py-2.5 sm:py-3 px-3 sm:px-8'
        : 'shadow-none py-3 sm:py-4 px-3 sm:px-8'
    }`}>
      <nav
        aria-label="Main Navigation"
        className="max-w-7xl mx-auto"
      >
        <div className="flex justify-between items-center">

            {/* Brand Logo & Name */}
            <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group z-50">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#162544] p-1 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-[#3B82F6]/60 transition-colors">
                <img
                  src="/pwa-192x192.png"
                  alt="DESH Digital Hub Logo"
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-[14px] sm:text-base font-bold tracking-tight text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors leading-tight pb-0.5">
                  DESH Digital Hub
                </span>
                <span className="text-[8.5px] sm:text-[10px] text-[#94A3B8] font-medium tracking-wider uppercase leading-tight">
                  Your One Step Digital Solution
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((item) => {
                const isActiveRoute = item.to && location.pathname === item.to;
                return (
                  <a
                    key={item.label}
                    href={item.to || item.href}
                    onClick={(e) => handleNavLinkClick(e, item)}
                    className={`group relative px-3 py-1.5 text-xs font-semibold transition-colors duration-150 rounded-lg cursor-pointer ${
                      isActiveRoute
                        ? 'text-[#60A5FA] bg-[#3B82F6]/15'
                        : 'text-[#CBD5E1] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className="relative z-10 tracking-wide">{item.label}</span>
                    {isActiveRoute && (
                      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1/2 h-0.5 bg-[#3B82F6] rounded-full" />
                    )}
                  </a>
                );
              })}
            </div>

            {/* Desktop Action Buttons */}
            <div className="hidden sm:flex items-center gap-2">

              {/* WhatsApp Button */}
              <a
                href="https://wa.me/94719989000?text=Hello%20DESH%20Digital%20Hub,%20I%20would%20like%20to%20order%20or%20inquire."
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#4ADE80] border border-[#22C55E]/30 text-xs font-semibold font-mono tabular-nums transition-colors cursor-pointer"
                title="WhatsApp: +94 (71) 998 9000"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                <span>+94 71 998 9000</span>
              </a>

              {/* Admin Portal Shortcut Link */}
              <Link
                to="/admin"
                className="p-2 rounded-full bg-[#141B2A] hover:bg-[#1A2234] text-[#94A3B8] hover:text-[#60A5FA] border border-[#1F2A3F] transition-colors cursor-pointer"
                title="Management Portal"
              >
                <Lock className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mobile Hamburger Toggle Button */}
            <div className="flex lg:hidden items-center gap-2 z-50">
              <a
                href="https://wa.me/94719989000?text=Hello%20DESH%20Digital%20Hub,%20I%20would%20like%20to%20order%20or%20inquire."
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#4ADE80] border border-[#22C55E]/30 flex items-center justify-center transition-colors"
                title="WhatsApp (+94 71 998 9000)"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
              </a>

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-1.5 rounded-lg bg-[#141B2A] border border-[#1F2A3F] text-[#CBD5E1] hover:text-white focus:outline-none transition-colors cursor-pointer"
                title="Toggle Menu"
              >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

          </div>

        {/* Mobile Dropdown Drawer */}
        <div
          className={`lg:hidden transition-all duration-300 ease-in-out overflow-hidden bg-[#0F1B35] rounded-2xl ${
            isMobileMenuOpen
              ? 'max-h-[460px] py-4 border border-[#1E293B] mt-3'
              : 'max-h-0 py-0 border-none pointer-events-none'
          }`}
        >
          <div className="flex flex-col px-5 space-y-2.5">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.to || item.href}
                onClick={(e) => handleNavLinkClick(e, item)}
                className={`flex items-center justify-between text-xs font-semibold border-b border-[#1E293B] pb-2.5 transition-colors cursor-pointer ${
                  item.to && location.pathname === item.to
                    ? 'text-[#60A5FA]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 text-[#64748B]" />
              </a>
            ))}

            <div className="pt-2 flex flex-col gap-2">
              <a
                href="tel:0719989000"
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#141B2A] border border-[#1F2A3F] text-[#F8FAFC] text-xs font-semibold font-mono"
              >
                <Phone className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Call: 071 998 9000</span>
              </a>

              <Link
                to="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 py-2 rounded-xl bg-[#141B2A] border border-[#1F2A3F] text-[#94A3B8] hover:text-white text-xs font-medium"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin Portal Login</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Promotional Banners & Carousel Lightbox Modal */}
      {isPromotionsModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setIsPromotionsModalOpen(false)}
        >
          <div
            className="bg-[#141B2A] border border-[#2A354D] rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[#1F2A3F] bg-[#0F1521] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight flex items-center gap-2">
                    <span>විශේෂ ප්‍රවර්ධන හා දීමනා</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 uppercase font-semibold">
                      Promotions
                    </span>
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    Latest marketing flyers, special offers and digital wallpapers
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPromotionsModalOpen(false)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1A2234] transition-colors cursor-pointer"
                title="Close Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body with Carousel */}
            <div className="p-4 sm:p-6 overflow-y-auto flex items-center justify-center bg-[#0B0F17] custom-scrollbar">
              <div className="w-full max-w-[440px]">
                <BannerCarousel />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-[#1F2A3F] bg-[#0F1521] flex items-center justify-between text-[11px] text-[#94A3B8] shrink-0">
              <span className="font-mono text-[#38BDF8] text-[10px] sm:text-[11px]">Auto-sliding active • Hover to pause</span>
              <button
                type="button"
                onClick={() => setIsPromotionsModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-semibold transition-colors cursor-pointer text-xs"
              >
                Close (වසන්න)
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
