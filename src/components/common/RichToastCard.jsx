import toast from 'react-hot-toast';
import { Bell, CheckCircle2, AlertTriangle, AlertCircle, Sparkles, Moon, Users, Globe, X } from 'lucide-react';

const RICH_TONES = {
  info: {
    border: 'border-[#3B82F6]/40',
    iconBg: 'bg-[#3B82F6]/15 text-[#60A5FA]',
    btn: 'bg-[#3B82F6] hover:bg-[#2563EB] text-white',
    Icon: Bell
  },
  emerald: {
    border: 'border-[#22C55E]/40',
    iconBg: 'bg-[#22C55E]/15 text-[#4ADE80]',
    btn: 'bg-[#22C55E] hover:bg-[#16A34A] text-white',
    Icon: CheckCircle2
  },
  error: {
    border: 'border-rose-500/45',
    iconBg: 'bg-rose-500/15 text-rose-400',
    btn: 'bg-rose-600 hover:bg-rose-700 text-white',
    Icon: AlertCircle
  },
  amber: {
    border: 'border-amber-500/40',
    iconBg: 'bg-amber-500/15 text-amber-300',
    btn: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
    Icon: AlertTriangle
  },
  cyan: {
    border: 'border-cyan-500/40',
    iconBg: 'bg-cyan-500/15 text-cyan-300',
    btn: 'bg-cyan-500 hover:bg-cyan-600 text-slate-950',
    Icon: Globe
  },
  pink: {
    border: 'border-pink-500/40',
    iconBg: 'bg-pink-500/15 text-pink-300',
    btn: 'bg-pink-500 hover:bg-pink-600 text-white',
    Icon: Users
  },
  purple: {
    border: 'border-purple-500/40',
    iconBg: 'bg-purple-500/15 text-purple-300',
    btn: 'bg-purple-600 hover:bg-purple-700 text-white',
    Icon: Moon
  },
  milestone: {
    border: 'border-[#22F3D1]/40',
    iconBg: 'bg-[#22F3D1]/15 text-[#22F3D1]',
    btn: 'bg-[#22F3D1] hover:bg-[#14B8A6] text-slate-950',
    Icon: Sparkles
  }
};

export default function RichToastCard({
  toastInstance,
  title,
  message,
  tone = 'info',
  actionLabel = '',
  onAction = null
}) {
  const style = RICH_TONES[tone] || RICH_TONES.info;
  const IconComp = style.Icon;

  return (
    <div
      className={`w-full max-w-sm bg-[#141B2A] border ${style.border} rounded-2xl shadow-2xl p-3.5 text-[#F8FAFC] pointer-events-auto transition-all duration-200 ${
        toastInstance.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
          <IconComp className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xs font-bold text-[#F8FAFC] leading-snug">{title}</h4>
            <button
              type="button"
              onClick={() => toast.dismiss(toastInstance.id)}
              className="text-[#64748B] hover:text-[#F8FAFC] p-0.5 rounded cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {message && (
            <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">{message}</p>
          )}

          {actionLabel && onAction && (
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(toastInstance.id);
                  onAction();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${style.btn}`}
              >
                {actionLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
