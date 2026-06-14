import { useEffect, useMemo, useState } from 'react';
import { X, ChevronRight } from 'lucide-react';
import type { TimeSlot } from '../types/calendar';
import { useCalendarStore } from '../store/useCalendarStore';
import { findFreeSlots, formatDuration } from '../lib/freeSlots';
import { parseDate, toDateString } from '../lib/dateUtils';
import { formatDateTimeRange } from '../lib/dateUtils';

interface Props {
  open: boolean;
  onClose: () => void;
  onJumpTo: (date: Date) => void;
}

function pad2(n: number) {
  return n < 10 ? `0${n}` : String(n);
}
function defaultRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now);
  start.setHours(9, 0, 0, 0);
  const end = new Date(now);
  end.setDate(end.getDate() + 7);
  end.setHours(18, 0, 0, 0);
  const toDt = (d: Date) =>
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return { start: toDt(start), end: toDt(end) };
}

export default function FreeSlotModal({ open, onClose, onJumpTo }: Props) {
  const { events, participants } = useCalendarStore();
  const defaultRange_ = useMemo(defaultRange, []);
  const [start, setStart] = useState(defaultRange_.start);
  const [end, setEnd] = useState(defaultRange_.end);
  const [duration, setDuration] = useState(60);
  const [selectedPids, setSelectedPids] = useState<string[]>(
    participants.slice(0, 3).map((p) => p.id)
  );

  useEffect(() => {
    if (open && selectedPids.length === 0 && participants.length > 0) {
      setSelectedPids(participants.slice(0, Math.min(3, participants.length)).map((p) => p.id));
    }
  }, [open, participants, selectedPids.length]);

  const results: TimeSlot[] = useMemo(() => {
    if (!start || !end || selectedPids.length === 0) return [];
    try {
      return findFreeSlots(events, selectedPids, parseDate(start), parseDate(end), duration);
    } catch {
      return [];
    }
  }, [events, selectedPids, start, end, duration]);

  if (!open) return null;

  const togglePid = (pid: string) =>
    setSelectedPids((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            查找共同空闲时间
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-100 transition rounded hover:bg-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 border-b border-slate-700">
          <div>
            <div className="text-xs text-slate-400 mb-2">选择参与者（至少 1 人）</div>
            <div className="flex flex-wrap gap-2">
              {participants.map((p) => {
                const checked = selectedPids.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePid(p.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                      checked
                        ? 'text-white border-transparent'
                        : 'text-slate-300 bg-slate-800 border-slate-700 hover:bg-slate-700'
                    }`}
                    style={checked ? { backgroundColor: p.color } : undefined}
                  >
                    {p.name}
                  </button>
                );
              })}
              {participants.length === 0 && (
                <span className="text-xs text-slate-500">请先添加参与者</span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">从</label>
              <input
                type="datetime-local"
                className="w-full bg-slate-800 text-slate-100 rounded-lg px-2 py-1.5 text-sm border border-slate-700 focus:outline-none focus:border-emerald-500"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">到</label>
              <input
                type="datetime-local"
                className="w-full bg-slate-800 text-slate-100 rounded-lg px-2 py-1.5 text-sm border border-slate-700 focus:outline-none focus:border-emerald-500"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">需要时长（分钟）</label>
              <select
                className="w-full bg-slate-800 text-slate-100 rounded-lg px-2 py-1.5 text-sm border border-slate-700 focus:outline-none focus:border-emerald-500"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              >
                {[15, 30, 45, 60, 90, 120, 180, 240].map((m) => (
                  <option key={m} value={m}>
                    {formatDuration(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="text-xs text-slate-400 mb-2">
            找到 <span className="text-emerald-400 font-semibold">{results.length}</span> 段共同空闲
          </div>
          {results.length === 0 ? (
            <div className="text-sm text-slate-500 text-center py-10">
              没有找到满足条件的共同空闲时段 😢
              <div className="text-xs mt-1">试试缩短时长或扩大时间范围</div>
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((slot, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition group"
                >
                  <div>
                    <div className="text-sm text-slate-100 font-medium">
                      {formatDateTimeRange(slot.start, slot.end)}
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">
                      时长 {formatDuration(slot.durationMinutes)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onJumpTo(parseDate(slot.start));
                      onClose();
                    }}
                    className="text-xs px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-1 opacity-80 group-hover:opacity-100"
                  >
                    在日历中查看
                    <ChevronRight size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
