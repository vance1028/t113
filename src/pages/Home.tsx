import { useRef, useState } from 'react';
import Toolbar from '../components/Toolbar';
import ParticipantSidebar from '../components/ParticipantSidebar';
import CalendarView from '../components/calendar/CalendarView';
import EventModal from '../components/EventModal';
import FreeSlotModal from '../components/FreeSlotModal';
import { useCalendarStore } from '../store/useCalendarStore';
import type { CalendarEvent } from '../types/calendar';
import {
  downloadJson,
  exportStateToJson,
  importStateFromFile,
} from '../lib/storage';

export default function Home() {
  const { events, participants, setViewDate, importState, resetState } = useCalendarStore();
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [editingInstanceDate, setEditingInstanceDate] = useState<string | undefined>(undefined);
  const [initialStart, setInitialStart] = useState<string | undefined>(undefined);
  const [initialEnd, setInitialEnd] = useState<string | undefined>(undefined);
  const [freeSlotOpen, setFreeSlotOpen] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);

  const openEventEditor = (eventId: string, instanceDate: string) => {
    const ev = events.find((x) => x.id === eventId) ?? null;
    setEditingEvent(ev);
    setEditingInstanceDate(instanceDate);
    setInitialStart(undefined);
    setInitialEnd(undefined);
    setEventModalOpen(true);
  };

  const openEventCreator = (start: string, end: string) => {
    setEditingEvent(null);
    setEditingInstanceDate(undefined);
    setInitialStart(start);
    setInitialEnd(end);
    setEventModalOpen(true);
  };

  const jumpTo = (date: Date) => {
    setViewDate(date);
  };

  const handleExport = () => {
    const json = exportStateToJson({ events, participants, version: 1 });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(json, `solo113-calendar-${stamp}.json`);
  };

  const handleImport = () => {
    importFileRef.current?.click();
  };

  const onImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const loaded = await importStateFromFile(file);
      if (
        confirm(
          `导入 ${loaded.events.length} 个事件和 ${loaded.participants.length} 个参与者？当前数据将被覆盖。`
        )
      ) {
        importState(loaded.events, loaded.participants);
      }
    } catch {
      alert('导入失败：文件格式错误');
    }
  };

  const handleClear = () => {
    if (confirm('确定要清空所有日程和参与者数据吗？此操作不可撤销。')) {
      resetState();
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-900 text-slate-100 overflow-hidden">
      <Toolbar
        onFreeSlot={() => setFreeSlotOpen(true)}
        onExport={handleExport}
        onImport={handleImport}
        onClear={handleClear}
      />
      <div className="flex flex-1 overflow-hidden">
        <ParticipantSidebar onJumpTo={jumpTo} />
        <main className="flex-1 flex flex-col overflow-hidden">
          <CalendarView onEventClick={openEventEditor} onCreateRange={openEventCreator} />
        </main>
      </div>

      <input
        ref={importFileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onImportFileChange}
      />

      <EventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        initialEvent={editingEvent}
        initialStart={initialStart}
        initialEnd={initialEnd}
        instanceDate={editingInstanceDate}
      />

      <FreeSlotModal
        open={freeSlotOpen}
        onClose={() => setFreeSlotOpen(false)}
        onJumpTo={jumpTo}
      />
    </div>
  );
}
