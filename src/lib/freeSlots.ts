import type { CalendarEvent, TimeSlot } from '../types/calendar';
import { expandEvents } from './recurrence';
import { addMinutes, diffMinutes, parseDate, toDateTimeString } from './dateUtils';

interface RawSlot {
  start: number;
  end: number;
}

function mergeSlots(slots: RawSlot[]): RawSlot[] {
  if (slots.length === 0) return [];
  const sorted = slots.slice().sort((a, b) => a.start - b.start);
  const merged: RawSlot[] = [{ start: sorted[0].start, end: sorted[0].end }];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const cur = sorted[i];
    if (cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end);
    } else {
      merged.push({ start: cur.start, end: cur.end });
    }
  }
  return merged;
}

export function findFreeSlots(
  events: CalendarEvent[],
  participantIds: string[],
  rangeStart: Date,
  rangeEnd: Date,
  durationMinutes: number
): TimeSlot[] {
  if (participantIds.length === 0 || durationMinutes <= 0) return [];

  const rangeStartMs = rangeStart.getTime();
  const rangeEndMs = rangeEnd.getTime();
  if (rangeEndMs <= rangeStartMs) return [];

  const relevantEvents = events.filter((e) =>
    e.participantIds.some((pid) => participantIds.includes(pid))
  );
  const allInstances = expandEvents(relevantEvents, rangeStart, rangeEnd);

  const busySlots: RawSlot[] = [];
  for (const inst of allInstances) {
    if (!inst.participantIds.some((pid) => participantIds.includes(pid))) continue;
    const s = parseDate(inst.start).getTime();
    const e = parseDate(inst.end).getTime();
    const clampedS = Math.max(s, rangeStartMs);
    const clampedE = Math.min(e, rangeEndMs);
    if (clampedE > clampedS) {
      busySlots.push({ start: clampedS, end: clampedE });
    }
  }

  const merged = mergeSlots(busySlots);
  const results: TimeSlot[] = [];
  let cursor = rangeStartMs;
  const durationMs = durationMinutes * 60 * 1000;

  for (const slot of merged) {
    if (cursor < slot.start) {
      const gapEnd = slot.start;
      if (gapEnd - cursor >= durationMs) {
        results.push({
          start: toDateTimeString(new Date(cursor)),
          end: toDateTimeString(new Date(gapEnd)),
          durationMinutes: Math.round((gapEnd - cursor) / 60000),
        });
      }
    }
    cursor = Math.max(cursor, slot.end);
  }
  if (cursor < rangeEndMs) {
    if (rangeEndMs - cursor >= durationMs) {
      results.push({
        start: toDateTimeString(new Date(cursor)),
        end: toDateTimeString(new Date(rangeEndMs)),
        durationMinutes: Math.round((rangeEndMs - cursor) / 60000),
      });
    }
  }

  return results;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分钟`;
}
