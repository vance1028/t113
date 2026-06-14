import { useMemo, useState } from 'react';
import { Plus, UserPlus, AlertTriangle, Trash2 } from 'lucide-react';
import { useCalendarStore } from '../store/useCalendarStore';
import { expandEvents } from '../lib/recurrence';
import { detectConflicts } from '../lib/conflicts';
import {
  addDays,
  endOfDay,
  formatDateTimeRange,
  parseDate,
  startOfDay,
  startOfWeek,
} from '../lib/dateUtils';
import type { Participant } from '../types/calendar';
import { EVENT_COLORS } from '../lib/storage';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function ParticipantSidebar({
  onJumpTo,
}: {
  onJumpTo: (date: Date) => void;
}) {
  const {
    participants,
    events,
    viewDate,
    addParticipant,
    removeParticipant,
    updateParticipant,
  } = useCalendarStore();
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(EVENT_COLORS[0]);

  const weekStart = startOfWeek(viewDate, 1);
  const weekEnd = endOfDay(addDays(weekStart, 13));

  const instances = useMemo(
    () => expandEvents(events, startOfDay(weekStart), weekEnd),
    [events, weekStart, weekEnd]
  );
  const conflicts = useMemo(() => detectConflicts(instances), [instances]);

  const participantById = useMemo(() => {
    const m = new Map<string, Participant>();
    for (const p of participants) m.set(p.id, p);
    return m;
  }, [participants]);

  const createParticipant = () => {
    if (!newName.trim()) return;
    addParticipant({ id: uid(), name: newName.trim(), color: newColor });
    setNewName('');
    setNewColor(EVENT_COLORS[(EVENT_COLORS.indexOf(newColor) + 1) % EVENT_COLORS.length]);
    setShowAdd(false);
  };

  return (
    <aside className="w-72 border-r border-slate-700 bg-slate-900/60 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
            <UserPlus size={14} />
            参与者
          </h3>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <Plus size={16} />
          </button>
        </div>
        {showAdd && (
          <div className="space-y-2 mb-3 p-2 bg-slate-800 rounded-lg border border-slate-700">
            <input
              type="text"
              placeholder="姓名"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-slate-900 text-slate-100 text-sm rounded px-2 py-1 border border-slate-700 focus:outline-none focus:border-indigo-500"
              onKeyDown={(e) => e.key === 'Enter' && createParticipant()}
            />
            <div className="flex gap-1.5 items-center">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`w-5 h-5 rounded-full border ${
                    newColor === c ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              onClick={createParticipant}
              className="w-full text-xs py-1 rounded bg-indigo-500 hover:bg-indigo-400 text-white transition"
            >
              添加
            </button>
          </div>
        )}
        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
          {participants.map((p) => (
            <div
              key={p.id}
              className="group flex items-center justify-between py-1.5 px-2 rounded hover:bg-slate-800 transition"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-sm text-slate-200">{p.name}</span>
              </div>
              <button
                onClick={() => removeParticipant(p.id)}
                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-400 transition"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          {participants.length === 0 && (
            <div className="text-xs text-slate-500 px-2 py-1">暂无参与者</div>
          )}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-1.5">
          <AlertTriangle size={14} className="text-rose-400" />
          冲突 ({conflicts.length})
        </h3>
        {conflicts.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center">
            两周内没有检测到冲突 ✓
          </div>
        ) : (
          <div className="space-y-2">
            {conflicts.map((c, i) => {
              const [a, b] = c.instances;
              const participant = participantById.get(c.participantId);
              return (
                <div
                  key={i}
                  className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1 cursor-pointer hover:bg-rose-500/20 transition"
                  onClick={() => onJumpTo(parseDate(a.start))}
                >
                  <div className="flex items-center gap-1.5 text-xs">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: participant?.color ?? '#888' }}
                    />
                    <span className="text-rose-300 font-medium">{participant?.name ?? '未知'}</span>
                    <span className="text-slate-500">有时间冲突</span>
                  </div>
                  <div className="text-xs text-slate-300 pl-3">
                    <div className="flex gap-1">
                      <span className="text-slate-500">•</span>
                      <span>{a.title}</span>
                      <span className="text-slate-500">
                        {formatDateTimeRange(a.start, a.end)}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <span className="text-slate-500">•</span>
                      <span>{b.title}</span>
                      <span className="text-slate-500">
                        {formatDateTimeRange(b.start, b.end)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
