import { RefreshCw } from 'lucide-react';
import type { EventInstance } from '../types/calendar';
import { cn } from '../lib/utils';
import { formatTime, parseDate } from '../lib/dateUtils';

interface Props {
  instance: EventInstance;
  isConflicting: boolean;
  compact?: boolean;
  onClick?: () => void;
}

export default function EventBlock({ instance, isConflicting, compact, onClick }: Props) {
  const s = parseDate(instance.start);
  const e = parseDate(instance.end);
  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative rounded-md px-1.5 py-0.5 text-xs cursor-pointer overflow-hidden border-l-4 transition hover:brightness-110',
        compact ? 'leading-tight' : '',
        isConflicting ? 'ring-2 ring-rose-500 ring-offset-1 ring-offset-slate-900' : ''
      )}
      style={{
        backgroundColor: `${instance.color}22`,
        borderLeftColor: instance.color,
      }}
    >
      <div className="font-medium text-slate-100 truncate">
        {instance.title}
      </div>
      {!compact && (
        <div className="text-slate-300/90">
          {formatTime(s)} – {formatTime(e)}
        </div>
      )}
      {instance.isRecurring && (
        <span className="absolute bottom-0 right-0.5 text-[10px] text-slate-300 opacity-80">
          <RefreshCw size={10} />
        </span>
      )}
      {isConflicting && (
        <span className="absolute top-0 right-0.5 text-[10px] text-rose-400 font-bold">
          ⚠
        </span>
      )}
      {instance.isOverride && (
        <span className="absolute top-0 left-1 text-[9px] text-amber-300">★</span>
      )}
    </div>
  );
}
