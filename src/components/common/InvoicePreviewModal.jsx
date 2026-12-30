import { useRef, useMemo, useState } from 'react';
import { Printer, Download, X, Eye, FileText, Loader2, MessageSquare } from 'lucide-react';
import { generateA4InvoiceHtml, normalizeToInvoiceData, getInvoiceFilename } from '../../services/printService';
import { APP_SYSTEM_NAME } from '../../config/version';
import SendSmsBillModal from './SendSmsBillModal';

export default function InvoicePreviewModal({ 
  isOpen, 
  onClose, 
  invoiceData = null, 
  options = {} 
}) {
  const iframeRef = useRef(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);

  // Normalize data and generate HTML
  const normalized = useMemo(() => {
    if (!invoiceData) return null;
    return normalizeToInvoiceData(invoiceData, options);
  }, [invoiceData, options]);

  const html = useMemo(() => {
    if (!normalized) return '';
    return generateA4InvoiceHtml(normalized);
  }, [normalized]);

  const docFilename = useMemo(() => {
    return normalized ? getInvoiceFilename(normalized) : 'INVOICE _ DESH Digital Hub';
  }, [normalized]);

  if (!isOpen || !normalized) return null;

  // Direct In-Frame Print without leaving the page
  const handlePrint = () => {
    if (!iframeRef.current) return;
    setIsPrinting(true);
    const prevTitle = document.title;
    try {
      document.title = docFilename;
      if (iframeRef.current.contentDocument) {
        iframeRef.current.contentDocument.title = docFilename;
      }
      iframeRef.current.contentWindow?.focus();
      iframeRef.current.contentWindow?.print();
    } catch (e) {
      console.error("In-frame print error:", e);
    } finally {
      setTimeout(() => {
        document.title = prevTitle;
        setIsPrinting(false);
      }, 1200);
    }
  };

  // Direct High-Quality PDF Download matching requested filename pattern
  const handleDownloadPdf = async () => {
    if (!iframeRef.current) return;
    setIsDownloading(true);
    try {
      const iframeDoc = iframeRef.current.contentDocument;
      const sheet = iframeDoc?.querySelector('.a4-sheet') || iframeDoc?.body;
      if (sheet) {
        const [{ default: jsPDF }, { toPng }] = await Promise.all([
          import('jspdf'),
          import('html-to-image')
        ]);
        const imgData = await toPng(sheet, {
          backgroundColor: '#ffffff',
          pixelRatio: 2,
          quality: 0.98
        });

        const doc = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = doc.internal.pageSize.getHeight();

        doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        doc.save(`${docFilename}.pdf`);
        setIsDownloading(false);
        return;
      }
    } catch (err) {
      console.warn("Direct PDF render fallback to browser print dialog:", err);
    }

    // Fallback if canvas rendering fails
    handlePrint();
    setIsDownloading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      
      {/* Modal Dialog Card */}
      <div 
        className="w-full max-w-5xl h-[94vh] max-h-[960px] bg-[#0c1222] border border-blue-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Header Bar */}
        <div className="px-4 py-3 bg-[#0a0f1d] border-b border-slate-800/80 flex items-center justify-between shrink-0 gap-3">
          
          {/* Left: Invoice Title & Meta */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-sky-400 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-xs sm:text-sm text-slate-100 truncate">
                  {normalized.title}
                </span>
                <span className="font-mono text-xs font-bold text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded-md">
                  {normalized.invoiceNo}
                </span>
                <span className="hidden md:inline-block text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                  {normalized.paymentStatus}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                Client: <strong className="text-slate-200">{normalized.customerName}</strong> • {normalized.dateStr}
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Direct Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting}
              className="py-1.5 px-3 sm:px-4 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Print Document directly"
            >
              <Printer className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{isPrinting ? 'Opening Print...' : 'Print Bill'}</span>
            </button>

            {/* Save as PDF (Direct 1-Click PDF Download or browser save) */}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="hidden sm:flex py-1.5 px-3 rounded-xl text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-500/30 transition-colors items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
              title={`Download PDF as "${docFilename}.pdf"`}
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloading ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            {/* Send Bill via SMS (Text.lk) */}
            <button
              type="button"
              onClick={() => setIsSmsModalOpen(true)}
              className="py-1.5 px-3 rounded-xl text-xs font-bold bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Send Bill Summary via Text.lk SMS"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send SMS</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Close Preview (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Content Area: Real A4 Preview Sheet */}
        <div className="flex-1 bg-[#060a14] p-2 sm:p-4 overflow-y-auto flex justify-center items-start custom-scrollbar">
          <div className="w-full max-w-[794px] min-h-[900px] bg-white rounded-lg shadow-2xl overflow-hidden border border-slate-700/60 transition-all flex flex-col">
            <iframe
              ref={iframeRef}
              srcDoc={html}
              title={`Invoice Preview ${normalized.invoiceNo}`}
              className="w-full h-full min-h-[920px] border-none block"
            />
          </div>
        </div>

        {/* Bottom Sub-bar */}
        <div className="px-4 py-2 bg-[#090d19] border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            <span>Exact Standard A4 Single-Page Preview (210mm × 297mm)</span>
          </span>
          <span className="font-mono text-slate-400">
            {APP_SYSTEM_NAME} • Official Electronic Invoice
          </span>
        </div>

      </div>

      <SendSmsBillModal
        isOpen={isSmsModalOpen}
        onClose={() => setIsSmsModalOpen(false)}
        invoiceData={normalized}
        options={options}
      />

    </div>
  );
}
