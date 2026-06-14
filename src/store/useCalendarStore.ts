import { create } from 'zustand';
import type { CalendarEvent, Participant, ViewMode } from '../types/calendar';
import { clearState, loadState, saveState } from '../lib/storage';

interface CalendarState {
  events: CalendarEvent[];
  participants: Participant[];
  viewMode: ViewMode;
  viewDate: Date;
  selectedEventId: string | null;
  selectedInstanceDate: string | null;

  setViewMode: (mode: ViewMode) => void;
  setViewDate: (d: Date) => void;
  navigateViewDate: (delta: number) => void;

  addParticipant: (p: Participant) => void;
  updateParticipant: (p: Participant) => void;
  removeParticipant: (id: string) => void;

  addEvent: (e: CalendarEvent) => void;
  updateEvent: (e: CalendarEvent) => void;
  removeEvent: (id: string) => void;

  selectEventInstance: (eventId: string | null, instanceDate: string | null) => void;

  addException: (eventId: string, date: string) => void;
  addOverride: (
    eventId: string,
    originalDate: string,
    start: string,
    end: string
  ) => void;
  removeOverride: (eventId: string, originalDate: string) => void;

  importState: (events: CalendarEvent[], participants: Participant[]) => void;
  resetState: () => void;
}

const persisted = loadState();

export const useCalendarStore = create<CalendarState>((set, get) => ({
  events: persisted.events,
  participants: persisted.participants,
  viewMode: 'week',
  viewDate: new Date(),
  selectedEventId: null,
  selectedInstanceDate: null,

  setViewMode: (mode) => {
    set({ viewMode: mode });
  },
  setViewDate: (d) => set({ viewDate: d }),
  navigateViewDate: (delta) => {
    const { viewDate, viewMode } = get();
    const d = new Date(viewDate);
    if (viewMode === 'week') {
      d.setDate(d.getDate() + delta * 7);
    } else {
      d.setMonth(d.getMonth() + delta);
    }
    set({ viewDate: d });
  },

  addParticipant: (p) => {
    set((s) => {
      const next = { participants: [...s.participants, p] };
      saveState({ events: s.events, participants: next.participants, version: 1 });
      return next;
    });
  },
  updateParticipant: (p) => {
    set((s) => {
      const next = {
        participants: s.participants.map((x) => (x.id === p.id ? p : x)),
      };
      saveState({ events: s.events, participants: next.participants, version: 1 });
      return next;
    });
  },
  removeParticipant: (id) => {
    set((s) => {
      const next = {
        participants: s.participants.filter((x) => x.id !== id),
        events: s.events.map((e) => ({
          ...e,
          participantIds: e.participantIds.filter((pid) => pid !== id),
        })),
      };
      saveState({ events: next.events, participants: next.participants, version: 1 });
      return next;
    });
  },

  addEvent: (e) => {
    set((s) => {
      const next = { events: [...s.events, e] };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },
  updateEvent: (e) => {
    set((s) => {
      const next = {
        events: s.events.map((x) => (x.id === e.id ? e : x)),
      };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },
  removeEvent: (id) => {
    set((s) => {
      const next = { events: s.events.filter((x) => x.id !== id) };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },

  selectEventInstance: (eventId, instanceDate) =>
    set({ selectedEventId: eventId, selectedInstanceDate: instanceDate }),

  addException: (eventId, date) => {
    set((s) => {
      const next = {
        events: s.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                exceptions: [...(e.exceptions ?? []).filter((x) => x.date !== date), { date }],
              }
            : e
        ),
      };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },
  addOverride: (eventId, originalDate, start, end) => {
    set((s) => {
      const next = {
        events: s.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                overrides: [
                  ...(e.overrides ?? []).filter((o) => o.originalDate !== originalDate),
                  { originalDate, start, end },
                ],
              }
            : e
        ),
      };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },
  removeOverride: (eventId, originalDate) => {
    set((s) => {
      const next = {
        events: s.events.map((e) =>
          e.id === eventId
            ? { ...e, overrides: (e.overrides ?? []).filter((o) => o.originalDate !== originalDate) }
            : e
        ),
      };
      saveState({ events: next.events, participants: s.participants, version: 1 });
      return next;
    });
  },

  importState: (events, participants) => {
    set({ events, participants });
    saveState({ events, participants, version: 1 });
  },
  resetState: () => {
    clearState();
    const fresh = loadState();
    set({ events: fresh.events, participants: fresh.participants });
  },
}));
