import { AlertTriangle, Info, X } from 'lucide-react';

type DialogType = 'confirm' | 'alert';
type Tone = 'default' | 'danger' | 'success';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title?: string;
  message?: string;
  type?: DialogType;
  tone?: Tone;
  confirmText?: string;
  cancelText?: string;
}

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  type = 'confirm',
  tone = 'default',
  confirmText,
  cancelText,
}: Props) {
  if (!open) return null;

  const toneStyles: Record<Tone, { ring: string; btn: string; icon: string }> = {
    default: {
      ring: 'ring-slate-700',
      btn: 'bg-indigo-500 hover:bg-indigo-400 text-white',
      icon: 'text-indigo-400',
    },
    danger: {
      ring: 'ring-rose-500/30',
      btn: 'bg-rose-600 hover:bg-rose-500 text-white',
      icon: 'text-rose-400',
    },
    success: {
      ring: 'ring-emerald-500/30',
      btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      icon: 'text-emerald-400',
    },
  };
  const style = toneStyles[tone];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className={`w-full max-w-sm bg-slate-900 border border-slate-700 rounded-xl shadow-2xl ring-1 ${style.ring} overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
      >
        <div className="flex items-start gap-3 p-5">
          <div
            className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-slate-800 ${style.icon}`}
          >
            {tone === 'danger' ? <AlertTriangle size={18} /> : <Info size={18} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                {title ?? (tone === 'danger' ? '确认操作' : '提示')}
              </h3>
              <button
                onClick={onClose}
                className="shrink-0 p-0.5 text-slate-500 hover:text-slate-200 rounded hover:bg-slate-800 transition"
              >
                <X size={16} />
              </button>
            </div>
            {message && (
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed whitespace-pre-line">
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 bg-slate-900/60 border-t border-slate-800">
          {type === 'confirm' && (
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-sm rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            >
              {cancelText ?? '取消'}
            </button>
          )}
          <button
            onClick={() => {
              onConfirm?.();
              onClose();
            }}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition ${style.btn}`}
          >
            {confirmText ?? (type === 'confirm' ? '确认' : '好的')}
          </button>
        </div>
      </div>
    </div>
  );
}
