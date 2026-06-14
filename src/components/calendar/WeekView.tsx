import { useMemo, useRef, useState } from 'react';
import type { EventInstance } from '../../types/calendar';
import { useCalendarStore } from '../../store/useCalendarStore';
import { expandEvents } from '../../lib/recurrence';
import { detectConflicts, getConflictingInstanceIds } from '../../lib/conflicts';
import {
  addDays,
  addMinutes,
  diffDays,
  diffMinutes,
  endOfDay,
  formatTime,
  isSameDay,
  parseDate,
  startOfDay,
  startOfWeek,
  toDateTimeString,
  toDateString,
} from '../../lib/dateUtils';
import EventBlock from '../EventBlock';

const HOUR_HEIGHT = 48;
const START_HOUR = 0;
const END_HOUR = 24;
const SNAP_MINUTES = 15;

function snapMinutes(m: number): number {
  return Math.round(m / SNAP_MINUTES) * SNAP_MINUTES;
}

interface Props {
  onEventClick: (eventId: string, instanceDate: string) => void;
  onCreateRange: (start: string, end: string) => void;
}

export default function WeekView({ onEventClick, onCreateRange }: Props) {
  const { viewDate, events } = useCalendarStore();
  const [dragCreate, setDragCreate] = useState<{
    dayIdx: number;
    startMin: number;
    endMin: number;
  } | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const weekStart = startOfWeek(viewDate, 1);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );
  const rangeStart = startOfDay(days[0]);
  const rangeEnd = endOfDay(days[6]);

  const instances = useMemo(
    () => expandEvents(events, rangeStart, rangeEnd),
    [events, rangeStart, rangeEnd]
  );
  const conflicts = useMemo(() => detectConflicts(instances), [instances]);
  const conflictingIds = useMemo(() => getConflictingInstanceIds(conflicts), [conflicts]);

  const byDay = useMemo(() => {
    const m = new Map<number, EventInstance[]>();
    for (let i = 0; i < 7; i++) m.set(i, []);
    for (const inst of instances) {
      const d = parseDate(inst.start);
      const idx = diffDays(d, weekStart);
      if (idx >= 0 && idx < 7) {
        m.get(idx)!.push(inst);
      }
    }
    return m;
  }, [instances, weekStart]);

  const dayMinutesFromEvent = (e: React.MouseEvent, dayIdx: number) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return { dayIdx, minutes: 0 };
    const y = e.clientY - rect.top;
    const minutes = snapMinutes(Math.max(0, Math.min((END_HOUR - START_HOUR) * 60, (y / HOUR_HEIGHT) * 60)));
    return { dayIdx, minutes };
  };

  const onCellMouseDown = (e: React.MouseEvent, dayIdx: number) => {
    if (e.button !== 0) return;
    const { minutes } = dayMinutesFromEvent(e, dayIdx);
    setDragCreate({ dayIdx, startMin: minutes, endMin: minutes + 60 });
  };

  const onMouseMove = (e: React.MouseEvent, dayIdx: number) => {
    if (!dragCreate) return;
    const { minutes } = dayMinutesFromEvent(e, dayIdx);
    const s = Math.min(dragCreate.startMin, minutes);
    const end = Math.max(dragCreate.startMin, minutes);
    setDragCreate({ ...dragCreate, dayIdx, startMin: s, endMin: Math.max(end, s + 15) });
  };

  const onMouseUp = () => {
    if (!dragCreate) return;
    const baseDay = days[dragCreate.dayIdx];
    const start = toDateTimeString(addMinutes(startOfDay(baseDay), dragCreate.startMin));
    const end = toDateTimeString(addMinutes(startOfDay(baseDay), Math.max(dragCreate.endMin, dragCreate.startMin + 15)));
    setDragCreate(null);
    onCreateRange(start, end);
  };

  const today = new Date();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="grid grid-cols-[48px_repeat(7,1fr)] border-b border-slate-700 bg-slate-900">
        <div className="h-10" />
        {days.map((d, i) => {
          const isToday = isSameDay(d, today);
          return (
            <div
              key={i}
              className={`h-10 flex items-center justify-center text-xs ${
                isToday ? 'text-indigo-300 font-semibold' : 'text-slate-300'
              }`}
            >
              <div className="text-center">
                <div>{['一', '二', '三', '四', '五', '六', '日'][i]}</div>
                <div className={isToday ? 'text-indigo-400' : ''}>{d.getDate()}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        ref={gridRef}
        className="grid grid-cols-[48px_repeat(7,1fr)] flex-1 overflow-y-auto relative select-none"
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
          <div key={`label-${i}`} className="text-[10px] text-slate-500 text-right pr-1 pt-0">
            {formatTime(new Date(0, 0, 0, START_HOUR + i, 0))}
          </div>
        ))}
        {days.map((_, dayIdx) => (
          <div
            key={`col-${dayIdx}`}
            className="relative border-l border-slate-800"
            onMouseMove={(e) => onMouseMove(e, dayIdx)}
            style={{ height: (END_HOUR - START_HOUR) * HOUR_HEIGHT }}
          >
            {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
              <div
                key={`hour-${h}`}
                className="absolute left-0 right-0 border-t border-slate-800/70"
                style={{ top: h * HOUR_HEIGHT }}
              />
            ))}
            {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
              <div
                key={`half-${h}`}
                className="absolute left-0 right-0 border-t border-slate-800/40"
                style={{ top: h * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
              />
            ))}
            <div
              className="absolute inset-0"
              onMouseDown={(e) => onCellMouseDown(e, dayIdx)}
            />
            {(byDay.get(dayIdx) ?? []).map((inst) => {
              const s = parseDate(inst.start);
              const e = parseDate(inst.end);
              const topMin = s.getHours() * 60 + s.getMinutes();
              const botMin = e.getHours() * 60 + e.getMinutes();
              const top = (topMin / 60) * HOUR_HEIGHT;
              const height = Math.max(20, ((botMin - topMin) / 60) * HOUR_HEIGHT - 2);
              const key = `${inst.eventId}|${inst.instanceDate}`;
              return (
                <div
                  key={key}
                  className="absolute left-1 right-1"
                  style={{ top, height }}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onEventClick(inst.eventId, inst.instanceDate);
                  }}
                >
                  <EventBlock
                    instance={inst}
                    isConflicting={conflictingIds.has(key)}
                  />
                </div>
              );
            })}
            {dragCreate && dragCreate.dayIdx === dayIdx && (
              <div
                className="absolute left-1 right-1 rounded-md border-2 border-indigo-400 bg-indigo-400/20 pointer-events-none"
                style={{
                  top: (dragCreate.startMin / 60) * HOUR_HEIGHT,
                  height: ((dragCreate.endMin - dragCreate.startMin) / 60) * HOUR_HEIGHT,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
