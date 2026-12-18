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
      <div className="bg-[#050c18] text-slate-200">

        {/* Top Hero Section */}
        <section id="home" className="relative flex flex-col items-center pt-3 sm:pt-8 md:pt-12 pb-6 sm:pb-8 overflow-hidden">
          {/* Ambient Glowing Orbs */}
          <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-indigo-500/10 rounded-full blur-[160px] pointer-events-none mix-blend-screen" />

          {/* Subtle Tech Grid */}
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
              maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 100%)'
            }}
          />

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
