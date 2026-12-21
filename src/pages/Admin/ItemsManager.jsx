import { useState, useEffect, useMemo, useCallback } from 'react';
import { categoryService } from '../../services/supabaseService';
import {
  syncCatalogToGoogleSheet,
  isGoogleSheetSyncConfigured,
  getLastGoogleSheetSync,
  META_AI_MODES,
  resolveMetaAiMode
} from '../../services/googleSheetSync';
import { notify } from '../../utils/toast';
import DeleteConfirmModal from '../../components/DeleteConfirmModal';
import {
  Tags,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Download,
  Package,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Search,
  Sparkles,
  Boxes,
  RefreshCw
} from 'lucide-react';

import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  FcPackage,
  FcPrint,
  FcTemplate,
  FcDocument,
  FcRules,
  FcImageFile,
  FcDataBackup,
  FcCommandLine,
  FcSettings
} from 'react-icons/fc';
import { SiGooglesheets } from 'react-icons/si';
import { BsFiletypeCsv, BsFiletypePdf } from 'react-icons/bs';

const ICON_MAP = {
  'Package': FcPackage,
  'Printer': FcPrint,
  'Layers': FcTemplate,
  'FileText': FcDocument,
  'Type': FcRules,
  'Image': FcImageFile,
  'Download': FcDataBackup,
  'Code': FcCommandLine,
  'Settings': FcSettings
};

const AVAILABLE_ICONS = Object.keys(ICON_MAP);

const META_AI_PILL_STYLES = {
  On: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
  Ask: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Off: 'bg-rose-500/15 text-rose-400 border-rose-500/30'
};

function MetaAiPillSelector({ value, onChange, compact = true }) {
  return (
    <div
      className="inline-flex items-center rounded-lg bg-[#0F1521] border border-[#1E293B] p-0.5 gap-0.5 shrink-0"
      title="Meta AI Response: On (Quote Price) | Ask (Custom Quote) | Off (Do Not Quote)"
    >
      {META_AI_MODES.map((mode) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!active) onChange(mode);
            }}
            className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} rounded-md font-semibold border transition-colors cursor-pointer ${
              active
                ? META_AI_PILL_STYLES[mode]
                : 'border-transparent text-[#64748B] hover:text-[#CBD5E1] hover:bg-[#1A2234]'
            }`}
          >
            {mode}
          </button>
        );
      })}
    </div>
  );
}

const INITIAL_CATEGORIES = [
  { category: 'Printing & Scanning', icon: 'Printer', color: 'text-blue-400', items: [
    { id: 'ps-1', name: 'Printout / Photocopy [B/W]', price: 10, qty: 100 },
    { id: 'ps-2', name: 'Printout / Photocopy [Color]', price: 20, qty: 100 },
    { id: 'ps-3', name: 'Scan', price: 20, qty: 0 },
    { id: 'ps-4', name: 'Budget Print', price: 5, qty: 100 },
  ]},
  { category: 'Document Laminating', icon: 'Layers', color: 'text-emerald-400', items: [
    { id: 'lb-1', name: 'Laminating [NIC Size]', price: 50, qty: 50 },
    { id: 'lb-2', name: 'Laminating [A4]', price: 150, qty: 50 },
    { id: 'lb-3', name: 'Laminating [Legal]', price: 200, qty: 30 },
    { id: 'lb-4', name: 'Laminating [A3]', price: 250, qty: 20 },
  ]},
  { category: 'Book Binding', icon: 'FileText', color: 'text-orange-400', items: [
    { id: 'bb-1', name: 'Book Binding [pgs > 20]', price: 200, qty: 25 },
    { id: 'bb-2', name: 'Book Binding [pgs > 50]', price: 300, qty: 25 },
    { id: 'bb-3', name: 'Book Binding [pgs < 100]', price: 400, qty: 25 },
    { id: 'bb-4', name: 'Book Binding - Tape Binding', price: 250, qty: 25 },
  ]},
  { category: 'Type Setting', icon: 'Type', color: 'text-orange-400', items: [
    { id: 'ge-1', name: 'CV [Without Photo]', price: 250, qty: 0 },
    { id: 'ge-2', name: 'CV [With Photo]', price: 350, qty: 0 },
    { id: 'ge-3', name: 'CV [Advanced + ATS]', price: 800, qty: 0 },
    { id: 'ge-4', name: 'Name Tag', price: 120, qty: 50 },
    { id: 'ge-5', name: 'Name Stickers [Color]', price: 100, qty: 50 },
    { id: 'ge-6', name: 'Name Stickers [B/W]', price: 80, qty: 50 },
    { id: 'ge-7', name: 'Book Cover Design', price: 200, qty: 0 },
  ]},
  { category: 'Online Services', icon: 'Package', color: 'text-purple-400', items: [
    { id: 'os-1', name: 'Online App [Per Page]', price: 150, qty: 0 },
    { id: 'os-2', name: 'Campus Application', price: 400, qty: 0 },
    { id: 'os-3', name: 'Email', price: 50, qty: 0 },
    { id: 'os-4', name: 'Vehicle Licence renewal', price: 150, qty: 0 },
  ]},
  { category: 'Downloads & Media', icon: 'Download', color: 'text-yellow-400', items: [
    { id: 'dm-1', name: 'Images', price: 5, qty: 0 },
    { id: 'dm-2', name: 'Mp3 Songs', price: 1, qty: 0 },
    { id: 'dm-3', name: 'Movies', price: 50, qty: 0 },
    { id: 'dm-4', name: 'Video Songs', price: 20, qty: 0 },
    { id: 'dm-5', name: 'Software [1GB]', price: 100, qty: 0 },
    { id: 'dm-6', name: 'Games [1GB]', price: 100, qty: 0 },
    { id: 'dm-7', name: 'Exam Result Sheet', price: 50, qty: 0 },
  ]},
  { category: 'Custom & Utilities', icon: 'Settings', color: 'text-slate-400', items: [
    { id: 'cu-1', name: 'Custom Item', price: 0, qty: 0 },
  ]}
];

export default function ItemsManager() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMigrating, setIsMigrating] = useState(false);
  
  // Catalog Mode ('services' = Expense-based services without per-item cost, 'resale' = empty resale catalog)
  const [catalogMode, setCatalogMode] = useState('services');

  // Selection & Search Filter
  const [selectedCatId, setSelectedCatId] = useState('ALL'); // 'ALL' or specific category id
  const [searchQuery, setSearchQuery] = useState('');

  // Google Sheet Auto-Sync Status (WhatsApp Meta AI Knowledge Source)
  const [sheetSyncStatus, setSheetSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const [lastSheetSync, setLastSheetSync] = useState(() => getLastGoogleSheetSync());

  const triggerSheetSync = async (nextCategories, { manual = false } = {}) => {
    if (!isGoogleSheetSyncConfigured()) {
      if (manual) {
        notify.error('Google Sheet URL not set! Add VITE_GSHEET_SYNC_URL to .env first.');
      }
      return;
    }

    setSheetSyncStatus('syncing');
    try {
      const res = await syncCatalogToGoogleSheet(nextCategories);
      if (res?.ok) {
        setSheetSyncStatus('synced');
        setLastSheetSync(res.syncedAt);
        notify.success(
          manual
            ? `Synced ${res.count} items to Google Sheet!`
            : `Google Sheet auto-synced (${res.count} items)`,
          { id: 'gsheet-sync' }
        );
      }
    } catch (err) {
      console.error('Google Sheet sync failed:', err);
      setSheetSyncStatus('error');
      notify.error('Saved to database, but Google Sheet sync failed.');
    }
  };

  // Item Edit State
  const [editingItem, setEditingItem] = useState(null); // { catId, itemIndex, item }
  const [editingPrice, setEditingPrice] = useState("");
  const [editingCost, setEditingCost] = useState("");
  const [editingQty, setEditingQty] = useState("");
  const [editingName, setEditingName] = useState("");
  const [editingMetaAi, setEditingMetaAi] = useState("Ask");
  const [itemToDelete, setItemToDelete] = useState(null);
  
  // Category CRUD State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("Package");
  
  const [editingCategory, setEditingCategory] = useState(null); // catId
  const [editCatName, setEditCatName] = useState("");
  const [editCatIcon, setEditCatIcon] = useState("");
  
  const [catToDelete, setCatToDelete] = useState(null);

  // New Item State (per category)
  const [newItemMode, setNewItemMode] = useState(null); // catId
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemCost, setNewItemCost] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemMetaAi, setNewItemMetaAi] = useState("Ask");

  const loadCategoriesData = useCallback(async () => {
    const data = await categoryService.getCategories();

    const CATEGORY_ORDER = [
      "Printing & Scanning",
      "Document Laminating",
      "Book Binding",
      "Type Setting",
      "Online Services",
      "Downloads & Media",
      "Custom & Utilities"
    ];

    data.sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined) {
        return a.order - b.order;
      }
      let indexA = CATEGORY_ORDER.indexOf(a.category);
      let indexB = CATEGORY_ORDER.indexOf(b.category);
      if (indexA === -1) indexA = 999;
      if (indexB === -1) indexB = 999;
      return indexA - indexB;
    });

    return data;
  }, []);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadCategoriesData();
      setCategories(data);
    } catch (err) {
      console.error(err);
      notify.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, [loadCategoriesData]);

  useEffect(() => {
    let active = true;
    loadCategoriesData()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        console.error(err);
        if (active) notify.error("Failed to load categories");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadCategoriesData]);

  const handleMigrate = async () => {
    setIsMigrating(true);
    try {
      for (let i = 0; i < INITIAL_CATEGORIES.length; i++) {
        const cat = INITIAL_CATEGORIES[i];
        await categoryService.createCategory({
          category: cat.category,
          icon: cat.icon,
          items: cat.items,
          order: i
        });
      }
      notify.success("Categories initialized successfully!");
      fetchCategories();
    } catch (error) {
      console.error(error);
      notify.error("Initialization failed");
    } finally {
      setIsMigrating(false);
    }
  };

  const handleExportCSV = () => {
    const isResale = catalogMode === 'resale';
    let csvContent = isResale
      ? "data:text/csv;charset=utf-8,Category,Item Name,Buying Cost (Rs),Price (Rs),Qty\n"
      : "data:text/csv;charset=utf-8,Category,Service Name,Price (Rs),Qty\n";

    categories.forEach(cat => {
      (cat.items || [])
        .filter(item => isResale ? item.itemType === 'resale' : item.itemType !== 'resale')
        .forEach(item => {
          const price = item.price !== undefined ? item.price : 0;
          const qty = item.qty !== undefined ? item.qty : 0;
          if (isResale) {
            const cost = item.cost !== undefined ? item.cost : 0;
            csvContent += `"${cat.category}","${item.name}",${cost},${price},${qty}\n`;
          } else {
            csvContent += `"${cat.category}","${item.name}",${price},${qty}\n`;
          }
        });
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `desh_${isResale ? 'resale_items' : 'services_prices'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify.success("CSV Exported successfully!");
  };

  const handleExportPDF = async () => {
    const element = document.getElementById('pdf-export-container');
    if (!element) return;
    try {
      const [{ default: jsPDF }, { toPng }] = await Promise.all([
        import('jspdf'),
        import('html-to-image')
      ]);
      const imgData = await toPng(element, { backgroundColor: '#ffffff', pixelRatio: 2 });
      
      const doc = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = doc.internal.pageSize.getWidth();
      const pdfHeight = doc.internal.pageSize.getHeight();
      
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      doc.save(`desh_services_prices_${new Date().toISOString().split('T')[0]}.pdf`);
      notify.success("PDF Downloaded successfully!");
    } catch (error) {
      console.error(error);
      notify.error("Failed to generate PDF");
    }
  };

  const handleAddNewItem = async (catId) => {
    if (!newItemName.trim()) {
      notify.error("Item name is required");
      return;
    }
    const isResale = catalogMode === 'resale';
    try {
      const categoryDoc = categories.find(c => c.id === catId);
      const newItem = {
        id: `item-${Date.now()}`,
        name: newItemName.trim(),
        price: Number(newItemPrice) || 0,
        cost: isResale ? (Number(newItemCost) || 0) : 0,
        qty: Number(newItemQty) || 0,
        itemType: isResale ? 'resale' : 'service',
        metaAiResponse: newItemMetaAi || 'Ask'
      };
      const newItems = [...(categoryDoc.items || []), newItem];
      await categoryService.updateCategory(catId, { items: newItems });
      
      const nextCategories = categories.map(c => c.id === catId ? { ...c, items: newItems } : c);
      setCategories(nextCategories);
      notify.success(isResale ? "Resale item added successfully!" : "Service added successfully!");
      setNewItemMode(null);
      setNewItemName("");
      setNewItemPrice("");
      setNewItemCost("");
      setNewItemQty("");
      setNewItemMetaAi("Ask");
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to add item");
    }
  };

  const handleEditSave = async (catId) => {
    if (!editingItem) return;
    const isResale = editingItem.item?.itemType === 'resale';
    try {
      const categoryDoc = categories.find(c => c.id === catId);
      const newItems = [...categoryDoc.items];
      newItems[editingItem.itemIndex] = {
        ...newItems[editingItem.itemIndex],
        name: editingName.trim(),
        price: Number(editingPrice) || 0,
        cost: isResale ? (Number(editingCost) || 0) : 0,
        qty: Number(editingQty) || 0,
        itemType: isResale ? 'resale' : 'service',
        metaAiResponse: editingMetaAi
      };

      await categoryService.updateCategory(catId, { items: newItems });
      
      const nextCategories = categories.map(c => c.id === catId ? { ...c, items: newItems } : c);
      setCategories(nextCategories);
      notify.success(isResale ? "Resale item updated successfully!" : "Service updated successfully!");
      setEditingItem(null);
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to update item");
    }
  };

  const handleMetaAiModeChange = async (catId, itemIndex, nextMode) => {
    const categoryDoc = categories.find(c => c.id === catId);
    if (!categoryDoc) return;
    const prevCategories = categories;
    const newItems = [...(categoryDoc.items || [])];
    if (!newItems[itemIndex]) return;

    newItems[itemIndex] = {
      ...newItems[itemIndex],
      metaAiResponse: nextMode
    };

    const nextCategories = categories.map(c => c.id === catId ? { ...c, items: newItems } : c);
    setCategories(nextCategories);

    try {
      await categoryService.updateCategory(catId, { items: newItems });
      notify.success(`Meta AI Response set to "${nextMode}"`, { id: 'meta-ai-toggle' });
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      setCategories(prevCategories);
      notify.error("Failed to update Meta AI Response setting");
    }
  };

  const handleDeleteItem = (catId, itemIndex) => {
    setItemToDelete({ catId, itemIndex });
  };

  const confirmDeleteItem = async () => {
    if (!itemToDelete) return;
    const { catId, itemIndex } = itemToDelete;
    try {
      const categoryDoc = categories.find(c => c.id === catId);
      const newItems = categoryDoc.items.filter((_, idx) => idx !== itemIndex);
      
      await categoryService.updateCategory(catId, { items: newItems });
      const nextCategories = categories.map(c => c.id === catId ? { ...c, items: newItems } : c);
      setCategories(nextCategories);
      notify.success("Item deleted successfully!");
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to delete item");
    } finally {
      setItemToDelete(null);
    }
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) {
      notify.error("Category name is required");
      return;
    }
    try {
      const newOrder = categories.length;
      const newCat = {
        category: newCatName.trim(),
        icon: newCatIcon || 'Package',
        items: [],
        order: newOrder
      };
      const created = await categoryService.createCategory(newCat);
      const nextCategories = [...categories, { id: created.id, ...newCat }];
      setCategories(nextCategories);
      notify.success("Category added successfully!");
      setNewCatName("");
      setIsAddingCategory(false);
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to add category");
    }
  };

  const handleUpdateCategory = async (catId) => {
    if (!editCatName.trim()) return;
    try {
      await categoryService.updateCategory(catId, { category: editCatName.trim(), icon: editCatIcon });
      const nextCategories = categories.map(c => c.id === catId ? { ...c, category: editCatName.trim(), icon: editCatIcon } : c);
      setCategories(nextCategories);
      notify.success("Category updated successfully!");
      setEditingCategory(null);
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to update category");
    }
  };

  const confirmDeleteCategory = async () => {
    if (!catToDelete) return;
    try {
      await categoryService.deleteCategory(catToDelete);
      const nextCategories = categories.filter(c => c.id !== catToDelete);
      setCategories(nextCategories);
      notify.success("Category deleted successfully!");
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to delete category");
    } finally {
      setCatToDelete(null);
    }
  };

  const moveCategory = async (index, direction) => {
    if ((direction === -1 && index === 0) || (direction === 1 && index === categories.length - 1)) return;
    const newCategories = [...categories];
    const temp = newCategories[index];
    newCategories[index] = newCategories[index + direction];
    newCategories[index + direction] = temp;
    
    try {
      await Promise.all(newCategories.map((cat, idx) => {
        cat.order = idx;
        return categoryService.updateCategory(cat.id, { order: idx });
      }));
      setCategories(newCategories);
      triggerSheetSync(newCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to reorder categories");
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;
    const { source, destination } = result;
    if (source.droppableId !== destination.droppableId) return;
    
    const catId = source.droppableId;
    const categoryIndex = categories.findIndex(c => c.id === catId);
    if (categoryIndex === -1) return;
    
    const categoryDoc = categories[categoryIndex];
    const allItems = Array.from(categoryDoc.items || []);
    const isResaleMode = catalogMode === 'resale';
    const matchingIndices = allItems
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => (isResaleMode ? item.itemType === 'resale' : item.itemType !== 'resale'))
      .map(({ idx }) => idx);

    const origSrcIdx = matchingIndices[source.index];
    const origDestIdx = matchingIndices[destination.index];
    if (origSrcIdx === undefined || origDestIdx === undefined) return;

    const newItems = [...allItems];
    const [movedItem] = newItems.splice(origSrcIdx, 1);
    newItems.splice(origDestIdx, 0, movedItem);
    
    const nextCategories = categories.map(c => c.id === catId ? { ...c, items: newItems } : c);
    setCategories(nextCategories);
    
    try {
      await categoryService.updateCategory(catId, { items: newItems });
      triggerSheetSync(nextCategories);
    } catch (error) {
      console.error(error);
      notify.error("Failed to save reordered items");
    }
  };

  // Metrics
  const servicesItemsCount = useMemo(() => {
    return categories.reduce((sum, cat) => sum + ((cat.items || []).filter(i => i.itemType !== 'resale').length), 0);
  }, [categories]);

  const resaleItemsCount = useMemo(() => {
    return categories.reduce((sum, cat) => sum + ((cat.items || []).filter(i => i.itemType === 'resale').length), 0);
  }, [categories]);

  const totalItemsCount = catalogMode === 'resale' ? resaleItemsCount : servicesItemsCount;

  // Filter Categories by catalogMode, selection and search query
  const displayedCategories = useMemo(() => {
    const isResaleMode = catalogMode === 'resale';
    return categories.filter(cat => {
      if (selectedCatId !== 'ALL' && cat.id !== selectedCatId) return false;
      return true;
    }).map(cat => {
      // Preserve original index on each item so edit/delete operate on exact array indices
      const modeItems = (cat.items || [])
        .map((item, origIdx) => ({ ...item, _origIndex: origIdx }))
        .filter(item => isResaleMode ? item.itemType === 'resale' : item.itemType !== 'resale');

      if (!searchQuery.trim()) return { ...cat, items: modeItems };
      const q = searchQuery.toLowerCase().trim();
      const filteredItems = modeItems.filter(item =>
        (item.name || '').toLowerCase().includes(q)
      );
      return { ...cat, items: filteredItems };
    }).filter(cat => {
      if (isResaleMode) {
        return (cat.items || []).length > 0;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (cat.category || '').toLowerCase().includes(q) || (cat.items || []).length > 0;
    });
  }, [categories, catalogMode, selectedCatId, searchQuery]);

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#0B0F17]">
        <div className="animate-spin w-8 h-8 border-2 border-[#3B82F6] border-t-transparent rounded-full"></div>
        <p className="text-xs text-[#94A3B8] font-semibold uppercase tracking-wider">Loading Products & Catalog...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col space-y-3.5 overflow-hidden bg-[#0B0F17] text-[#CBD5E1]">

      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[#141B2A] border border-[#1F2A3F] flex items-center justify-center text-[#60A5FA] shrink-0">
            <Tags className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
                {catalogMode === 'resale' ? 'Resale Items' : 'Services Catalog'}
              </h1>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                {totalItemsCount} Items
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {catalogMode === 'resale'
                ? 'Physical resale inventory with buying cost tracking'
                : `${categories.length} Categories • Expense-Based Model (No per-service cost)`}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.length === 0 && (
            <button
              type="button"
              onClick={handleMigrate}
              disabled={isMigrating}
              className="px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] text-xs font-medium transition-colors duration-150 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Initialize Default Catalog"
            >
              <Download className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => triggerSheetSync(categories, { manual: true })}
            disabled={sheetSyncStatus === 'syncing' || loading}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors duration-150 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              sheetSyncStatus === 'error'
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25'
                : sheetSyncStatus === 'synced' || (isGoogleSheetSyncConfigured() && lastSheetSync)
                  ? 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30 hover:bg-[#22C55E]/25'
                  : 'bg-[#1A2234] hover:bg-[#232D44] border-[#2A354D] text-[#F8FAFC]'
            }`}
            title={
              isGoogleSheetSyncConfigured()
                ? (lastSheetSync ? `Sync with Meta AI Google Sheet (Last synced: ${lastSheetSync})` : 'Sync prices to Google Sheet')
                : 'Configure VITE_GSHEET_SYNC_URL in .env to enable Google Sheet auto-sync'
            }
          >
            {sheetSyncStatus === 'syncing' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <SiGooglesheets className="w-3.5 h-3.5 text-[#34A853]" />
            )}
            <span>{sheetSyncStatus === 'syncing' ? 'Syncing' : 'Sync'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#F8FAFC] text-xs font-medium transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            title="Export CSV"
          >
            <BsFiletypeCsv className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-medium transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            title="Export PDF Price Sheet"
          >
            <BsFiletypePdf className="w-3.5 h-3.5 text-rose-400" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddingCategory(true)}
            className="px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            title="Add Category"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Filter & Mode Toolbar */}
      <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
        {/* Left: Services / Resale Items Mode Toggle */}
        <div className="inline-flex items-center bg-[#0F1521] border border-[#1E293B] p-1 rounded-lg gap-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setCatalogMode('services');
              setEditingItem(null);
              setNewItemMode(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
              catalogMode === 'services'
                ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <span>Services</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              catalogMode === 'services'
                ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                : 'bg-[#0F1521] text-[#64748B]'
            }`}>
              {servicesItemsCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCatalogMode('resale');
              setEditingItem(null);
              setNewItemMode(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
              catalogMode === 'resale'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-[#1A2234] border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <span>Resale Items</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              catalogMode === 'resale'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-[#0F1521] text-[#64748B]'
            }`}>
              {resaleItemsCount}
            </span>
          </button>
        </div>

        {/* Right: Search Box */}
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search service / item name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] rounded-lg pl-9 pr-8 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors duration-150"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split Layout: Category Sidebar + Right Items Container */}
      <div className="flex-1 flex flex-col md:flex-row gap-3.5 min-h-0 overflow-hidden">

        {/* Left: Category Selector & Reordering Sidebar */}
        <div className="w-full md:w-72 shrink-0 bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden flex flex-col max-h-52 md:max-h-none">

          <div className="px-3.5 py-2.5 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Categories</span>
            <span className="text-[10px] font-mono font-semibold text-[#60A5FA] bg-[#3B82F6]/15 px-2 py-0.5 rounded-full border border-[#3B82F6]/30">
              {categories.length} Total
            </span>
          </div>

          <div className="p-2.5 flex flex-col gap-1.5 flex-1 overflow-y-auto custom-scrollbar">
            {/* "All Categories" Tab */}
            <button
              type="button"
              onClick={() => setSelectedCatId('ALL')}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-colors duration-150 cursor-pointer text-left shrink-0 ${
                selectedCatId === 'ALL'
                  ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#60A5FA]'
                  : 'bg-[#1A2234] border-[#2A354D] text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-[#232D44]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4" />
                <span>All Categories</span>
              </div>
              <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                selectedCatId === 'ALL'
                  ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                  : 'bg-[#0F1521] text-[#94A3B8]'
              }`}>
                {totalItemsCount}
              </span>
            </button>

            {/* Individual Category Tabs */}
            <div className="space-y-1 flex-1">
              {categories.map((cat, idx) => {
                const IconCmp = ICON_MAP[cat.icon] || FcPackage;
                const isSelected = selectedCatId === cat.id;
                const itemCount = (cat.items || []).filter(i => catalogMode === 'resale' ? i.itemType === 'resale' : i.itemType !== 'resale').length;

                return (
                  <div
                    key={cat.id}
                    className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors duration-150 cursor-pointer border ${
                      isSelected
                        ? 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/50 font-semibold'
                        : 'border-transparent text-[#CBD5E1] hover:bg-[#1A2234] hover:border-[#2A354D] hover:text-[#F8FAFC]'
                    }`}
                    onClick={() => setSelectedCatId(cat.id)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <IconCmp className="w-4 h-4 shrink-0" />
                      <span className="truncate">{cat.category}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                        isSelected
                          ? 'bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/30'
                          : 'bg-[#1A2234] text-[#94A3B8] border-[#2A354D]'
                      }`}>
                        {itemCount}
                      </span>

                      {/* Quick Move Category Controls on Hover */}
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); moveCategory(idx, -1); }}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-25 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); moveCategory(idx, 1); }}
                          disabled={idx === categories.length - 1}
                          className="p-1 rounded hover:bg-[#232D44] text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-25 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Category Button in Sidebar */}
          <div className="p-2.5 border-t border-[#1E293B] bg-[#0F1521]/60 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddingCategory(true)}
              className="w-full py-2 border border-dashed border-[#2A354D] hover:border-[#3B82F6]/50 rounded-lg text-xs font-semibold text-[#94A3B8] hover:text-[#60A5FA] hover:bg-[#3B82F6]/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Category</span>
            </button>
          </div>

        </div>

        {/* Right: Items Management Area (Seamless on #0B0F17 canvas) */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col space-y-3.5">

          {/* Add Category Inline Modal Card */}
          {isAddingCategory && (
            <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden shrink-0">
              <div className="px-4 py-3 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">Create New Category</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] rounded-lg hover:bg-[#1A2234] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    placeholder="Category Name (e.g. Graphic Design, Keyboards, Audio...)"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="flex-1 bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] placeholder:text-[#64748B] text-xs px-3 py-2 rounded-lg focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="px-4 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Category</span>
                  </button>
                </div>

                {/* Icon Selector */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[11px] font-medium text-[#94A3B8] mr-1">Choose Icon:</span>
                  {AVAILABLE_ICONS.map(iconName => {
                    const IconBtn = ICON_MAP[iconName];
                    const isSelected = newCatIcon === iconName;
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setNewCatIcon(iconName)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50'
                            : 'bg-[#1A2234] border-[#2A354D] hover:bg-[#232D44]'
                        }`}
                        title={iconName}
                      >
                        <IconBtn className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Drag & Drop Context for Reordering Items */}
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="space-y-3.5">
              {displayedCategories.length === 0 ? (
                catalogMode === 'resale' && !searchQuery.trim() ? (
                  <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-[12px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                      <Package className="w-6 h-6 stroke-[1.75]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#F8FAFC] tracking-tight">Resale Items Catalog is Empty</p>
                      <p className="text-xs text-[#94A3B8] max-w-md mt-1 leading-relaxed">
                        You are currently using the <span className="text-[#4ADE80] font-semibold">Expense-Based True Net Profit Model</span> with Services only.
                        Physical resale products (with per-item Buying Cost) can be added later when you start reselling hardware or accessories.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] py-16 px-6 text-center flex flex-col items-center justify-center gap-2">
                    <Tags className="w-9 h-9 text-[#64748B] stroke-[1.5]" />
                    <p className="text-sm font-semibold text-[#F8FAFC]">No products or categories match your query</p>
                    <p className="text-xs text-[#64748B]">Clear your search or choose another category.</p>
                  </div>
                )
              ) : (
                displayedCategories.map((cat) => {
                  const IconCmp = ICON_MAP[cat.icon] || FcPackage;
                  const isCatEditing = editingCategory === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="bg-[#141B2A] border border-[#1F2A3F] rounded-[12px] overflow-hidden"
                    >

                      {/* Elevated Category Header */}
                      <div className="px-4 py-3 bg-[#0F1521] border-b border-[#1E293B] flex items-center justify-between flex-wrap gap-2">
                        {isCatEditing ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editCatName}
                              onChange={(e) => setEditCatName(e.target.value)}
                              className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-[#F8FAFC] font-medium text-xs px-3 py-1.5 rounded-lg outline-none flex-1"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateCategory(cat.id)}
                              className="p-1.5 bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 hover:bg-[#22C55E]/25 rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategory(null)}
                              className="p-1.5 bg-[#1A2234] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#232D44] rounded-lg cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 rounded-lg bg-[#1A2234] border border-[#2A354D]">
                                <IconCmp className="w-4 h-4" />
                              </div>
                              <h3 className="text-xs sm:text-sm font-bold text-[#F8FAFC] tracking-tight">
                                {cat.category}
                              </h3>
                              <span className="text-[10px] font-mono font-semibold text-[#94A3B8] bg-[#1A2234] border border-[#2A354D] px-2 py-0.5 rounded-full">
                                {(cat.items || []).length} items
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setNewItemMode(cat.id)}
                                className="px-2.5 py-1.5 bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] border border-[#3B82F6]/30 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Item</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategory(cat.id);
                                  setEditCatName(cat.category);
                                  setEditCatIcon(cat.icon || 'Package');
                                }}
                                className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] rounded-lg transition-colors cursor-pointer"
                                title="Edit Category"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setCatToDelete(cat.id)}
                                className="p-1.5 text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                                title="Delete Category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Items Table Body (Droppable) */}
                      <div>
                        {(cat.items || []).length > 0 && (
                          <div className="hidden sm:flex items-center justify-between px-4 py-2 bg-[#0F1521]/60 border-b border-[#1F2A3F] text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            <span className="pl-7">Service / Product</span>
                            <div className="flex items-center gap-4 pr-16">
                              <span className="w-28 text-center">Meta AI Response</span>
                              <span className="w-20 text-right">Price</span>
                            </div>
                          </div>
                        )}
                        <Droppable droppableId={cat.id}>
                          {(provided) => (
                            <div
                              className="divide-y divide-[#1F2A3F]"
                              {...provided.droppableProps}
                              ref={provided.innerRef}
                            >
                              {(cat.items || []).map((item, idx) => {
                                const origIdx = item._origIndex ?? idx;
                                const isEditing = editingItem?.catId === cat.id && editingItem?.itemIndex === origIdx;
                                const isResaleItem = item.itemType === 'resale';
                                const costVal = isResaleItem ? Number(item.cost || 0) : 0;
                                const priceVal = Number(item.price || 0);
                                const profitVal = Math.max(0, priceVal - costVal);

                                return (
                                  <Draggable
                                    key={item.id || `item-${origIdx}`}
                                    draggableId={item.id || `item-${origIdx}`}
                                    index={idx}
                                  >
                                    {(providedDrag, snapshot) => (
                                      <div
                                        ref={providedDrag.innerRef}
                                        {...providedDrag.draggableProps}
                                        className={`flex items-center justify-between px-3 sm:px-4 py-2.5 transition-colors duration-150 ${
                                          snapshot.isDragging
                                            ? 'bg-[#1A2234] border border-[#3B82F6] rounded-lg z-50'
                                            : 'hover:bg-[#1A2234]/50'
                                        }`}
                                      >

                                        {/* Drag Handle */}
                                        {!isEditing && (
                                          <div
                                            {...providedDrag.dragHandleProps}
                                            className="mr-2.5 text-[#64748B] hover:text-[#CBD5E1] cursor-grab active:cursor-grabbing p-1"
                                            title="Drag to reorder"
                                          >
                                            <GripVertical className="w-4 h-4" />
                                          </div>
                                        )}

                                        {/* Row Content */}
                                        {isEditing ? (
                                          <div className="flex-1 flex flex-wrap items-center gap-2 mr-2">
                                            <input
                                              type="text"
                                              value={editingName}
                                              onChange={(e) => setEditingName(e.target.value)}
                                              placeholder={isResaleItem ? "Item Name" : "Service Name"}
                                              className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#F8FAFC] placeholder:text-[#64748B] px-2.5 py-1.5 rounded-lg outline-none flex-1 min-w-[140px]"
                                            />
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <input
                                                type="number"
                                                value={editingQty}
                                                onChange={(e) => setEditingQty(e.target.value)}
                                                placeholder="Qty"
                                                className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#60A5FA] placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-16 text-right"
                                              />
                                              {isResaleItem && (
                                                <input
                                                  type="number"
                                                  value={editingCost}
                                                  onChange={(e) => setEditingCost(e.target.value)}
                                                  placeholder="Buy Cost"
                                                  className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-rose-400 placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-20 text-right"
                                                />
                                              )}
                                              <input
                                                type="number"
                                                value={editingPrice}
                                                onChange={(e) => setEditingPrice(e.target.value)}
                                                placeholder="Selling Price"
                                                className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#4ADE80] placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-20 text-right"
                                              />
                                              <MetaAiPillSelector
                                                value={editingMetaAi}
                                                onChange={setEditingMetaAi}
                                              />
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pr-3 min-w-0">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="text-xs font-medium text-[#F8FAFC] truncate">
                                                {item.name}
                                              </span>
                                            </div>

                                            {/* Metrics: Meta AI Pill, Qty, (Resale Cost only), Price */}
                                            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                                              {/* Meta AI Response Pill */}
                                              <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] text-[#64748B] font-semibold sm:hidden">Meta AI:</span>
                                                <MetaAiPillSelector
                                                  value={resolveMetaAiMode(item)}
                                                  onChange={(mode) => handleMetaAiModeChange(cat.id, origIdx, mode)}
                                                />
                                              </div>

                                              {/* Qty Pill */}
                                              {item.qty !== undefined && Number(item.qty) > 0 && (
                                                <span className="text-[10px] font-mono font-semibold bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 px-2 py-0.5 rounded-md">
                                                  Qty: {Number(item.qty)}
                                                </span>
                                              )}

                                              {/* Cost Pill (Resale Items Only) */}
                                              {isResaleItem && costVal > 0 && (
                                                <span className="text-[10px] font-mono text-[#94A3B8] bg-[#1A2234] border border-[#2A354D] px-2 py-0.5 rounded-md">
                                                  Cost: <strong className="text-[#CBD5E1]">Rs {costVal.toFixed(2)}</strong>
                                                </span>
                                              )}

                                              {/* Selling Price Pill */}
                                              <span className="text-xs font-mono font-semibold bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 px-2.5 py-0.5 rounded-md min-w-[82px] text-right">
                                                Rs {priceVal.toFixed(2)}
                                              </span>

                                              {/* Margin/Profit Badge (Resale Items Only) */}
                                              {isResaleItem && costVal > 0 && priceVal > costVal && (
                                                <span className="text-[10px] font-mono font-semibold bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30 px-1.5 py-0.5 rounded-md hidden sm:inline-block">
                                                  +Rs {profitVal.toFixed(2)}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        )}

                                        {/* Row Actions */}
                                        <div className="flex items-center gap-1 shrink-0">
                                          {isEditing ? (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => handleEditSave(cat.id)}
                                                className="p-1.5 text-[#4ADE80] hover:bg-[#22C55E]/15 rounded-lg transition-colors cursor-pointer"
                                                title="Save Changes"
                                              >
                                                <Save className="w-3.5 h-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setEditingItem(null)}
                                                className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1A2234] rounded-lg transition-colors cursor-pointer"
                                                title="Cancel"
                                              >
                                                <X className="w-3.5 h-3.5" />
                                              </button>
                                            </>
                                          ) : (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingItem({ catId: cat.id, itemIndex: origIdx, item });
                                                  setEditingName(item.name);
                                                  setEditingPrice(item.price);
                                                  setEditingCost(isResaleItem && item.cost !== undefined ? item.cost : "");
                                                  setEditingQty(item.qty !== undefined ? item.qty : "");
                                                  setEditingMetaAi(resolveMetaAiMode(item));
                                                }}
                                                className="p-1.5 text-[#94A3B8] hover:text-[#60A5FA] hover:bg-[#1A2234] rounded-lg transition-colors cursor-pointer"
                                                title="Edit Item"
                                              >
                                                <Edit2 className="w-3.5 h-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteItem(cat.id, origIdx)}
                                                className="p-1.5 text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                                                title="Delete Item"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </>
                                          )}
                                        </div>

                                      </div>
                                    )}
                                  </Draggable>
                                );
                              })}
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>

                        {/* Inline Add Item Bar */}
                        <div className="px-4 py-2.5 bg-[#0F1521]/40 border-t border-[#1F2A3F]">
                          {newItemMode === cat.id ? (
                            <div className="p-2.5 rounded-lg bg-[#0F1521] border border-[#1E293B] flex flex-col sm:flex-row items-center gap-2">
                              <input
                                type="text"
                                placeholder={catalogMode === 'resale' ? "New Resale Item Name..." : "New Service Name..."}
                                value={newItemName}
                                onChange={(e) => setNewItemName(e.target.value)}
                                className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#F8FAFC] placeholder:text-[#64748B] px-3 py-1.5 rounded-lg outline-none flex-1 w-full sm:w-auto"
                              />
                              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                                <input
                                  type="number"
                                  placeholder="Qty"
                                  value={newItemQty}
                                  onChange={(e) => setNewItemQty(e.target.value)}
                                  className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#60A5FA] placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-16 text-right"
                                />
                                {catalogMode === 'resale' && (
                                  <input
                                    type="number"
                                    placeholder="Cost (Rs)"
                                    value={newItemCost}
                                    onChange={(e) => setNewItemCost(e.target.value)}
                                    className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-rose-400 placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-20 text-right"
                                  />
                                )}
                                <input
                                  type="number"
                                  placeholder="Price (Rs)"
                                  value={newItemPrice}
                                  onChange={(e) => setNewItemPrice(e.target.value)}
                                  className="bg-[#1A2234] border border-[#2A354D] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] text-xs text-[#4ADE80] placeholder:text-[#64748B] font-mono font-semibold px-2 py-1.5 rounded-lg outline-none w-20 text-right"
                                />
                                <MetaAiPillSelector
                                  value={newItemMetaAi}
                                  onChange={setNewItemMetaAi}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddNewItem(cat.id)}
                                  className="px-3 py-1.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold rounded-lg text-xs flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>Save</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setNewItemMode(null)}
                                  className="p-1.5 bg-[#1A2234] hover:bg-[#232D44] border border-[#2A354D] text-[#94A3B8] hover:text-[#F8FAFC] rounded-lg cursor-pointer transition-colors"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setNewItemMode(cat.id)}
                              className="w-full py-2 border border-dashed border-[#2A354D] hover:border-[#3B82F6]/50 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#60A5FA] hover:bg-[#3B82F6]/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add {catalogMode === 'resale' ? 'Resale Item' : 'Service'} to {cat.category}</span>
                            </button>
                          )}
                        </div>

                      </div>

                    </div>
                  );
                })
              )}
            </div>
          </DragDropContext>

        </div>

      </div>

      {/* Delete Item Confirmation Modal */}
      <DeleteConfirmModal 
        isOpen={!!itemToDelete} 
        onClose={() => setItemToDelete(null)} 
        onConfirm={confirmDeleteItem}
        title="Delete Item?"
        message="Are you sure you want to delete this product/service? It will no longer appear on POS."
      />
      
      {/* Delete Category Confirmation Modal */}
      <DeleteConfirmModal 
        isOpen={!!catToDelete} 
        onClose={() => setCatToDelete(null)} 
        onConfirm={confirmDeleteCategory}
        title="Delete Entire Category?"
        message="Are you sure you want to delete this category and all its services? This action cannot be undone."
      />

      {/* Hidden container for PDF export (Exact layout maintained for A4 export) */}
      <div className="absolute top-0 left-0 -z-50 opacity-0 pointer-events-none h-0 w-0 overflow-hidden">
        <div id="pdf-export-container" className="p-6 font-sans" style={{ width: '1200px', height: '1697px', backgroundColor: '#ffffff', color: '#0f172a' }}>
          <div className="text-center mb-6 border-b-2 pb-4" style={{ borderColor: '#10b981' }}>
            <h1 className="text-4xl font-black" style={{ color: '#1e293b' }}>DESH Digital Hub</h1>
            <p className="text-lg font-medium mt-1" style={{ color: '#64748b' }}>Services & Prices List</p>
          </div>
          
          <div className="columns-2 gap-8">
            {categories.map(cat => {
              const IconCmp = ICON_MAP[cat.icon] || FcPackage;
              return (
                <div key={cat.id} className="border rounded-xl overflow-hidden mb-6 break-inside-avoid" style={{ borderColor: '#e2e8f0' }}>
                  <div className="p-3 flex items-center gap-3 border-b" style={{ backgroundColor: '#f1f5f9', borderColor: '#e2e8f0' }}>
                    <IconCmp className="w-6 h-6" />
                    <h2 className="text-xl font-bold" style={{ color: '#1e293b' }}>{cat.category}</h2>
                  </div>
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-sm" style={{ backgroundColor: '#f8fafc', color: '#64748b' }}>
                        <th className="p-3 border-b font-bold" style={{ borderColor: '#e2e8f0' }}>Service Name</th>
                        <th className="p-3 border-b font-bold text-right w-32" style={{ borderColor: '#e2e8f0' }}>Price (Rs)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(cat.items || []).map((item, idx) => (
                        <tr key={idx} className="border-b last:border-none" style={{ borderColor: '#f1f5f9' }}>
                          <td className="p-3 font-semibold" style={{ color: '#334155' }}>{item.name}</td>
                          <td className="p-3 font-bold text-right" style={{ color: '#059669' }}>Rs {item.price !== undefined ? Number(item.price).toFixed(2) : '0.00'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}
