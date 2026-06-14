import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CalendarEvent, RecurrenceRule } from '../types/calendar';
import { useCalendarStore } from '../store/useCalendarStore';
import RecurrenceEditor from './RecurrenceEditor';
import { EVENT_COLORS } from '../lib/storage';
import { toDateString, parseDate } from '../lib/dateUtils';

interface Props {
  open: boolean;
  onClose: () => void;
  initialEvent?: CalendarEvent | null;
  initialStart?: string;
  initialEnd?: string;
  instanceDate?: string;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function EventModal({ open, onClose, initialEvent, initialStart, initialEnd, instanceDate }: Props) {
  const { participants, addEvent, updateEvent, removeEvent, addException, addOverride, removeOverride } =
    useCalendarStore();
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [color, setColor] = useState(EVENT_COLORS[0]);
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceRule | undefined>(undefined);
  const [allDay, setAllDay] = useState(false);
  const [editScope, setEditScope] = useState<'all' | 'single'>('all');

  useEffect(() => {
    if (!open) return;
    if (initialEvent) {
      setTitle(initialEvent.title);
      setStart(initialEvent.start);
      setEnd(initialEvent.end);
      setColor(initialEvent.color);
      setParticipantIds(initialEvent.participantIds);
      setNotes(initialEvent.notes ?? '');
      setRecurrence(initialEvent.recurrence);
      setAllDay(initialEvent.allDay);
      setEditScope(initialEvent.recurrence && instanceDate ? 'single' : 'all');
    } else {
      setTitle('');
      setStart(initialStart ?? '');
      setEnd(initialEnd ?? '');
      setColor(EVENT_COLORS[0]);
      setParticipantIds(participants.slice(0, 1).map((p) => p.id));
      setNotes('');
      setRecurrence(undefined);
      setAllDay(false);
      setEditScope('all');
    }
  }, [open, initialEvent, initialStart, initialEnd, instanceDate, participants]);

  if (!open) return null;

  const toggleParticipant = (pid: string) => {
    setParticipantIds((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
    );
  };

  const handleSave = () => {
    if (!title.trim() || !start || !end) return;
    const isEditing = !!initialEvent;
    const isRecurring = !!initialEvent?.recurrence;

    if (isEditing && isRecurring && instanceDate && editScope === 'single') {
      addOverride(initialEvent!.id, instanceDate, start, end);
      onClose();
      return;
    }

    const ev: CalendarEvent = {
      id: initialEvent?.id ?? uid(),
      title: title.trim(),
      color,
      participantIds,
      start,
      end,
      allDay,
      notes: notes.trim() || undefined,
      recurrence,
      exceptions: initialEvent?.exceptions,
      overrides: initialEvent?.overrides,
    };
    if (isEditing) {
      updateEvent(ev);
    } else {
      addEvent(ev);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!initialEvent) return;
    if (initialEvent.recurrence && instanceDate) {
      if (editScope === 'single') {
        addException(initialEvent.id, instanceDate);
        const existingOverride = initialEvent.overrides?.find(
          (o) => o.originalDate === instanceDate
        );
        if (existingOverride) removeOverride(initialEvent.id, instanceDate);
      } else {
        removeEvent(initialEvent.id);
      }
    } else {
      removeEvent(initialEvent.id);
    }
    onClose();
  };

  const startDate = start ? toDateString(parseDate(start)) : '';
  const isOverride =
    !!initialEvent?.overrides?.some((o) => o.originalDate === instanceDate) ||
    !!initialEvent?.exceptions?.some((e) => e.date === instanceDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-slate-100">
            {initialEvent ? '编辑事件' : '新建事件'}
          </h2>
          <button
            className="p-1 text-slate-400 hover:text-slate-100 transition rounded hover:bg-slate-700"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {initialEvent?.recurrence && instanceDate && (
            <div className="flex gap-2 p-2 bg-slate-800 rounded-lg">
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="radio"
                  className="accent-indigo-500"
                  checked={editScope === 'all'}
                  onChange={() => setEditScope('all')}
                />
                修改全部
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="radio"
                  className="accent-indigo-500"
                  checked={editScope === 'single'}
                  onChange={() => setEditScope('single')}
                />
                仅此次 ({instanceDate})
                {isOverride && <span className="text-xs text-amber-400">(已单独调整)</span>}
              </label>
            </div>
          )}

          <div>
            <label className="text-xs text-slate-400 mb-1 block">标题</label>
            <input
              type="text"
              placeholder="例如：项目周会"
              className="w-full bg-slate-800 text-slate-100 rounded-lg px-3 py-2 border border-slate-700 focus:outline-none focus:border-indigo-500"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">开始</label>
              <input
                type="datetime-local"
                className="w-full bg-slate-800 text-slate-100 rounded-lg px-3 py-2 border border-slate-700 focus:outline-none focus:border-indigo-500"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">结束</label>
              <input
                type="datetime-local"
                className="w-full bg-slate-800 text-slate-100 rounded-lg px-3 py-2 border border-slate-700 focus:outline-none focus:border-indigo-500"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              className="accent-indigo-500 w-4 h-4"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
            全天事件
          </label>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">颜色</label>
            <div className="flex gap-2 flex-wrap">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    color === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">参与者</label>
            <div className="flex flex-wrap gap-2">
              {participants.map((p) => {
                const checked = participantIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParticipant(p.id)}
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
            </div>
          </div>

          <RecurrenceEditor value={recurrence} onChange={setRecurrence} />

          <div>
            <label className="text-xs text-slate-400 mb-1 block">备注</label>
            <textarea
              className="w-full bg-slate-800 text-slate-100 rounded-lg px-3 py-2 border border-slate-700 focus:outline-none focus:border-indigo-500 h-20 resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-slate-700 bg-slate-900">
          <div>
            {initialEvent && (
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-md text-sm bg-rose-600 hover:bg-rose-500 text-white transition"
              >
                {initialEvent.recurrence && instanceDate && editScope === 'single'
                  ? '删除此次'
                  : '删除'}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-md text-sm bg-slate-700 hover:bg-slate-600 text-slate-200 transition"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 rounded-md text-sm bg-indigo-500 hover:bg-indigo-400 text-white transition font-medium"
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
