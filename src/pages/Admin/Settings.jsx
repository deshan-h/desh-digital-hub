import { useState, useEffect } from 'react';
import { settingsService } from '../../services/supabaseService';
import { supabase } from '../../config/supabase';
import { uploadToCloudflare, compressAndConvertToWebP } from '../../services/cloudflareStorage';
import { generateBannerCopy, generateServiceCopy, generateAiImage } from '../../services/bannerAiService';
import { DEFAULT_SERVICES } from '../../components/home/Services';
import { SAMPLE_WORKS } from '../../components/home/OnlinePortfolioGallery';
import { notify } from '../../utils/toast';
import { BannerEditModal, WorkersAiModal, ServiceEditModal, WorkEditModal } from './SettingsComponents';
import SettingsProjectsTab from './SettingsProjectsTab';
import SettingsAppearanceTab from './SettingsAppearanceTab';
import SettingsSmsTab from './SettingsSmsTab';
import { getSmsConfig, saveSmsConfigLocal, syncSmsConfigFromDb } from '../../services/smsService';
import { getCachedStoreApps } from '../../constants/projectsData';
import { applyAppearanceTheme, readStoredAppearance, DEFAULT_APPEARANCE } from '../../utils/appearanceTheme';
import {
  Save,
  Plus,
  Trash2,
  Image as ImageIcon,
  UploadCloud,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Database,
  RefreshCw,
  Sparkles,
  Check,
  Activity,
  X,
  Edit,
  Hash,
  Zap,
  RotateCcw,
  Layers,
  Palette,
  ChevronUp,
  ChevronDown,
  Store,
  MessageSquare
} from 'lucide-react';
import Loader from '../../components/Loader';

const DEFAULT_BANNERS = [
  {
    id: 'default-1',
    title: 'DESH Digital Solutions',
    subtitle: 'Next-Generation POS Systems, Web Development & IT Solutions.',
    badge: 'FEATURED',
    imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
    linkUrl: '#services',
    linkText: 'Explore Services',
    active: true,
    order: 1
  },
  {
    id: 'default-2',
    title: 'DESH Edu Hub Portal',
    subtitle: 'Free and premium educational resources, exam papers and study guides.',
    badge: 'EDUCATIONAL',
    imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    linkUrl: 'https://desh.s.gy/edu-hub',
    linkText: 'Visit Edu Hub',
    active: true,
    order: 2
  }
];

const CARD_CLASS = 'bg-[#141B2A] border border-[#1F2A3F] rounded-[12px]';
const SUBCARD_CLASS = 'bg-[#0F1521] border border-[#1E293B] rounded-[12px]';
const INPUT_CLASS =
  'w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg outline-none transition-colors duration-150';
const LABEL_CLASS = 'text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1.5';
const PRIMARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-xs transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const SECONDARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] font-medium text-xs transition-colors duration-150 cursor-pointer disabled:opacity-50';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('hub'); // 'hub' | 'appearance' | 'sms-gateway' | 'ad-posts' | 'services' | 'our-works' | 'software-projects' | 'storage'
  const [appearance, setAppearance] = useState(() => readStoredAppearance());
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [smsConfig, setSmsConfig] = useState(() => getSmsConfig());
  const [savingSmsConfig, setSavingSmsConfig] = useState(false);

  const handleSaveSmsConfig = async () => {
    setSavingSmsConfig(true);
    try {
      const savedLocal = saveSmsConfigLocal(smsConfig);
      setSmsConfig(savedLocal);
      await settingsService.saveSetting('sms_config', savedLocal);
      notify.success('Text.lk SMS Gateway settings saved!');
    } catch (err) {
      console.error('Error saving SMS config:', err);
      notify.error('Saved locally, but failed to sync SMS config to cloud.');
    } finally {
      setSavingSmsConfig(false);
    }
  };

  const handleChangeAppearance = (next) => {
    const resolved = applyAppearanceTheme(next, true);
    setAppearance(resolved);
  };

  const handleSaveAppearance = async () => {
    setSavingAppearance(true);
    try {
      const resolved = applyAppearanceTheme(appearance, true);
      await settingsService.saveSetting('appearance_theme', resolved);
      notify.success('Appearance theme saved!');
    } catch (err) {
      console.error('Error saving appearance:', err);
      notify.error('Saved locally, but failed to sync appearance to cloud.');
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleResetAppearance = async () => {
    const resolved = applyAppearanceTheme(DEFAULT_APPEARANCE, true);
    setAppearance(resolved);
    try {
      await settingsService.saveSetting('appearance_theme', resolved);
      notify.success('Restored default sidebar & button colors');
    } catch {
      notify.success('Restored default colors locally');
    }
  };

  // ==========================================
  // 1. AD POST / BANNERS STATE
  // ==========================================
  const [savingBanners, setSavingBanners] = useState(false);
  const [banners, setBanners] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [imageInputMode, setImageInputMode] = useState('file');
  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    badge: 'PROMOTION',
    imageUrl: '',
    linkUrl: '',
    linkText: 'View Details',
    active: true
  });
  const [isNewBannerOpen, setIsNewBannerOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [editUploading, setEditUploading] = useState(false);
  const [editImageInputMode, setEditImageInputMode] = useState('file');

  // ==========================================
  // AI BANNER COPYWRITER STATE
  // ==========================================
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiTarget, setAiTarget] = useState('new'); // 'new' | 'edit'
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLanguage, setAiLanguage] = useState('sinhala'); // 'sinhala' | 'english' | 'singlish'
  const [aiStyle, setAiStyle] = useState('promotional');
  const [aiBadge, setAiBadge] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const handleOpenAiModal = (target) => {
    setAiTarget(target);
    const existingTitle = target === 'new' ? newBanner.title : (editingBanner?.title || '');
    setAiPrompt(existingTitle || '');
    setAiResult(null);
    setIsAiModalOpen(true);
  };

  const handleGenerateAiCopy = async (customPrompt) => {
    const promptToUse = (customPrompt || aiPrompt).trim();
    if (!promptToUse) {
      notify.error('Please enter a topic or select one of the presets.');
      return;
    }
    setAiGenerating(true);
    try {
      const copy = await generateBannerCopy({
        prompt: promptToUse,
        style: aiStyle,
        badge: aiBadge,
        language: aiLanguage,
      });
      setAiResult(copy);
      notify.success(`✨ Copy generated via ${copy.engine}!`);
    } catch (err) {
      console.error('AI copy error:', err);
      notify.error(err.message || 'Failed to generate copy.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleApplyAiCopy = () => {
    if (!aiResult) return;
    if (aiTarget === 'new') {
      setNewBanner((prev) => ({
        ...prev,
        title: aiResult.title || prev.title,
        subtitle: aiResult.subtitle || prev.subtitle,
        badge: aiResult.badge || prev.badge,
        linkText: aiResult.linkText || prev.linkText,
        linkUrl: aiResult.linkUrl || prev.linkUrl || '#services',
      }));
    } else if (aiTarget === 'edit' && editingBanner) {
      setEditingBanner((prev) => ({
        ...prev,
        title: aiResult.title || prev.title,
        subtitle: aiResult.subtitle || prev.subtitle,
        badge: aiResult.badge || prev.badge,
        linkText: aiResult.linkText || prev.linkText,
        linkUrl: aiResult.linkUrl || prev.linkUrl || '#services',
      }));
    }
    setIsAiModalOpen(false);
    notify.success('✨ Banner content updated with AI copy!');
  };

  // ==========================================
  // 2. STORAGE & DIAGNOSTICS STATE
  // ==========================================
  const [pingLatency, setPingLatency] = useState(null);
  const [testingPing, setTestingPing] = useState(false);

  // ==========================================
  // 3. PUBLIC SERVICES & CATEGORIES STATE
  // ==========================================
  const [servicesList, setServicesList] = useState([]);
  const [savingServices, setSavingServices] = useState(false);
  const [serviceImageMode, setServiceImageMode] = useState('file'); // 'file' | 'url' | 'ai'
  const [serviceUploading, setServiceUploading] = useState(false);
  const [serviceAiPrompt, setServiceAiPrompt] = useState('');
  const [aiGeneratingServiceImage, setAiGeneratingServiceImage] = useState(false);
  const [aiGeneratingServiceDesc, setAiGeneratingServiceDesc] = useState(false);
  const [newSubInput, setNewSubInput] = useState('');
  const [newService, setNewService] = useState({
    title: '',
    sinhala: '',
    image: '',
    description: '',
    items: [],
    active: true
  });

  // Edit Service Modal State
  const [isNewServiceOpen, setIsNewServiceOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [editServiceImageMode, setEditServiceImageMode] = useState('file');
  const [editServiceUploading, setEditServiceUploading] = useState(false);
  const [editServiceAiPrompt, setEditServiceAiPrompt] = useState('');
  const [editAiGeneratingServiceImage, setEditAiGeneratingServiceImage] = useState(false);
  const [editAiGeneratingServiceDesc, setEditAiGeneratingServiceDesc] = useState(false);
  const [editSubInput, setEditSubInput] = useState('');

  // ==========================================
  // 4. OUR WORKS SHOWCASE PORTFOLIO STATE
  // ==========================================
  const [worksList, setWorksList] = useState([]);
  const [savingWorks, setSavingWorks] = useState(false);
  const [workImageMode, setWorkImageMode] = useState('file'); // 'file' | 'url'
  const [workUploading, setWorkUploading] = useState(false);
  const [isNewWorkOpen, setIsNewWorkOpen] = useState(false);
  const [newWork, setNewWork] = useState({
    title: '',
    image: '',
    description: '',
    active: true
  });

  // Edit Work Modal State
  const [editingWork, setEditingWork] = useState(null);
  const [editWorkImageMode, setEditWorkImageMode] = useState('file');
  const [editWorkUploading, setEditWorkUploading] = useState(false);

  // 5. DESH APP STORE COUNT
  const [projectsCount, setProjectsCount] = useState(() => getCachedStoreApps().length);

  useEffect(() => {
    let active = true;
    const loadInitialSettings = async () => {
      try {
        // 1. Fetch Banners
        const bannersData = await settingsService.getSetting('banners').catch(() => null);
        if (!active) return;

        if (bannersData && Array.isArray(bannersData.items)) {
          const items = bannersData.items.map((b, idx) => ({
            ...b,
            order: b.order !== undefined && b.order !== null ? Number(b.order) : idx + 1
          }));
          items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
          setBanners(items);
        } else {
          setBanners(DEFAULT_BANNERS.map((b, idx) => ({ ...b, order: idx + 1 })));
        }

        // 2. Fetch Public Services & Categories
        const servicesData = await settingsService.getSetting('public_services').catch(() => null);
        if (!active) return;
        if (servicesData && Array.isArray(servicesData.items) && servicesData.items.length > 0) {
          const items = servicesData.items.map((s, idx) => ({
            ...s,
            order: s.order !== undefined && s.order !== null ? Number(s.order) : idx + 1,
            items: Array.isArray(s.items) ? s.items : []
          }));
          items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
          setServicesList(items);
        } else {
          setServicesList(DEFAULT_SERVICES.map((s, idx) => ({ ...s, order: idx + 1, active: true })));
        }

        // 3. Fetch Our Works Showcase Portfolio
        const worksData = await settingsService.getSetting('our_works').catch(() => null);
        if (!active) return;
        if (worksData && Array.isArray(worksData.items) && worksData.items.length > 0) {
          const items = worksData.items.map((w, idx) => ({
            ...w,
            order: w.order !== undefined && w.order !== null ? Number(w.order) : idx + 1,
            highlights: Array.isArray(w.highlights) ? w.highlights : []
          }));
          items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
          setWorksList(items);
          localStorage.setItem('desh_our_works', JSON.stringify(items));
        } else {
          const initial = SAMPLE_WORKS.map((w, idx) => ({ ...w, order: idx + 1, active: true }));
          setWorksList(initial);
          localStorage.setItem('desh_our_works', JSON.stringify(initial));
        }
        // 4. Fetch Saved Appearance Theme
        const appearanceData = await settingsService.getSetting('appearance_theme').catch(() => null);
        if (!active) return;
        if (appearanceData && (appearanceData.sidebarColor || appearanceData.buttonColor)) {
          const synced = applyAppearanceTheme(appearanceData, true);
          setAppearance(synced);
        }

        // 5. Sync Text.lk SMS Gateway Configuration
        const syncedSms = await syncSmsConfigFromDb(settingsService).catch(() => null);
        if (active && syncedSms) {
          setSmsConfig(syncedSms);
        }
      } catch (error) {
        console.error(error);
        notify.error('Failed to load settings data');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitialSettings();
    return () => { active = false; };
  }, []);

  const saveBannersToSupabase = async (newBanners) => {
    const ordered = newBanners.map((b, idx) => ({
      ...b,
      order: idx + 1
    }));
    setBanners(ordered);
    setSavingBanners(true);
    try {
      await settingsService.saveSetting('banners', { items: ordered });
      return true;
    } catch (error) {
      console.error(error);
      notify.error('Failed to save banners to database');
      return false;
    } finally {
      setSavingBanners(false);
    }
  };

  // --- Banner Handlers ---
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await uploadToCloudflare(file);
      setNewBanner((prev) => ({ ...prev, imageUrl: result.url }));
      notify.success('Flyer image uploaded to Cloudflare R2 successfully!');
    } catch (err) {
      console.error(err);
      notify.error(err.message || 'Image upload failed. You can paste an image URL directly.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleEditFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingBanner) return;

    setEditUploading(true);
    try {
      const result = await uploadToCloudflare(file);
      setEditingBanner((prev) => ({ ...prev, imageUrl: result.url }));
      notify.success('New flyer image uploaded successfully!');
    } catch (err) {
      console.error(err);
      notify.error(err.message || 'Image upload failed.');
    } finally {
      setEditUploading(false);
      e.target.value = '';
    }
  };

  const handleAddBanner = async () => {
    if (!newBanner.imageUrl.trim()) {
      notify.error('Please upload an image or provide an image URL first.');
      return;
    }

    const item = {
      id: 'banner_' + Date.now(),
      title: newBanner.title.trim(),
      subtitle: newBanner.subtitle.trim(),
      badge: (newBanner.badge || 'PROMOTION').trim().toUpperCase(),
      imageUrl: newBanner.imageUrl.trim(),
      linkUrl: newBanner.linkUrl.trim(),
      linkText: (newBanner.linkText || 'View Details').trim(),
      active: true,
      order: banners.length + 1,
      createdAt: new Date().toISOString()
    };

    const updated = [...banners, item];
    const ok = await saveBannersToSupabase(updated);
    if (ok) {
      setNewBanner({
        title: '',
        subtitle: '',
        badge: 'PROMOTION',
        imageUrl: '',
        linkUrl: '',
        linkText: 'View Details',
        active: true
      });
      setIsNewBannerOpen(false);
      notify.success('Banner added and published successfully!');
    }
  };

  const handleRemoveBanner = async (index) => {
    const bannerToDelete = banners[index];
    const updated = banners.filter((_, i) => i !== index);
    const ok = await saveBannersToSupabase(updated);
    if (ok) {
      notify.success(`Banner "${bannerToDelete?.title || 'Item'}" deleted successfully!`);
    }
  };

  const handleToggleBannerActive = async (index) => {
    const updated = banners.map((b, i) => (i === index ? { ...b, active: !b.active } : b));
    const ok = await saveBannersToSupabase(updated);
    if (ok) {
      notify.success(updated[index].active ? 'Banner is now Visible on website' : 'Banner is now Hidden from website');
    }
  };

  const handleReorderBanner = async (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= banners.length || fromIndex === toIndex) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const ok = await saveBannersToSupabase(reordered);
    if (ok) {
      notify.success(`Banner moved to play order #${toIndex + 1}`);
    }
  };

  const handleMoveBanner = (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    handleReorderBanner(index, targetIndex);
  };

  const handleSaveEditedBanner = async (e) => {
    if (e) e.preventDefault();
    if (!editingBanner || !editingBanner.imageUrl.trim()) {
      notify.error('Please upload an image or provide an image URL.');
      return;
    }

    const originalIndex = editingBanner.originalIndex;
    const targetOrder = Math.max(1, Math.min(banners.length, Number(editingBanner.order) || (originalIndex + 1)));
    const targetIndex = targetOrder - 1;

    let updated = [...banners];
    const updatedItem = {
      ...updated[originalIndex],
      title: editingBanner.title.trim(),
      subtitle: editingBanner.subtitle.trim(),
      badge: (editingBanner.badge || 'PROMOTION').trim().toUpperCase(),
      imageUrl: editingBanner.imageUrl.trim(),
      linkUrl: editingBanner.linkUrl.trim(),
      linkText: (editingBanner.linkText || 'View Details').trim(),
      active: Boolean(editingBanner.active)
    };

    if (targetIndex !== originalIndex) {
      updated.splice(originalIndex, 1);
      updated.splice(targetIndex, 0, updatedItem);
    } else {
      updated[originalIndex] = updatedItem;
    }

    const ok = await saveBannersToSupabase(updated);
    if (ok) {
      setEditingBanner(null);
      notify.success('Banner updated and saved successfully!');
    }
  };

  const handleSaveBanners = async () => {
    setSavingBanners(true);
    try {
      await settingsService.saveSetting('banners', { items: banners });
      notify.success('Public wallpaper & promotional carousel updated successfully!');
    } catch (error) {
      console.error(error);
      notify.error('Failed to save banners');
    } finally {
      setSavingBanners(false);
    }
  };

  // ==========================================
  // PUBLIC SERVICES HANDLERS
  // ==========================================
  const handleSaveServices = async (listToSave) => {
    const list = listToSave || servicesList;
    const ordered = list.map((s, idx) => ({
      ...s,
      order: idx + 1
    }));
    setServicesList(ordered);
    setSavingServices(true);
    try {
      await settingsService.saveSetting('public_services', { items: ordered });
      notify.success('Public Services & Categories updated successfully!');
      return true;
    } catch (err) {
      console.error(err);
      notify.error('Failed to save services to Supabase');
      return false;
    } finally {
      setSavingServices(false);
    }
  };

  const handleResetDefaultServices = async () => {
    if (!window.confirm('Reset services to the original 12 standard categories? Custom changes will be overwritten.')) return;
    const initial = DEFAULT_SERVICES.map((s, idx) => ({ ...s, order: idx + 1, active: true }));
    await handleSaveServices(initial);
  };

  const handleToggleServiceVisibility = async (serviceId) => {
    const updated = servicesList.map(s => s.id === serviceId ? { ...s, active: !s.active } : s);
    await handleSaveServices(updated);
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to remove this service category?')) return;
    const updated = servicesList.filter(s => s.id !== serviceId);
    await handleSaveServices(updated);
  };

  const handleAddServiceSubItem = () => {
    const val = newSubInput.trim();
    if (!val) return;
    if (newService.items.some(i => (typeof i === 'string' ? i : i.name) === val)) {
      notify.error('This sub-service is already in the list.');
      return;
    }
    setNewService(prev => ({
      ...prev,
      items: [...prev.items, { name: val }]
    }));
    setNewSubInput('');
  };

  const handleRemoveServiceSubItem = (idxToRemove) => {
    setNewService(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== idxToRemove)
    }));
  };

  const handleAddServiceCategory = async (e) => {
    e.preventDefault();
    if (!newService.title.trim() && !newService.sinhala.trim()) {
      notify.error('Please enter at least an English or Sinhala category title.');
      return;
    }
    if (!newService.image.trim()) {
      notify.error('Please provide or generate an image for the category.');
      return;
    }

    const newId = `srv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const categoryToAdd = {
      id: newId,
      title: newService.title.trim() || newService.sinhala.trim(),
      sinhala: newService.sinhala.trim() || newService.title.trim(),
      image: newService.image.trim(),
      description: newService.description.trim(),
      items: newService.items.length > 0 ? newService.items : [{ name: 'Standard Service' }],
      active: true,
      order: servicesList.length + 1
    };

    const updated = [...servicesList, categoryToAdd];
    const ok = await handleSaveServices(updated);
    if (ok) {
      setNewService({
        title: '',
        sinhala: '',
        image: '',
        description: '',
        items: [],
        active: true
      });
      setNewSubInput('');
      setServiceAiPrompt('');
      setIsNewServiceOpen(false);
      notify.success('✨ New service category added and published!');
    }
  };

  const handleGenerateServiceDescription = async (target = 'new', lang = 'sinhala') => {
    const current = target === 'new' ? newService : editingService;
    const title = current?.title || current?.sinhala;
    if (!title) {
      notify.error('Please enter a service category title first.');
      return;
    }

    if (target === 'new') setAiGeneratingServiceDesc(true);
    else setEditAiGeneratingServiceDesc(true);

    try {
      const result = await generateServiceCopy({
        title: current.title,
        sinhalaTitle: current.sinhala,
        language: lang
      });

      if (target === 'new') {
        setNewService(prev => ({
          ...prev,
          description: result.description || prev.description,
          items: result.items?.length > 0 ? result.items.map(name => ({ name })) : prev.items
        }));
      } else {
        setEditingService(prev => ({
          ...prev,
          description: result.description || prev.description,
          items: result.items?.length > 0 ? result.items.map(name => ({ name })) : prev.items
        }));
      }
      notify.success(`✨ Service details generated via ${result.engine}!`);
    } catch (err) {
      console.error(err);
      notify.error(err.message || 'Failed to generate service description.');
    } finally {
      if (target === 'new') setAiGeneratingServiceDesc(false);
      else setEditAiGeneratingServiceDesc(false);
    }
  };

  const handleGenerateServiceAiImage = async (target = 'new') => {
    const current = target === 'new' ? newService : editingService;
    const prompt = target === 'new'
      ? (serviceAiPrompt || current?.title || current?.sinhala)
      : (editServiceAiPrompt || current?.title || current?.sinhala);

    if (!prompt) {
      notify.error('Please enter a category title or image description prompt.');
      return;
    }

    if (target === 'new') setAiGeneratingServiceImage(true);
    else setEditAiGeneratingServiceImage(true);

    try {
      const result = await generateAiImage({
        prompt,
        categoryName: current?.title || current?.sinhala
      });

      if (target === 'new') {
        setNewService(prev => ({ ...prev, image: result.url }));
      } else {
        setEditingService(prev => ({ ...prev, image: result.url }));
      }
      notify.success(`🎨 Image generated via ${result.engine}!`);
    } catch (err) {
      console.error(err);
      notify.error(err.message || 'Failed to generate AI image.');
    } finally {
      if (target === 'new') setAiGeneratingServiceImage(false);
      else setEditAiGeneratingServiceImage(false);
    }
  };

  const handleUpdateEditingService = async (e) => {
    e.preventDefault();
    if (!editingService) return;
    if (!editingService.title.trim() && !editingService.sinhala.trim()) {
      notify.error('Category title cannot be empty.');
      return;
    }
    if (!editingService.image.trim()) {
      notify.error('Category image cannot be empty.');
      return;
    }

    const updated = servicesList.map(s => {
      if (s.id === editingService.id) {
        return {
          ...s,
          title: editingService.title.trim(),
          sinhala: editingService.sinhala.trim(),
          image: editingService.image.trim(),
          description: editingService.description.trim(),
          items: editingService.items,
          order: Number(editingService.order) || s.order,
          active: Boolean(editingService.active)
        };
      }
      return s;
    });

    const ok = await handleSaveServices(updated);
    if (ok) {
      setEditingService(null);
      notify.success('Service category updated successfully!');
    }
  };

  // --- Storage Diagnostic Ping ---
  const handleRunDiagnostic = async () => {
    setTestingPing(true);
    const start = performance.now();
    try {
      await supabase.from('settings').select('id').limit(1);
      const end = performance.now();
      const latency = Math.round(end - start);
      setPingLatency(latency);
      notify.success(`Database connection verified in ${latency}ms`);
    } catch (err) {
      console.error(err);
      notify.error('Database ping failed');
    } finally {
      setTestingPing(false);
    }
  };

  // ==========================================
  // OUR WORKS SHOWCASE HANDLERS
  // ==========================================
  const handleSaveWorks = async (listToSave) => {
    const list = listToSave || worksList;
    const ordered = list.map((w, idx) => ({
      ...w,
      order: idx + 1
    }));
    setWorksList(ordered);
    try {
      localStorage.setItem('desh_our_works', JSON.stringify(ordered));
    } catch (e) {
      console.warn('localStorage error:', e);
    }
    setSavingWorks(true);
    try {
      await settingsService.saveSetting('our_works', { items: ordered });
      notify.success('Our Works Showcase updated and published successfully!');
      return true;
    } catch (err) {
      console.error(err);
      notify.error('Failed to save works to Supabase');
      return false;
    } finally {
      setSavingWorks(false);
    }
  };

  const handleResetDefaultWorks = async () => {
    if (!window.confirm('Reset Our Works to standard sample works? Any custom works will be overwritten.')) return;
    const initial = SAMPLE_WORKS.map((w, idx) => ({ ...w, order: idx + 1, active: true }));
    await handleSaveWorks(initial);
  };

  const handleToggleWorkActive = async (workId) => {
    const updated = worksList.map(w => w.id === workId ? { ...w, active: !w.active } : w);
    await handleSaveWorks(updated);
  };

  const handleDeleteWork = async (workId) => {
    const target = worksList.find(w => w.id === workId);
    if (!window.confirm(`Are you sure you want to delete "${target?.title || 'this work item'}"?`)) return;
    const updated = worksList.filter(w => w.id !== workId);
    await handleSaveWorks(updated);
  };

  const handleReorderWork = async (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= worksList.length || fromIndex === toIndex) return;
    const reordered = [...worksList];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    await handleSaveWorks(reordered);
  };

  const handleMoveWork = (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    handleReorderWork(index, targetIndex);
  };

  const handleWorkFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWorkUploading(true);
    try {
      let url = '';
      try {
        const res = await uploadToCloudflare(file);
        if (res?.url) url = res.url;
      } catch (cfErr) {
        console.warn('Cloudflare upload not available, falling back to base64 reader:', cfErr);
      }
      if (!url) {
        let fileToRead = file;
        try {
          const comp = await compressAndConvertToWebP(file, { maxWidth: 1400, quality: 0.82 });
          fileToRead = comp.file;
        } catch {
          fileToRead = file;
        }
        url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result);
          reader.onerror = () => reject(new Error('Failed to read image file'));
          reader.readAsDataURL(fileToRead);
        });
      }
      setNewWork(prev => ({ ...prev, image: url }));
      notify.success('Work sample photo compressed (WebP) & loaded successfully!');
    } catch (err) {
      notify.error(err.message || 'Image upload failed.');
    } finally {
      setWorkUploading(false);
      e.target.value = '';
    }
  };

  const handleEditWorkFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingWork) return;
    setEditWorkUploading(true);
    try {
      let url = '';
      try {
        const res = await uploadToCloudflare(file);
        if (res?.url) url = res.url;
      } catch (cfErr) {
        console.warn('Cloudflare upload fallback to base64 reader:', cfErr);
      }
      if (!url) {
        let fileToRead = file;
        try {
          const comp = await compressAndConvertToWebP(file, { maxWidth: 1400, quality: 0.82 });
          fileToRead = comp.file;
        } catch {
          fileToRead = file;
        }
        url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result);
          reader.onerror = () => reject(new Error('Failed to read image file'));
          reader.readAsDataURL(fileToRead);
        });
      }
      setEditingWork(prev => ({ ...prev, image: url }));
      notify.success('Work sample photo compressed (WebP) & updated successfully!');
    } catch (err) {
      notify.error(err.message || 'Image upload failed.');
    } finally {
      setEditWorkUploading(false);
      e.target.value = '';
    }
  };

  const handleAddWorkItem = async (e) => {
    if (e) e.preventDefault();
    if (!newWork.title.trim()) {
      notify.error('Please enter a title for the work sample.');
      return;
    }
    if (!newWork.image.trim()) {
      notify.error('Please upload or provide an image for the work sample.');
      return;
    }

    const newItem = {
      id: `work-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: newWork.title.trim(),
      image: newWork.image.trim(),
      description: newWork.description.trim(),
      active: true,
      order: worksList.length + 1
    };

    const updated = [...worksList, newItem];
    const ok = await handleSaveWorks(updated);
    if (ok) {
      setNewWork({
        title: '',
        image: '',
        description: '',
        active: true
      });
      setIsNewWorkOpen(false);
      notify.success('✨ New work item added and published to Our Works!');
    }
  };

  const handleSaveEditedWork = async (e) => {
    if (e) e.preventDefault();
    if (!editingWork || !editingWork.image?.trim()) {
      notify.error('Please provide an image for the work item.');
      return;
    }

    const originalIndex = editingWork.originalIndex;
    const targetOrder = Math.max(1, Math.min(worksList.length, Number(editingWork.order) || (originalIndex + 1)));
    const targetIndex = targetOrder - 1;

    let updated = [...worksList];
    const updatedItem = {
      ...updated[originalIndex],
      title: editingWork.title.trim(),
      image: editingWork.image.trim(),
      description: editingWork.description.trim(),
      active: Boolean(editingWork.active)
    };

    if (targetIndex !== originalIndex) {
      updated.splice(originalIndex, 1);
      updated.splice(targetIndex, 0, updatedItem);
    } else {
      updated[originalIndex] = updatedItem;
    }

    const ok = await handleSaveWorks(updated);
    if (ok) {
      setEditingWork(null);
      notify.success('Work item updated successfully!');
    }
  };

  if (loading) return <Loader text="Loading Settings..." subText="Configuring Preferences" />;

  const settingsHubCards = [
    {
      id: 'appearance',
      title: 'Appearance & Theme',
      description: 'Customize sidebar frame color, primary button palette, and live admin theme.',
      icon: Palette,
      bannerBg: 'bg-[#8B5CF6]/12',
      iconBox: 'bg-[#8B5CF6]/20 text-[#A78BFA] border border-[#8B5CF6]/30',
      linkColor: 'text-[#A78BFA] hover:text-[#C4B5FD]',
      badge: 'Live Theme'
    },
    {
      id: 'ad-posts',
      title: 'Banners & Promotions',
      description: 'Homepage slideshow banners, marketing flyers, discount badges & AI copywriter.',
      icon: ImageIcon,
      bannerBg: 'bg-[#3B82F6]/12',
      iconBox: 'bg-[#3B82F6]/20 text-[#60A5FA] border border-[#3B82F6]/30',
      linkColor: 'text-[#60A5FA] hover:text-[#93C5FD]',
      badge: `${banners.length} Banners`
    },
    {
      id: 'services',
      title: 'Our Services',
      description: 'Configure public service cards, categories, pricing highlights & store visibility.',
      icon: Sparkles,
      bannerBg: 'bg-[#06B6D4]/12',
      iconBox: 'bg-[#06B6D4]/20 text-[#22D3EE] border border-[#06B6D4]/30',
      linkColor: 'text-[#22D3EE] hover:text-[#67E8F9]',
      badge: `${servicesList.length} Categories`
    },
    {
      id: 'our-works',
      title: 'Our Works Showcase',
      description: 'Portfolio showcase items, client project highlights & featured creative gallery.',
      icon: Layers,
      bannerBg: 'bg-[#10B981]/12',
      iconBox: 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/30',
      linkColor: 'text-[#34D399] hover:text-[#6EE7B7]',
      badge: `${worksList.length} Works`
    },
    {
      id: 'software-projects',
      title: 'DESH App Store',
      description: 'Manage hosted apps, web tools, release links & featured store listings.',
      icon: Store,
      bannerBg: 'bg-[#F59E0B]/12',
      iconBox: 'bg-[#F59E0B]/20 text-[#FBBF24] border border-[#F59E0B]/30',
      linkColor: 'text-[#FBBF24] hover:text-[#FCD34D]',
      badge: `${projectsCount} Apps`
    },
    {
      id: 'sms-gateway',
      title: 'SMS Gateway (Text.lk)',
      description: 'Configure Text.lk API token, Sender ID, POS auto-send & test SMS delivery.',
      icon: MessageSquare,
      bannerBg: 'bg-[#22C55E]/12',
      iconBox: 'bg-[#22C55E]/20 text-[#4ADE80] border border-[#22C55E]/30',
      linkColor: 'text-[#4ADE80] hover:text-[#86EFAC]',
      badge: smsConfig.apiToken ? 'Active' : 'Setup'
    },
    {
      id: 'storage',
      title: 'Cloud Storage & Diagnostics',
      description: 'Test Supabase latency, check Workers AI gateway & clear PWA browser cache.',
      icon: Database,
      bannerBg: 'bg-[#F43F5E]/12',
      iconBox: 'bg-[#F43F5E]/20 text-[#FB7185] border border-[#F43F5E]/30',
      linkColor: 'text-[#FB7185] hover:text-[#FDA4AF]',
      badge: pingLatency !== null ? `${pingLatency}ms` : 'System'
    }
  ];

  const activeSectionMeta = settingsHubCards.find((c) => c.id === activeTab);

  return (
    <div className="w-full h-full flex flex-col space-y-4 overflow-hidden bg-[#0B0F17] text-[#F8FAFC]">
      {/* Page Header & Contextual Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E293B] pb-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {activeTab !== 'hub' && (
            <button
              type="button"
              onClick={() => setActiveTab('hub')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141B2A] hover:bg-[#1A2234] border border-[#1F2A3F] text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer shrink-0"
              title="Back to All Settings"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight truncate">
              {activeTab === 'hub' ? 'Settings' : (activeSectionMeta?.title || 'Settings')}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
              {activeTab === 'hub'
                ? 'Configure appearance, homepage banners, public services, portfolio works, app store listings, and diagnostics'
                : activeSectionMeta?.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          {activeTab === 'ad-posts' && (
            <button
              type="button"
              onClick={handleSaveBanners}
              disabled={savingBanners}
              className={PRIMARY_BTN_CLASS}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingBanners ? 'Saving...' : 'Save Changes'}</span>
            </button>
          )}

          {activeTab === 'services' && (
            <>
              <button
                type="button"
                onClick={handleResetDefaultServices}
                className={SECONDARY_BTN_CLASS}
                title="Restore original 12 services"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="hidden sm:inline">Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveServices(servicesList)}
                disabled={savingServices}
                className={PRIMARY_BTN_CLASS}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingServices ? 'Saving...' : 'Save Services'}</span>
              </button>
            </>
          )}

          {activeTab === 'our-works' && (
            <>
              <button
                type="button"
                onClick={handleResetDefaultWorks}
                className={SECONDARY_BTN_CLASS}
                title="Restore default sample works"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="hidden sm:inline">Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveWorks(worksList)}
                disabled={savingWorks}
                className={PRIMARY_BTN_CLASS}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingWorks ? 'Saving...' : 'Save Works'}</span>
              </button>
            </>
          )}

          {activeTab === 'storage' && (
            <button
              type="button"
              onClick={handleRunDiagnostic}
              disabled={testingPing}
              className={SECONDARY_BTN_CLASS}
            >
              <Activity className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>{testingPing ? 'Testing...' : 'Test DB Ping'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Seamless Main Content Scroll Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-0.5 space-y-5 pb-6">
        {/* ======================================================== */}
        {/* SETTINGS HUB GRID (4-Column Pastel Banner Cards Layout)  */}
        {/* ======================================================== */}
        {activeTab === 'hub' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-1 animate-in fade-in duration-150">
            {settingsHubCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveTab(card.id)}
                  className="group bg-[#141B2A] border border-[#1F2A3F] hover:border-[#2A354D] rounded-2xl p-1.5 flex flex-col text-left transition-all duration-150 hover:bg-[#171F30] cursor-pointer overflow-hidden"
                >
                  {/* Soft Tinted Top Icon Banner Strip */}
                  <div className={`relative w-full h-28 rounded-xl ${card.bannerBg} flex items-center justify-center overflow-hidden`}>
                    {card.badge && (
                      <span className="absolute top-2.5 right-2.5 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#0B0F17]/55 text-[#CBD5E1] border border-white/10">
                        {card.badge}
                      </span>
                    )}
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${card.iconBox}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Card Details & Open CTA */}
                  <div className="p-4 flex-1 w-full flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#F8FAFC] tracking-tight">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed line-clamp-2">
                        {card.description}
                      </p>
                    </div>

                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${card.linkColor}`}>
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 0: APPEARANCE & THEME SETTINGS                       */}
        {/* ======================================================== */}
        {activeTab === 'appearance' && (
          <SettingsAppearanceTab
            appearance={appearance}
            onChangeAppearance={handleChangeAppearance}
            onSaveAppearance={handleSaveAppearance}
            onResetAppearance={handleResetAppearance}
            savingAppearance={savingAppearance}
          />
        )}

        {/* ======================================================== */}
        {/* TAB 0B: TEXT.LK SMS GATEWAY SETTINGS                     */}
        {/* ======================================================== */}
        {activeTab === 'sms-gateway' && (
          <SettingsSmsTab
            smsConfig={smsConfig}
            onChangeSmsConfig={setSmsConfig}
            onSaveSmsConfig={handleSaveSmsConfig}
            savingSmsConfig={savingSmsConfig}
          />
        )}

        {/* ======================================================== */}
        {/* TAB 1: AD POST SETTINGS (Promotional Wallpapers/Posters)  */}
        {/* ======================================================== */}
        {activeTab === 'ad-posts' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Add New Flyer Card (Collapsible) */}
            {!isNewBannerOpen ? (
              <div className={`${CARD_CLASS} p-4 sm:p-5 flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
                      Add New Promotional Web Banner / Flyer
                    </h3>
                    <p className="text-xs text-[#94A3B8] hidden sm:block truncate mt-0.5">
                      Create homepage slideshow banners, marketing flyers, and discount announcements
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsNewBannerOpen(true)}
                  className={`${PRIMARY_BTN_CLASS} shrink-0`}
                >
                  <Plus className="w-4 h-4" />
                  <span>New Banner</span>
                </button>
              </div>
            ) : (
              <div className={`${CARD_CLASS} p-5 sm:p-6 space-y-5 animate-in fade-in duration-150`}>
                <div className="flex items-center justify-between border-b border-[#1E293B] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                      Add New Promotional Web Banner / Flyer
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsNewBannerOpen(false)}
                    className={`${SECONDARY_BTN_CLASS} py-1.5 px-3`}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Collapse</span>
                  </button>
                </div>

                {/* Input Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Left Column: Image Uploader */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Graphic Flyer Image *
                      </label>
                      <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                        <button
                          type="button"
                          onClick={() => setImageInputMode('file')}
                          className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                            imageInputMode === 'file'
                              ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                              : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageInputMode('url')}
                          className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                            imageInputMode === 'url'
                              ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                              : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          Paste URL
                        </button>
                      </div>
                    </div>

                    {imageInputMode === 'file' ? (
                      <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-6 text-center bg-[#0F1521] transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          disabled={uploading}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        />
                        <div className="flex flex-col items-center justify-center gap-2">
                          <div className="w-10 h-10 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#60A5FA] flex items-center justify-center">
                            <UploadCloud className={`w-5 h-5 ${uploading ? 'animate-bounce' : ''}`} />
                          </div>
                          <p className="text-xs font-semibold text-[#F8FAFC]">
                            {uploading ? 'Uploading to Cloudflare R2...' : 'Click or drop flyer image here'}
                          </p>
                          <p className="text-[11px] text-[#64748B] font-mono">
                            Square 1:1 or 16:9 banner flyer (PNG, JPG, WebP)
                          </p>
                        </div>
                      </div>
                    ) : (
                      <input
                        type="url"
                        placeholder="https://pub-xxxx.r2.dev/banner-1.jpg or any image URL"
                        value={newBanner.imageUrl}
                        onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    )}

                    {/* Thumbnail Preview */}
                    {newBanner.imageUrl && (
                      <div className={`${SUBCARD_CLASS} p-2.5 flex items-center gap-3`}>
                        <img
                          src={newBanner.imageUrl}
                          alt="Preview"
                          className="w-14 h-14 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Image Ready
                          </span>
                          <p className="text-[11px] text-[#94A3B8] truncate font-mono mt-0.5">{newBanner.imageUrl}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNewBanner({ ...newBanner, imageUrl: '' })}
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-400 hover:bg-[#1A2234] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Titles & Links */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Banner Headline Title
                        </label>
                        <button
                          type="button"
                          onClick={() => handleOpenAiModal('new')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/40 text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Generate with AI</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. Special Discount on Laptop Repairs & SSDs!"
                        value={newBanner.title}
                        onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>
                        Subtext / Promotional Description
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Upgrade your PC today with genuine parts and get 1-year warranty."
                        value={newBanner.subtitle}
                        onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>
                          Promotional Badge Tag
                        </label>
                        <select
                          value={newBanner.badge}
                          onChange={(e) => setNewBanner({ ...newBanner, badge: e.target.value })}
                          className={`${INPUT_CLASS} cursor-pointer`}
                        >
                          <option value="PROMOTION">PROMOTION</option>
                          <option value="FEATURED">FEATURED</option>
                          <option value="NEW SERVICE">NEW SERVICE</option>
                          <option value="SPECIAL OFFER">SPECIAL OFFER</option>
                          <option value="EDUCATIONAL">EDUCATIONAL</option>
                        </select>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          Button Action Link
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. #services or https://..."
                          value={newBanner.linkUrl}
                          onChange={(e) => setNewBanner({ ...newBanner, linkUrl: e.target.value })}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddBanner}
                      className={`${PRIMARY_BTN_CLASS} w-full py-2.5`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Active Banners</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Current Active Banners List */}
            <div className={`${CARD_CLASS} p-4 sm:p-5 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                <span className="text-sm font-bold text-[#F8FAFC]">
                  Published Wallpapers & Banners ({banners.length})
                </span>
                <span className="text-xs text-[#94A3B8]">
                  Play order 1, 2, 3.. controls carousel playback. Changes save automatically.
                </span>
              </div>

              {banners.length === 0 ? (
                <div className="py-12 text-center text-[#64748B] text-xs bg-[#0F1521] rounded-[12px] border border-dashed border-[#2A354D]">
                  No promotional banners configured. Add a new banner above.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {banners.map((item, index) => (
                    <div
                      key={item.id || index}
                      className={`p-4 rounded-[12px] border transition-colors flex flex-col justify-between space-y-3 bg-[#0F1521] ${
                        item.active
                          ? 'border-[#1E293B] hover:border-[#2A354D]'
                          : 'border-[#1E293B]/60 opacity-60'
                      }`}
                    >
                      <div className="flex gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-20 h-20 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold font-mono px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40 flex items-center gap-1">
                                <Hash className="w-3 h-3" />
                                #{index + 1}
                              </span>
                              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                {item.badge || 'PROMOTION'}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1.5 border ${
                                item.active
                                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                  : 'text-[#94A3B8] bg-[#141B2A] border-[#1F2A3F]'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${item.active ? 'bg-emerald-400' : 'bg-[#64748B]'}`} />
                              {item.active ? 'Visible' : 'Hidden'}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-[#F8FAFC] truncate">{item.title || 'Untitled Banner'}</h4>
                          <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">{item.subtitle}</p>
                        </div>
                      </div>

                      {/* Card Footer Controls */}
                      <div className="flex items-center justify-between pt-2.5 border-t border-[#1E293B] text-xs gap-2 flex-wrap">
                        {/* Play Order Selector */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-[#94A3B8]">Order:</span>
                          <select
                            value={index + 1}
                            onChange={(e) => handleReorderBanner(index, Number(e.target.value) - 1)}
                            className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] rounded-lg px-2 py-1 text-xs text-[#60A5FA] font-semibold font-mono outline-none cursor-pointer"
                            title="Change play sequence order (1, 2, 3...)"
                          >
                            {banners.map((_, i) => (
                              <option key={i} value={i + 1} className="bg-[#141B2A] text-[#F8FAFC]">
                                #{i + 1} {i === 0 ? '(First)' : ''}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleMoveBanner(index, 'up')}
                            disabled={index === 0}
                            className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] disabled:opacity-30 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveBanner(index, 'down')}
                            disabled={index === banners.length - 1}
                            className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#CBD5E1] disabled:opacity-30 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Edit, Hide, Delete Actions */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingBanner({ ...item, originalIndex: index, order: index + 1 })}
                            className="px-2.5 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232D44] text-[#CBD5E1] hover:text-[#F8FAFC] border border-[#2A354D] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                            title="Edit Banner Information"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleBannerActive(index)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors border ${
                              item.active
                                ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/30'
                                : 'bg-[#1A2234] text-[#94A3B8] hover:text-[#F8FAFC] border-[#2A354D]'
                            }`}
                            title={item.active ? 'Hide from website' : 'Show on website'}
                          >
                            {item.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{item.active ? 'Hide' : 'Show'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveBanner(index)}
                            className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/40 transition-colors cursor-pointer"
                            title="Delete Banner Permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Edit Banner Modal */}
            <BannerEditModal
              editingBanner={editingBanner}
              setEditingBanner={setEditingBanner}
              banners={banners}
              editImageInputMode={editImageInputMode}
              setEditImageInputMode={setEditImageInputMode}
              editUploading={editUploading}
              handleEditFileUpload={handleEditFileUpload}
              handleOpenAiModal={handleOpenAiModal}
              handleSaveEditedBanner={handleSaveEditedBanner}
            />

            {/* Cloudflare Workers AI Copywriter Modal */}
            <WorkersAiModal
              isOpen={isAiModalOpen}
              onClose={() => setIsAiModalOpen(false)}
              aiTarget={aiTarget}
              aiPrompt={aiPrompt}
              setAiPrompt={setAiPrompt}
              aiLanguage={aiLanguage}
              setAiLanguage={setAiLanguage}
              aiStyle={aiStyle}
              setAiStyle={setAiStyle}
              aiBadge={aiBadge}
              setAiBadge={setAiBadge}
              aiGenerating={aiGenerating}
              aiResult={aiResult}
              handleGenerateAiCopy={handleGenerateAiCopy}
              handleApplyAiCopy={handleApplyAiCopy}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: OUR SERVICES & CATEGORIES (Public Site Services)  */}
        {/* ======================================================== */}
        {activeTab === 'services' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Add New Service Category Card (Collapsible) */}
            {!isNewServiceOpen ? (
              <div className={`${CARD_CLASS} p-4 sm:p-5 flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
                      Add New Public Service Category
                    </h3>
                    <p className="text-xs text-[#94A3B8] hidden sm:block truncate mt-0.5">
                      Add services showcase category with Sinhala translation, icons & interactive sub-services
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40 hidden md:inline-block">
                    {servicesList.length} Active
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsNewServiceOpen(true)}
                    className={PRIMARY_BTN_CLASS}
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Category</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className={`${CARD_CLASS} p-5 sm:p-6 space-y-5 animate-in fade-in duration-150`}>
                <div className="flex items-center justify-between border-b border-[#1E293B] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                      Add New Public Service Category
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40 hidden sm:inline-block">
                      {servicesList.length} Active Categories
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsNewServiceOpen(false)}
                      className={`${SECONDARY_BTN_CLASS} py-1.5 px-3`}
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Collapse</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddServiceCategory} className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Left Column: Titles & Image */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS}>
                            Category Title (English) *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. PC & Laptop Repair"
                            value={newService.title}
                            onChange={(e) => setNewService({ ...newService, title: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>
                            Category Title (Sinhala) *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Sinhala title"
                            value={newService.sinhala}
                            onChange={(e) => setNewService({ ...newService, sinhala: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      {/* Image Selector */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            Category Graphic Visual *
                          </label>
                          <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                            <button
                              type="button"
                              onClick={() => setServiceImageMode('ai')}
                              className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                                serviceImageMode === 'ai'
                                  ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                              }`}
                            >
                              Cloudflare AI
                            </button>
                            <button
                              type="button"
                              onClick={() => setServiceImageMode('file')}
                              className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                                serviceImageMode === 'file'
                                  ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                              }`}
                            >
                              Upload File
                            </button>
                            <button
                              type="button"
                              onClick={() => setServiceImageMode('url')}
                              className={`px-2 py-0.5 rounded-md border cursor-pointer transition-colors ${
                                serviceImageMode === 'url'
                                  ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                              }`}
                            >
                              Paste URL
                            </button>
                          </div>
                        </div>

                        {serviceImageMode === 'ai' && (
                          <div className={`${SUBCARD_CLASS} p-3.5 space-y-2.5`}>
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[#CBD5E1] flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" />
                                Generate 3D Isometric Tech Graphic (FLUX.1 Schnell)
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/40">
                                Free Tier
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder={newService.title ? `3D isometric render of ${newService.title}...` : 'e.g. Modern computer repair workshop...'}
                                value={serviceAiPrompt}
                                onChange={(e) => setServiceAiPrompt(e.target.value)}
                                className={INPUT_CLASS}
                              />
                              <button
                                type="button"
                                onClick={() => handleGenerateServiceAiImage('new')}
                                disabled={aiGeneratingServiceImage || (!serviceAiPrompt.trim() && !newService.title.trim())}
                                className={`${PRIMARY_BTN_CLASS} shrink-0`}
                              >
                                {aiGeneratingServiceImage ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Generating...</span>
                                  </>
                                ) : (
                                  <>
                                    <Palette className="w-3.5 h-3.5" />
                                    <span>Generate Image</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        {serviceImageMode === 'file' && (
                          <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-5 text-center bg-[#0F1521] transition-colors">
                            <input
                              type="file"
                              accept="image/*"
                              disabled={serviceUploading}
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setServiceUploading(true);
                                try {
                                  const res = await uploadToCloudflare(f);
                                  setNewService(prev => ({ ...prev, image: res.url }));
                                  notify.success('Service graphic uploaded to Cloudflare R2!');
                                } catch (err) {
                                  notify.error(err.message || 'Failed to upload');
                                } finally {
                                  setServiceUploading(false);
                                }
                              }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                            />
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              <UploadCloud className={`w-5 h-5 text-[#60A5FA] ${serviceUploading ? 'animate-bounce' : ''}`} />
                              <p className="text-xs font-semibold text-[#F8FAFC]">
                                {serviceUploading ? 'Uploading to Cloudflare R2...' : 'Click or drop service visual here'}
                              </p>
                            </div>
                          </div>
                        )}

                        {serviceImageMode === 'url' && (
                          <input
                            type="url"
                            placeholder="https://pub-xxxx.r2.dev/service-1.jpg or any image URL"
                            value={newService.image}
                            onChange={(e) => setNewService({ ...newService, image: e.target.value })}
                            className={`${INPUT_CLASS} font-mono`}
                          />
                        )}

                        {/* Image Preview Thumbnail */}
                        {newService.image && (
                          <div className={`${SUBCARD_CLASS} p-2.5 flex items-center gap-3`}>
                            <img
                              src={newService.image}
                              alt="Category Visual"
                              className="w-14 h-14 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                                <Check className="w-3 h-3" /> Image Selected
                              </span>
                              <p className="text-[11px] text-[#94A3B8] truncate font-mono mt-0.5">{newService.image}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setNewService({ ...newService, image: '' })}
                              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-400 hover:bg-[#1A2234] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Description & Sub-services */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            Overview Description
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGenerateServiceDescription('new', 'sinhala')}
                            disabled={aiGeneratingServiceDesc || (!newService.title.trim() && !newService.sinhala.trim())}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/40 text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50"
                          >
                            {aiGeneratingServiceDesc ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                <span>Generating...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3" />
                                <span>AI Generate Description</span>
                              </>
                            )}
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Comprehensive repair solutions, troubleshooting, hardware upgrades..."
                          value={newService.description}
                          onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                          className={`${INPUT_CLASS} resize-none leading-relaxed`}
                        />
                      </div>

                      {/* Sub-services Items */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            Sub-Services / Items ({newService.items.length})
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGenerateServiceDescription('new', 'english')}
                            disabled={aiGeneratingServiceDesc || (!newService.title.trim() && !newService.sinhala.trim())}
                            className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Zap className="w-3 h-3" />
                            <span>Suggest Sub-Services</span>
                          </button>
                        </div>

                        <div className="flex gap-2 mb-2">
                          <input
                            type="text"
                            placeholder="e.g. Hardware Diagnostics & Fault Checking"
                            value={newSubInput}
                            onChange={(e) => setNewSubInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddServiceSubItem();
                              }
                            }}
                            className={INPUT_CLASS}
                          />
                          <button
                            type="button"
                            onClick={handleAddServiceSubItem}
                            disabled={!newSubInput.trim()}
                            className={`${SECONDARY_BTN_CLASS} shrink-0 py-1.5`}
                          >
                            + Add Item
                          </button>
                        </div>

                        {/* Chips Container */}
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scrollbar p-2 bg-[#0F1521] rounded-[12px] border border-[#1E293B]">
                          {newService.items.length === 0 ? (
                            <span className="text-[11px] text-[#64748B] italic p-1">
                              No sub-services added yet. Type above or click &ldquo;Suggest Sub-Services&rdquo;.
                            </span>
                          ) : (
                            newService.items.map((item, idx) => {
                              const name = typeof item === 'string' ? item : item.name;
                              return (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A2234] border border-[#2A354D] text-[#CBD5E1] text-[11px] font-medium"
                                >
                                  <Check className="w-3 h-3 text-[#60A5FA] shrink-0" />
                                  <span>{name}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveServiceSubItem(idx)}
                                    className="text-[#94A3B8] hover:text-rose-400 cursor-pointer ml-0.5"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingServices}
                    className={`${PRIMARY_BTN_CLASS} w-full py-2.5`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Service Category to Public Site</span>
                  </button>
                </form>
              </div>
            )}

            {/* Active Service Categories Grid */}
            <div className={`${CARD_CLASS} p-4 sm:p-5 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#60A5FA]" />
                  <h3 className="text-sm font-bold text-[#F8FAFC]">
                    Active Public Services Showcase ({servicesList.length})
                  </h3>
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Displayed on the home page with interactive sub-services popups & WhatsApp inquiry
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {servicesList.map((service, idx) => (
                  <div
                    key={service.id || idx}
                    className={`rounded-[12px] border p-4 flex flex-col justify-between transition-colors space-y-3 bg-[#0F1521] ${
                      service.active !== false
                        ? 'border-[#1E293B] hover:border-[#2A354D]'
                        : 'border-[#1E293B]/60 opacity-60'
                    }`}
                  >
                    {/* Top Row: Thumbnail & Titles */}
                    <div className="flex items-start gap-3">
                      <img
                        src={service.image}
                        alt={service.title}
                        className="w-16 h-16 object-cover rounded-lg border border-[#1F2A3F] shrink-0 bg-[#141B2A]"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=300&q=80';
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3B82F6]/15 text-[#60A5FA] font-semibold border border-[#3B82F6]/40">
                            #{service.order || idx + 1}
                          </span>
                          {service.active !== false ? (
                            <span className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
                              <Eye className="w-3 h-3" /> Visible
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#64748B] flex items-center gap-1">
                              <EyeOff className="w-3 h-3" /> Hidden
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-[#F8FAFC] truncate">
                          {service.title}
                        </h4>
                        <p className="text-[11px] text-[#60A5FA] font-medium truncate mt-0.5">
                          {service.sinhala}
                        </p>
                      </div>
                    </div>

                    {/* Description snippet */}
                    <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {service.description || 'No description provided.'}
                    </p>

                    {/* Sub-services count & chips */}
                    <div className="pt-2.5 border-t border-[#1E293B] space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#94A3B8] font-medium">Sub-Services:</span>
                        <span className="font-mono text-[#60A5FA] font-semibold">
                          {Array.isArray(service.items) ? service.items.length : 0} items
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(service.items) && service.items.slice(0, 3).map((item, iIdx) => {
                          const name = typeof item === 'string' ? item : item.name;
                          return (
                            <span
                              key={iIdx}
                              className="text-[10px] px-2 py-0.5 rounded bg-[#141B2A] text-[#CBD5E1] border border-[#1F2A3F] truncate max-w-[130px]"
                            >
                              {name}
                            </span>
                          );
                        })}
                        {Array.isArray(service.items) && service.items.length > 3 && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#141B2A] text-[#64748B] font-mono border border-[#1F2A3F]">
                            +{service.items.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions Row */}
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#1E293B]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#94A3B8] font-medium">Order:</span>
                        <select
                          value={service.order || idx + 1}
                          onChange={(e) => {
                            const newOrder = Number(e.target.value);
                            const updated = [...servicesList];
                            const currentIdx = idx;
                            const targetIdx = newOrder - 1;
                            const item = updated.splice(currentIdx, 1)[0];
                            updated.splice(targetIdx, 0, item);
                            handleSaveServices(updated);
                          }}
                          className="bg-[#1A2234] text-[#F8FAFC] text-[11px] font-mono px-2 py-0.5 rounded-lg border border-[#2A354D] focus:border-[#3B82F6] outline-none cursor-pointer"
                        >
                          {servicesList.map((_, i) => (
                            <option key={i + 1} value={i + 1} className="bg-[#141B2A]">
                              {i + 1}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleServiceVisibility(service.id)}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            service.active !== false
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                              : 'bg-[#1A2234] text-[#64748B] border-[#2A354D] hover:text-[#CBD5E1]'
                          }`}
                          title={service.active !== false ? 'Hide on public site' : 'Show on public site'}
                        >
                          {service.active !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingService({
                              ...service,
                              items: Array.isArray(service.items) ? service.items : []
                            });
                            setEditServiceAiPrompt(service.title || service.sinhala);
                          }}
                          className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-[#3B82F6] text-[#CBD5E1] hover:text-white border border-[#2A354D] hover:border-[#3B82F6] transition-colors cursor-pointer"
                          title="Edit Service Category"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(service.id)}
                          className="p-1.5 rounded-lg bg-[#1A2234] hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/40 transition-colors cursor-pointer"
                          title="Delete Service Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* EDIT SERVICE CATEGORY MODAL */}
            <ServiceEditModal
              editingService={editingService}
              setEditingService={setEditingService}
              editServiceImageMode={editServiceImageMode}
              setEditServiceImageMode={setEditServiceImageMode}
              editServiceAiPrompt={editServiceAiPrompt}
              setEditServiceAiPrompt={setEditServiceAiPrompt}
              editAiGeneratingServiceImage={editAiGeneratingServiceImage}
              handleGenerateServiceAiImage={handleGenerateServiceAiImage}
              editServiceUploading={editServiceUploading}
              setEditServiceUploading={setEditServiceUploading}
              uploadToCloudflare={uploadToCloudflare}
              notify={notify}
              handleGenerateServiceDescription={handleGenerateServiceDescription}
              editAiGeneratingServiceDesc={editAiGeneratingServiceDesc}
              editSubInput={editSubInput}
              setEditSubInput={setEditSubInput}
              servicesList={servicesList}
              handleUpdateEditingService={handleUpdateEditingService}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: OUR WORKS SHOWCASE (PORTFOLIO GALLERY MANAGEMENT) */}
        {/* ======================================================== */}
        {activeTab === 'our-works' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Add New Work Item Card (Collapsible) */}
            {!isNewWorkOpen ? (
              <div className={`${CARD_CLASS} p-4 sm:p-5 flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#1A2234] border border-[#2A354D] flex items-center justify-center text-[#60A5FA] shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
                      Add New Work Showcase Item
                    </h3>
                    <p className="text-xs text-[#94A3B8] hidden sm:block truncate mt-0.5">
                      Upload portfolio photo, title, short description and publish to homepage cover-flow carousel
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsNewWorkOpen(true)}
                  className={`${PRIMARY_BTN_CLASS} shrink-0`}
                >
                  <Plus className="w-4 h-4" />
                  <span>New Work Item</span>
                </button>
              </div>
            ) : (
              <div className={`${CARD_CLASS} p-5 sm:p-6 space-y-5 animate-in fade-in duration-150`}>
                <div className="flex items-center justify-between border-b border-[#1E293B] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-[#60A5FA]" />
                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                      Add New Showcase Item
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsNewWorkOpen(false)}
                    className={`${SECONDARY_BTN_CLASS} py-1.5 px-3`}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Collapse</span>
                  </button>
                </div>

                <form onSubmit={handleAddWorkItem} className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Left Column: Image Upload & Preview */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                          Work Showcase Photo *
                        </label>
                        <div className="flex items-center gap-1 bg-[#0F1521] p-0.5 rounded-lg border border-[#1E293B] text-[11px]">
                          <button
                            type="button"
                            onClick={() => setWorkImageMode('file')}
                            className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                              workImageMode === 'file'
                                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                                : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                            }`}
                          >
                            Upload File
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkImageMode('url')}
                            className={`px-2.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                              workImageMode === 'url'
                                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA] font-semibold'
                                : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                            }`}
                          >
                            Paste URL
                          </button>
                        </div>
                      </div>

                      {workImageMode === 'file' ? (
                        <div className="relative border border-dashed border-[#2A354D] hover:border-[#3B82F6] rounded-[12px] p-6 text-center bg-[#0F1521] transition-colors">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleWorkFileUpload}
                            disabled={workUploading}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                          />
                          <div className="flex flex-col items-center justify-center gap-2">
                            <UploadCloud className="w-7 h-7 text-[#60A5FA]" />
                            <p className="text-xs font-semibold text-[#F8FAFC]">
                              {workUploading ? 'Uploading / Processing photo...' : 'Click or drop sample photo here'}
                            </p>
                            <p className="text-[11px] text-[#64748B]">Supports JPG, PNG, WebP (Portrait or Landscape)</p>
                          </div>
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={newWork.image}
                          onChange={(e) => setNewWork(prev => ({ ...prev, image: e.target.value }))}
                          placeholder="https://... or /images/services/..."
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      )}

                      {/* Image Preview */}
                      {newWork.image && (
                        <div className={`${SUBCARD_CLASS} p-2.5 flex items-center gap-3`}>
                          <img
                            src={newWork.image}
                            alt="Preview"
                            className="w-16 h-16 object-cover rounded-lg border border-[#1F2A3F] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Image Loaded & Ready
                            </span>
                            <p className="text-[11px] text-[#94A3B8] truncate font-mono mt-0.5">{newWork.image}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column: Title & Small Description */}
                    <div className="space-y-3">
                      <div>
                        <label className={LABEL_CLASS}>
                          Work Title *
                        </label>
                        <input
                          type="text"
                          value={newWork.title}
                          onChange={(e) => setNewWork(prev => ({ ...prev, title: e.target.value }))}
                          className={INPUT_CLASS}
                          placeholder="e.g. Modern Executive ATS Resume"
                          required
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          Small Description *
                        </label>
                        <textarea
                          rows={4}
                          value={newWork.description}
                          onChange={(e) => setNewWork(prev => ({ ...prev, description: e.target.value }))}
                          className={`${INPUT_CLASS} resize-none leading-relaxed`}
                          placeholder="Concise overview of the work sample or project details..."
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#1E293B]">
                    <button
                      type="button"
                      onClick={() => setIsNewWorkOpen(false)}
                      className={SECONDARY_BTN_CLASS}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingWorks || workUploading}
                      className={PRIMARY_BTN_CLASS}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{savingWorks ? 'Saving...' : 'Add & Publish to Our Works'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Works Showcase List & Reorder Section */}
            <div className={`${CARD_CLASS} p-4 sm:p-5 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#60A5FA]" />
                    <span>Showcase Portfolio Items ({worksList.length})</span>
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Display sequence on homepage cover-flow carousel. Use Move Up / Down buttons to rearrange order.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-[#CBD5E1] font-mono bg-[#0F1521] px-2.5 py-1 rounded-lg border border-[#1E293B]">
                    Total: {worksList.length} items
                  </span>
                </div>
              </div>

              {/* Works Items List */}
              {worksList.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-[12px] border border-dashed border-[#2A354D] bg-[#0F1521]">
                  <Layers className="w-10 h-10 text-[#64748B] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#CBD5E1]">No work items found</p>
                  <p className="text-xs text-[#94A3B8] mt-1 max-w-sm mx-auto">
                    Click &ldquo;Reset Defaults&rdquo; to load standard showcase items, or click &ldquo;New Work Item&rdquo; to add your own creations.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleResetDefaultWorks}
                      className={SECONDARY_BTN_CLASS}
                    >
                      Reset Defaults
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsNewWorkOpen(true)}
                      className={PRIMARY_BTN_CLASS}
                    >
                      + Add First Work
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {worksList.map((work, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === worksList.length - 1;

                    return (
                      <div
                        key={work.id || idx}
                        className={`p-3.5 sm:p-4 rounded-[12px] border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0F1521] ${
                          work.active !== false
                            ? 'border-[#1E293B] hover:border-[#2A354D]'
                            : 'border-[#1E293B]/60 opacity-60'
                        }`}
                      >
                        {/* Left: Reorder controls + Thumbnail + Details */}
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          {/* Order Badging & Move Up/Down Buttons */}
                          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveWork(idx, 'up')}
                              disabled={isFirst}
                              title="Move Up"
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isFirst
                                  ? 'bg-[#141B2A] border-[#1F2A3F] text-[#64748B] opacity-40 cursor-not-allowed'
                                  : 'bg-[#1A2234] border-[#2A354D] hover:bg-[#3B82F6] hover:border-[#3B82F6] text-[#CBD5E1] hover:text-white'
                              }`}
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>

                            <span className="text-[10px] font-mono font-semibold text-[#60A5FA] bg-[#3B82F6]/15 border border-[#3B82F6]/40 px-1.5 py-0.5 rounded">
                              #{idx + 1}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleMoveWork(idx, 'down')}
                              disabled={isLast}
                              title="Move Down"
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isLast
                                  ? 'bg-[#141B2A] border-[#1F2A3F] text-[#64748B] opacity-40 cursor-not-allowed'
                                  : 'bg-[#1A2234] border-[#2A354D] hover:bg-[#3B82F6] hover:border-[#3B82F6] text-[#CBD5E1] hover:text-white'
                              }`}
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Image Thumbnail */}
                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-[#1F2A3F] shrink-0 bg-[#141B2A]">
                            <img
                              src={work.image}
                              alt={work.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            {work.active === false && (
                              <div className="absolute inset-0 bg-[#0B0F17]/75 flex items-center justify-center">
                                <span className="text-[9px] font-semibold text-amber-300 bg-[#141B2A] border border-amber-500/30 px-1.5 py-0.5 rounded">
                                  Hidden
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Text Info */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-[#F8FAFC] truncate">
                                {work.title}
                              </h4>
                              {work.active === false && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                  Draft / Hidden
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#94A3B8] line-clamp-2 mt-1 leading-relaxed">
                              {work.description}
                            </p>
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#1E293B] w-full sm:w-auto justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleWorkActive(work.id)}
                            title={work.active !== false ? 'Hide from website' : 'Show on website'}
                            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                              work.active !== false
                                ? 'bg-[#1A2234] border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-[#232D44]'
                                : 'bg-amber-500/15 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                            }`}
                          >
                            {work.active !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingWork({ ...work, originalIndex: idx })}
                            title="Edit Work Details"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#3B82F6] text-[#CBD5E1] hover:text-white border border-[#2A354D] hover:border-[#3B82F6] text-xs font-medium transition-colors cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteWork(work.id)}
                            title="Delete Work Item"
                            className="p-2 rounded-lg bg-[#1A2234] hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-400 border border-[#2A354D] hover:border-rose-500/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Edit Work Modal */}
            <WorkEditModal
              editingWork={editingWork}
              setEditingWork={setEditingWork}
              worksList={worksList}
              editWorkImageMode={editWorkImageMode}
              setEditWorkImageMode={setEditWorkImageMode}
              editWorkUploading={editWorkUploading}
              handleEditWorkFileUpload={handleEditWorkFileUpload}
              handleSaveEditedWork={handleSaveEditedWork}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: SOFTWARE, APPS & WEB PROJECTS PORTFOLIO           */}
        {/* ======================================================== */}
        {activeTab === 'software-projects' && (
          <SettingsProjectsTab onCountChange={setProjectsCount} />
        )}

        {/* ======================================================== */}
        {/* TAB 5: STORAGE SETTINGS (Cloudflare R2, Supabase, Cache) */}
        {/* ======================================================== */}
        {activeTab === 'storage' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className={`${CARD_CLASS} p-5 sm:p-6 space-y-5`}>
              <div className="border-b border-[#1E293B] pb-3.5">
                <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#60A5FA]" />
                  <span>Cloud Storage & Database Infrastructure</span>
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Cloudflare R2 global object storage bucket, Supabase database latency and local client cache management.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Cloudflare R2 Storage Card */}
                <div className={`${SUBCARD_CLASS} p-4 flex flex-col justify-between space-y-3`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
                        <UploadCloud className="w-4 h-4 text-[#60A5FA]" />
                        Cloudflare R2 Object Storage
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                      S3-compatible bucket storing high-resolution product images, repair job attachments, and promotional flyers.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#1E293B]">
                    <span className="text-xs text-[#94A3B8]">Status: Connected</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold">
                      CDN Active
                    </span>
                  </div>
                </div>

                {/* Supabase Cloud Database Card */}
                <div className={`${SUBCARD_CLASS} p-4 flex flex-col justify-between space-y-3`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-400" />
                        Supabase PostgreSQL Database
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                      Real-time database powering inventory items, repair jobs, sales records, customer dues, and system settings.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#1E293B]">
                    <span className="text-xs text-[#94A3B8] font-mono">
                      {pingLatency !== null ? `Latency: ${pingLatency}ms` : 'Status: Ready'}
                    </span>
                    <button
                      type="button"
                      onClick={handleRunDiagnostic}
                      disabled={testingPing}
                      className={`${PRIMARY_BTN_CLASS} py-1.5 px-3`}
                    >
                      {testingPing ? 'Testing...' : 'Test Ping'}
                    </button>
                  </div>
                </div>

                {/* Cloudflare Workers AI Engine Card */}
                <div className={`${SUBCARD_CLASS} p-4 flex flex-col justify-between space-y-3`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                        Cloudflare Workers AI Gateway
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                      Serverless generative AI inference on Meta Llama 3.1 8B, drafting high-converting marketing copy with zero server costs.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#1E293B]">
                    <span className="text-[11px] text-[#94A3B8] font-mono">Free 10K Neurons/Day</span>
                    <button
                      type="button"
                      onClick={() => handleOpenAiModal('new')}
                      className={`${PRIMARY_BTN_CLASS} py-1.5 px-3`}
                    >
                      Open AI Assistant
                    </button>
                  </div>
                </div>

                {/* Client Cache Management Card */}
                <div className={`${SUBCARD_CLASS} p-4 flex flex-col justify-between space-y-3 sm:col-span-2`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-[#60A5FA]" />
                        Browser Cache & Progressive Web App (PWA) Storage
                      </h4>
                      <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                        Unregister old Service Worker versions, flush temporary cache, and reload fresh application state.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if ('serviceWorker' in navigator) {
                          const registrations = await navigator.serviceWorker.getRegistrations();
                          for (let reg of registrations) {
                            await reg.unregister();
                          }
                        }
                        localStorage.clear();
                        sessionStorage.clear();
                        notify.success('Cache cleared! Reloading application...');
                        setTimeout(() => window.location.reload(true), 600);
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-400 hover:bg-rose-600 hover:text-white border border-rose-500/30 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                    >
                      Clear Cache & Hard Reload
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
