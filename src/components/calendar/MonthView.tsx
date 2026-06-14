import { useMemo } from 'react';
import type { EventInstance } from '../../types/calendar';
import { useCalendarStore } from '../../store/useCalendarStore';
import { expandEvents } from '../../lib/recurrence';
import { detectConflicts, getConflictingInstanceIds } from '../../lib/conflicts';
import {
  addDays,
  diffDays,
  endOfMonth,
  isSameDay,
  isSameMonth,
  parseDate,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDateString,
} from '../../lib/dateUtils';
import EventBlock from '../EventBlock';

interface Props {
  onEventClick: (eventId: string, instanceDate: string) => void;
  onCreateRange: (start: string, end: string) => void;
}

export default function MonthView({ onEventClick, onCreateRange }: Props) {
  const { viewDate, events } = useCalendarStore();
  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(viewDate);
  const gridStart = startOfWeek(monthStart, 1);
  const gridEnd = addDays(startOfWeek(addDays(monthEnd, 1), 1), 6);

  const rangeStart = startOfDay(gridStart);
  const rangeEnd = startOfDay(addDays(gridEnd, 1));

  const instances = useMemo(
    () => expandEvents(events, rangeStart, rangeEnd),
    [events, rangeStart, rangeEnd]
  );
  const conflicts = useMemo(() => detectConflicts(instances), [instances]);
  const conflictingIds = useMemo(() => getConflictingInstanceIds(conflicts), [conflicts]);

  const cells = useMemo(() => {
    const total = diffDays(gridEnd, gridStart) + 1;
    const arr: Date[] = [];
    for (let i = 0; i < total; i++) arr.push(addDays(gridStart, i));
    return arr;
  }, [gridStart, gridEnd]);

  const byDayKey = useMemo(() => {
    const m = new Map<string, EventInstance[]>();
    for (const inst of instances) {
      const k = toDateString(parseDate(inst.start));
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(inst);
    }
    return m;
  }, [instances]);

  const today = new Date();
  const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-700 bg-slate-900">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="h-10 flex items-center justify-center text-xs text-slate-300">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 grid-rows-6 flex-1 overflow-hidden">
        {cells.map((d, i) => {
          const key = toDateString(d);
          const isCurrentMonth = isSameMonth(d, viewDate);
          const isToday = isSameDay(d, today);
          const list = byDayKey.get(key) ?? [];
          return (
            <div
              key={i}
              onClick={() => {
                const s = `${key}T09:00`;
                const e = `${key}T10:00`;
                onCreateRange(s, e);
              }}
              className={`relative border-t border-l border-slate-800 p-1 overflow-hidden cursor-pointer hover:bg-slate-800/40 transition ${
                isCurrentMonth ? 'bg-slate-900' : 'bg-slate-900/60'
              }`}
            >
              <div
                className={`text-xs mb-1 ${
                  isToday
                    ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-500 text-white font-semibold'
                    : isCurrentMonth
                    ? 'text-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {d.getDate()}
              </div>
              <div className="space-y-1">
                {list.slice(0, 3).map((inst) => {
                  const k = `${inst.eventId}|${inst.instanceDate}`;
                  return (
                    <div
                      key={k}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onEventClick(inst.eventId, inst.instanceDate);
                      }}
                    >
                      <EventBlock
                        instance={inst}
                        isConflicting={conflictingIds.has(k)}
                        compact
                      />
                    </div>
                  );
                })}
                {list.length > 3 && (
                  <div className="text-[11px] text-slate-400 px-1">
                    +{list.length - 3} 更多
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
