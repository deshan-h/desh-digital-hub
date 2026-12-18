import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Analytics } from '@vercel/analytics/react';
import Loader from './components/Loader';

const Home = lazy(() => import('./pages/Home'));
const Projects = lazy(() => import('./pages/Projects'));
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Suspense fallback={<Loader fullScreen text="Loading..." subText="DESH Digital Hub" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/store" element={<Projects />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Suspense>
      <Analytics />
    </>
  );
}
