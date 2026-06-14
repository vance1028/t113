import { useMemo, useRef, useState } from 'react';
import type { EventInstance } from '../../types/calendar';
import { useCalendarStore } from '../../store/useCalendarStore';
import { expandEvents } from '../../lib/recurrence';
import { detectConflicts, getConflictingInstanceIds } from '../../lib/conflicts';
import {
  addDays,
  addMinutes,
  diffDays,
  endOfDay,
  formatTime,
  isSameDay,
  parseDate,
  startOfDay,
  startOfWeek,
  toDateTimeString,
} from '../../lib/dateUtils';
import EventBlock from '../EventBlock';

const HOUR_HEIGHT = 48;
const START_HOUR = 0;
const END_HOUR = 24;
const SNAP_MINUTES = 15;
const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;
const TIME_COL_WIDTH = 56;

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
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const daysRef = useRef<HTMLDivElement | null>(null);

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
    const rect = daysRef.current?.getBoundingClientRect();
    if (!rect) return { dayIdx, minutes: 0 };
    const scrollTop = scrollRef.current?.scrollTop ?? 0;
    const y = e.clientY - rect.top + scrollTop;
    const minutes = snapMinutes(
      Math.max(0, Math.min((END_HOUR - START_HOUR) * 60, (y / HOUR_HEIGHT) * 60))
    );
    return { dayIdx, minutes };
  };

  const onCellMouseDown = (e: React.MouseEvent, dayIdx: number) => {
    if (e.button !== 0) return;
    const { minutes } = dayMinutesFromEvent(e, dayIdx);
    setDragCreate({ dayIdx, startMin: minutes, endMin: Math.min(minutes + 60, (END_HOUR - START_HOUR) * 60) });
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
    const end = toDateTimeString(
      addMinutes(startOfDay(baseDay), Math.max(dragCreate.endMin, dragCreate.startMin + 15))
    );
    setDragCreate(null);
    onCreateRange(start, end);
  };

  const today = new Date();
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* 星期头部 */}
      <div
        className="grid shrink-0 border-b border-slate-700 bg-slate-900"
        style={{ gridTemplateColumns: `${TIME_COL_WIDTH}px repeat(7, minmax(0, 1fr))` }}
      >
        <div className="h-12" />
        {days.map((d, i) => {
          const isToday = isSameDay(d, today);
          return (
            <div
              key={i}
              className={`h-12 flex items-center justify-center text-xs ${
                isToday ? 'text-indigo-300 font-semibold' : 'text-slate-300'
              }`}
            >
              <div className="text-center">
                <div className="text-slate-400">{['一', '二', '三', '四', '五', '六', '日'][i]}</div>
                <div
                  className={`text-base mt-0.5 ${
                    isToday
                      ? 'inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-500 text-white'
                      : ''
                  }`}
                >
                  {d.getDate()}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 主体滚动区 */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden select-none"
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <div
          ref={daysRef}
          className="grid relative"
          style={{
            gridTemplateColumns: `${TIME_COL_WIDTH}px repeat(7, minmax(0, 1fr))`,
            height: TOTAL_HEIGHT,
          }}
        >
          {/* 左侧时间刻度列 */}
          <div
            className="relative bg-slate-900 border-r border-slate-800"
            style={{ height: TOTAL_HEIGHT }}
          >
            {hours.map((h) => {
              const labelText = formatTime(new Date(0, 0, 0, h, 0));
              return (
                <div
                  key={`label-${h}`}
                  className="absolute left-0 right-0 text-[11px] text-slate-500 pr-1 text-right tabular-nums"
                  style={{ top: h * HOUR_HEIGHT - 6 }}
                >
                  {labelText}
                </div>
              );
            })}
          </div>

          {/* 每天的列 */}
          {days.map((_, dayIdx) => (
            <div
              key={`col-${dayIdx}`}
              className={`relative border-l border-slate-800 ${
                dayIdx >= 5 ? 'bg-slate-900/40' : ''
              }`}
              style={{ height: TOTAL_HEIGHT }}
              onMouseMove={(e) => onMouseMove(e, dayIdx)}
            >
              {/* 小时横线 */}
              {hours.map((h) => (
                <div
                  key={`hour-${h}`}
                  className="absolute left-0 right-0 border-t border-slate-800/70"
                  style={{ top: h * HOUR_HEIGHT }}
                />
              ))}
              {/* 半小时横线 */}
              {hours.map((h) => (
                <div
                  key={`half-${h}`}
                  className="absolute left-0 right-0 border-t border-slate-800/40"
                  style={{ top: h * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
                />
              ))}
              {/* 透明点击捕获层 */}
              <div
                className="absolute inset-0"
                onMouseDown={(e) => onCellMouseDown(e, dayIdx)}
              />

              {/* 事件块 */}
              {(byDay.get(dayIdx) ?? []).map((inst) => {
                const s = parseDate(inst.start);
                const e = parseDate(inst.end);
                const topMin = s.getHours() * 60 + s.getMinutes();
                const botMin = e.getHours() * 60 + e.getMinutes();
                const top = (topMin / 60) * HOUR_HEIGHT;
                const height = Math.max(22, ((botMin - topMin) / 60) * HOUR_HEIGHT - 2);
                const key = `${inst.eventId}|${inst.instanceDate}`;
                return (
                  <div
                    key={key}
                    className="absolute left-1 right-1 z-10"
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

              {/* 拖拽创建预览 */}
              {dragCreate && dragCreate.dayIdx === dayIdx && (
                <div
                  className="absolute left-1 right-1 rounded-md border-2 border-indigo-400 bg-indigo-400/20 pointer-events-none z-20"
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
    </div>
  );
}
