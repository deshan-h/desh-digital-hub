import { useEffect, lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Hero from '../components/home/Hero';
import { visitTracker } from '../services/visitTracker';

const OnlinePortfolioGallery = lazy(() => import('../components/home/OnlinePortfolioGallery'));
const OnlineServices = lazy(() => import('../components/home/OnlineServices'));
const SoftwareProjectsShowcase = lazy(() => import('../components/home/SoftwareProjectsShowcase'));
const Services = lazy(() => import('../components/home/Services'));
const SocialChannels = lazy(() => import('../components/home/SocialChannels'));
const WorkingHoursAndLocation = lazy(() => import('../components/home/WorkingHoursAndLocation'));
const About = lazy(() => import('../components/home/About'));
const QuickInquiry = lazy(() => import('../components/home/QuickInquiry'));

export default function Home() {
  const { hash } = useLocation();

  useEffect(() => {
    visitTracker.recordVisit();
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const timer = setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 150);
    return () => clearTimeout(timer);
  }, [hash]);

  return (
    <MainLayout>
      <div className="bg-[#0B0F17] text-[#F8FAFC]">

        {/* Top Hero Section */}
        <section id="home" className="relative flex flex-col items-center pt-4 sm:pt-8 md:pt-12 pb-6 sm:pb-8 overflow-hidden">
          {/* Subtle Architectural Grid + Animated Circuit Pattern */}
          <div
            className="absolute inset-0 pointer-events-none select-none"
            style={{
              maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 25%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 25%, transparent 100%)'
            }}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `
                  linear-gradient(to right, rgba(59,130,246,0.08) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(59,130,246,0.08) 1px, transparent 1px)
                `,
                backgroundSize: '44px 44px'
              }}
            />

            <svg
              aria-hidden="true"
              viewBox="0 0 1440 680"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full opacity-55"
            >
              <g fill="none" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                {/* Base Subtle PCB Traces */}
                <path d="M-40 120 H180 L220 160 H420 L460 120 H690" stroke="rgba(59,130,246,0.14)" />
                <path d="M-20 280 H130 L170 240 H310 L355 285 H520" stroke="rgba(34,211,238,0.12)" />
                <path d="M60 520 H260 L300 480 H540 L590 530 H820" stroke="rgba(59,130,246,0.13)" />
                <path d="M1480 140 H1240 L1195 185 H980 L940 140 H760" stroke="rgba(34,211,238,0.13)" />
                <path d="M1460 360 H1270 L1220 410 H1020 L975 365 H790" stroke="rgba(59,130,246,0.14)" />
                <path d="M1420 560 H1160 L1110 510 H890 L840 560 H640" stroke="rgba(34,197,94,0.12)" />
                <path d="M220 0 V90 L260 130 V240" stroke="rgba(59,130,246,0.11)" />
                <path d="M1195 0 V110 L1155 150 V310" stroke="rgba(34,211,238,0.11)" />
                <path d="M690 680 V560 L735 515 V400" stroke="rgba(59,130,246,0.11)" />

                {/* Animated Glowing Signal Streams */}
                <path d="M-40 120 H180 L220 160 H420 L460 120 H690" stroke="rgba(59,130,246,0.48)" strokeWidth="1.5" className="hero-circuit-stream" />
                <path d="M-20 280 H130 L170 240 H310 L355 285 H520" stroke="rgba(34,211,238,0.42)" strokeWidth="1.5" className="hero-circuit-stream-slow" style={{ animationDelay: '-2.5s' }} />
                <path d="M60 520 H260 L300 480 H540 L590 530 H820" stroke="rgba(59,130,246,0.38)" strokeWidth="1.4" className="hero-circuit-stream" style={{ animationDelay: '-4.2s' }} />
                <path d="M1480 140 H1240 L1195 185 H980 L940 140 H760" stroke="rgba(34,211,238,0.45)" strokeWidth="1.5" className="hero-circuit-stream-slow" style={{ animationDelay: '-1.5s' }} />
                <path d="M1460 360 H1270 L1220 410 H1020 L975 365 H790" stroke="rgba(59,130,246,0.44)" strokeWidth="1.5" className="hero-circuit-stream" style={{ animationDelay: '-5.8s' }} />
                <path d="M1420 560 H1160 L1110 510 H890 L840 560 H640" stroke="rgba(34,197,94,0.36)" strokeWidth="1.4" className="hero-circuit-stream-slow" style={{ animationDelay: '-3.4s' }} />
              </g>

              {/* Subtle Solder / IC Nodes */}
              <g>
                <circle cx="220" cy="160" r="2.5" fill="#3B82F6" className="hero-circuit-node" />
                <circle cx="420" cy="160" r="2" fill="#22D3EE" className="hero-circuit-node" style={{ animationDelay: '1.1s' }} />
                <circle cx="170" cy="240" r="2.2" fill="#22D3EE" className="hero-circuit-node" style={{ animationDelay: '0.6s' }} />
                <circle cx="300" cy="480" r="2.5" fill="#3B82F6" className="hero-circuit-node" style={{ animationDelay: '2.1s' }} />
                <circle cx="1195" cy="185" r="2.5" fill="#22D3EE" className="hero-circuit-node" style={{ animationDelay: '0.8s' }} />
                <circle cx="980" cy="185" r="2" fill="#3B82F6" className="hero-circuit-node" style={{ animationDelay: '1.7s' }} />
                <circle cx="1220" cy="410" r="2.5" fill="#3B82F6" className="hero-circuit-node" style={{ animationDelay: '2.5s' }} />
                <circle cx="1110" cy="510" r="2.2" fill="#22C55E" className="hero-circuit-node" style={{ animationDelay: '1.4s' }} />
              </g>
            </svg>
          </div>

          <Hero />
        </section>

        <Suspense fallback={null}>
          {/* 1. Our Works & Real Samples Showcase Slider (Directly below Hero) */}
          <OnlinePortfolioGallery />

          {/* 2. 100% Online Services Grid (Remote Applications, Design, Courier Print & Remote Support) */}
          <OnlineServices />

          {/* 3. Apps & Websites Portfolio Showcase */}
          <SoftwareProjectsShowcase mode="home" />

          {/* 4. Services Showcase (In-store & General) */}
          <Services />

          {/* 2. Digital Community & EduHub Showcase (YouTube, TikTok, EduHub) */}
          <SocialChannels />

          {/* 3. Store Working Hours & Google Map Location */}
          <WorkingHoursAndLocation />

          {/* 4. About & Quality Standards */}
          <About />

          {/* 5. Direct Message / WhatsApp Inquiry Form */}
          <QuickInquiry />
        </Suspense>

      </div>
    </MainLayout>
  );
}
