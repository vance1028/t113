import { ChevronLeft, ChevronRight, CalendarDays, CalendarClock } from 'lucide-react';
import { useCalendarStore } from '../store/useCalendarStore';
import { cn } from '../lib/utils';

interface Props {
  onFreeSlot: () => void;
  onExport: () => void;
  onImport: () => void;
  onClear: () => void;
}

export default function Toolbar({ onFreeSlot, onExport, onImport, onClear }: Props) {
  const { viewMode, viewDate, setViewMode, navigateViewDate, setViewDate } = useCalendarStore();

  const title =
    viewMode === 'week'
      ? `${viewDate.getFullYear()}年 ${viewDate.getMonth() + 1}月 (第${Math.ceil(
          (viewDate.getDate() + new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay()) / 7
        )}周)`
      : `${viewDate.getFullYear()}年 ${viewDate.getMonth() + 1}月`;

  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-700">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold text-slate-100 tracking-wide">团队日程协调</h1>
        <div className="flex items-center gap-1 bg-slate-800 rounded-md p-0.5">
          <button
            onClick={() => setViewMode('week')}
            className={cn(
              'px-2.5 py-1 text-xs rounded flex items-center gap-1 transition',
              viewMode === 'week'
                ? 'bg-indigo-500 text-white'
                : 'text-slate-300 hover:text-white'
            )}
          >
            <CalendarDays size={14} />
            周视图
          </button>
          <button
            onClick={() => setViewMode('month')}
            className={cn(
              'px-2.5 py-1 text-xs rounded flex items-center gap-1 transition',
              viewMode === 'month'
                ? 'bg-indigo-500 text-white'
                : 'text-slate-300 hover:text-white'
            )}
          >
            <CalendarClock size={14} />
            月视图
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => navigateViewDate(-1)}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          onClick={() => setViewDate(new Date())}
          className="px-3 py-1 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          今天
        </button>
        <button
          onClick={() => navigateViewDate(1)}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition"
        >
          <ChevronRight size={18} />
        </button>
        <div className="ml-3 text-sm text-slate-200 tabular-nums min-w-[180px] text-center">
          {title}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onFreeSlot}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          找空闲
        </button>
        <button
          onClick={onImport}
          className="px-3 py-1.5 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          导入
        </button>
        <button
          onClick={onExport}
          className="px-3 py-1.5 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          导出
        </button>
        <button
          onClick={onClear}
          className="px-3 py-1.5 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition"
        >
          清空
        </button>
      </div>
    </div>
  );
}
