import type { CalendarEvent, Participant } from '../types/calendar';

const STORAGE_KEY = 'solo113-calendar-data';

export interface PersistedState {
  events: CalendarEvent[];
  participants: Participant[];
  version: number;
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      participants: Array.isArray(parsed.participants) ? parsed.participants : [],
      version: parsed.version ?? 1,
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save calendar state', e);
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear calendar state', e);
  }
}

export function exportStateToJson(state: PersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function downloadJson(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importStateFromFile(file: File): Promise<PersistedState> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const validated: PersistedState = {
    events: Array.isArray(parsed.events) ? parsed.events : [],
    participants: Array.isArray(parsed.participants) ? parsed.participants : [],
    version: parsed.version ?? 1,
  };
  return validated;
}

function defaultState(): PersistedState {
  return {
    events: [],
    participants: defaultParticipants(),
    version: 1,
  };
}

const DEFAULT_PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4', '#8b5cf6'];

function defaultParticipants(): Participant[] {
  return [
    { id: 'p1', name: '张三', color: DEFAULT_PALETTE[0] },
    { id: 'p2', name: '李四', color: DEFAULT_PALETTE[1] },
    { id: 'p3', name: '王五', color: DEFAULT_PALETTE[2] },
    { id: 'p4', name: '赵六', color: DEFAULT_PALETTE[3] },
  ];
}

export const EVENT_COLORS = DEFAULT_PALETTE;
