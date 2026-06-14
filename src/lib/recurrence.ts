import type { CalendarEvent, EventInstance, RecurrenceRule } from '../types/calendar';
import {
  addDays,
  addMonths,
  addYears,
  daysInMonth,
  diffMinutes,
  getNthWeekdayOfMonth,
  MS_PER_DAY,
  parseDate,
  startOfDay,
  toDateString,
  toDateTimeString,
} from './dateUtils';

function buildInstance(
  event: CalendarEvent,
  date: Date,
  durationMin: number,
  overridden: boolean
): EventInstance {
  const dateStr = toDateString(date);
  const override = event.overrides?.find((o) => o.originalDate === dateStr);
  let start: Date;
  let end: Date;
  if (override) {
    start = parseDate(override.start);
    end = parseDate(override.end);
  } else {
    const origStart = parseDate(event.start);
    start = new Date(date);
    start.setHours(origStart.getHours(), origStart.getMinutes(), 0, 0);
    end = new Date(start.getTime() + durationMin * 60 * 1000);
  }
  return {
    eventId: event.id,
    instanceDate: toDateString(start),
    start: toDateTimeString(start),
    end: toDateTimeString(end),
    title: event.title,
    color: event.color,
    participantIds: event.participantIds,
    allDay: event.allDay,
    isRecurring: !!event.recurrence,
    isOverride: !!override || overridden,
    notes: event.notes,
  };
}

function isException(event: CalendarEvent, dateStr: string): boolean {
  return !!event.exceptions?.some((e) => e.date === dateStr);
}

function endsBeforeCount(rule: RecurrenceRule, generatedCount: number): boolean {
  return rule.endType === 'count' && generatedCount >= (rule.count ?? 0);
}

function endsBeforeUntil(rule: RecurrenceRule, candidate: Date): boolean {
  if (rule.endType !== 'until' || !rule.until) return false;
  const until = parseDate(rule.until);
  return candidate.getTime() > until.getTime();
}

function generateDaily(
  event: CalendarEvent,
  rule: RecurrenceRule,
  rangeStart: Date,
  rangeEnd: Date,
  durationMin: number
): EventInstance[] {
  const results: EventInstance[] = [];
  const eventStart = parseDate(event.start);
  const eventStartDay = startOfDay(eventStart);
  let cursor = new Date(eventStartDay);
  const rangeStartDay = startOfDay(rangeStart);
  const rangeEndDay = startOfDay(rangeEnd);
  let count = 0;
  const maxIterations = 10000;
  let i = 0;
  while (i++ < maxIterations) {
    if (endsBeforeCount(rule, count)) break;
    if (endsBeforeUntil(rule, cursor)) break;
    if (cursor.getTime() > rangeEndDay.getTime()) break;
    if (cursor.getTime() >= eventStartDay.getTime()) {
      if (cursor.getTime() >= rangeStartDay.getTime()) {
        const dateStr = toDateString(cursor);
        if (!isException(event, dateStr)) {
          results.push(buildInstance(event, cursor, durationMin, false));
        }
      }
      count++;
    }
    cursor = addDays(cursor, rule.interval);
  }
  return results;
}

function generateWeekly(
  event: CalendarEvent,
  rule: RecurrenceRule,
  rangeStart: Date,
  rangeEnd: Date,
  durationMin: number
): EventInstance[] {
  const results: EventInstance[] = [];
  const weekdays = rule.byWeekday && rule.byWeekday.length > 0
    ? rule.byWeekday.slice().sort()
    : [parseDate(event.start).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6];

  const eventStart = parseDate(event.start);
  const eventStartDay = startOfDay(eventStart);
  const weekStartWeekday = 1;
  let weekCursor = new Date(eventStart);
  weekCursor.setHours(0, 0, 0, 0);
  const currentDay = weekCursor.getDay();
  const mondayOffset = (currentDay - weekStartWeekday + 7) % 7;
  weekCursor.setDate(weekCursor.getDate() - mondayOffset);

  const rangeStartDay = startOfDay(rangeStart);
  const rangeEndDay = startOfDay(rangeEnd);
  let count = 0;
  const maxIterations = 10000;
  let i = 0;

  while (i++ < maxIterations) {
    if (endsBeforeCount(rule, count)) break;
    let addedThisWeek = 0;
    for (const wd of weekdays) {
      if (endsBeforeCount(rule, count)) break;
      const offset = (wd - weekStartWeekday + 7) % 7;
      const candidate = addDays(weekCursor, offset);
      if (candidate.getTime() < eventStartDay.getTime()) continue;
      if (endsBeforeUntil(rule, candidate)) continue;
      if (candidate.getTime() > rangeEndDay.getTime()) continue;
      if (candidate.getTime() >= rangeStartDay.getTime()) {
        const dateStr = toDateString(candidate);
        if (!isException(event, dateStr)) {
          results.push(buildInstance(event, candidate, durationMin, false));
        }
      }
      count++;
      addedThisWeek++;
    }
    weekCursor = addDays(weekCursor, 7 * rule.interval);
    if (weekCursor.getTime() > rangeEndDay.getTime() && count > 0) break;
    if (rule.endType === 'count' && addedThisWeek === 0 && count > 0) {
      break;
    }
  }
  return results;
}

function findMonthlyDay(
  rule: RecurrenceRule,
  year: number,
  month: number,
  fallbackDay: number
): number | null {
  if (rule.byMonthDay) {
    const dayNum = getNthWeekdayOfMonth(year, month, rule.byMonthDay.weekday, rule.byMonthDay.ordinal);
    return dayNum;
  }
  const lastDay = daysInMonth(year, month);
  if (fallbackDay > lastDay) return null;
  return fallbackDay;
}

function generateMonthly(
  event: CalendarEvent,
  rule: RecurrenceRule,
  rangeStart: Date,
  rangeEnd: Date,
  durationMin: number
): EventInstance[] {
  const results: EventInstance[] = [];
  const eventStart = parseDate(event.start);
  const eventStartDay = startOfDay(eventStart);
  const fallbackDay = eventStart.getDate();
  const rangeStartDay = startOfDay(rangeStart);
  const rangeEndDay = startOfDay(rangeEnd);

  let year = eventStart.getFullYear();
  let month = eventStart.getMonth();
  let count = 0;
  const maxIterations = 10000;
  let i = 0;

  while (i++ < maxIterations) {
    if (endsBeforeCount(rule, count)) break;
    const dayNum = findMonthlyDay(rule, year, month, fallbackDay);
    if (dayNum !== null) {
      const candidate = new Date(year, month, dayNum, 0, 0, 0, 0);
      if (candidate.getTime() >= eventStartDay.getTime()) {
        if (endsBeforeUntil(rule, candidate)) {
          break;
        }
        if (candidate.getTime() > rangeEndDay.getTime()) {
          break;
        }
        if (candidate.getTime() >= rangeStartDay.getTime()) {
          const dateStr = toDateString(candidate);
          if (!isException(event, dateStr)) {
            results.push(buildInstance(event, candidate, durationMin, false));
          }
        }
        count++;
      }
    }
    month += rule.interval;
    while (month >= 12) {
      month -= 12;
      year += 1;
    }
    while (month < 0) {
      month += 12;
      year -= 1;
    }
    if (rule.endType === 'until' && rule.until) {
      const untilDate = parseDate(rule.until);
      if (year > untilDate.getFullYear()) break;
      if (year === untilDate.getFullYear() && month > untilDate.getMonth()) break;
    }
  }
  return results;
}

function generateYearly(
  event: CalendarEvent,
  rule: RecurrenceRule,
  rangeStart: Date,
  rangeEnd: Date,
  durationMin: number
): EventInstance[] {
  const results: EventInstance[] = [];
  const eventStart = parseDate(event.start);
  const eventStartDay = startOfDay(eventStart);
  const rangeStartDay = startOfDay(rangeStart);
  const rangeEndDay = startOfDay(rangeEnd);
  let year = eventStart.getFullYear();
  const origMonth = eventStart.getMonth();
  const origDay = eventStart.getDate();
  let count = 0;
  const maxIterations = 10000;
  let i = 0;

  while (i++ < maxIterations) {
    if (endsBeforeCount(rule, count)) break;
    const lastDay = daysInMonth(year, origMonth);
    const day = Math.min(origDay, lastDay);
    const candidate = new Date(year, origMonth, day, 0, 0, 0, 0);
    if (candidate.getTime() >= eventStartDay.getTime()) {
      if (endsBeforeUntil(rule, candidate)) {
        break;
      }
      if (candidate.getTime() > rangeEndDay.getTime()) {
        break;
      }
      if (candidate.getTime() >= rangeStartDay.getTime()) {
        const dateStr = toDateString(candidate);
        if (!isException(event, dateStr)) {
          results.push(buildInstance(event, candidate, durationMin, false));
        }
      }
      count++;
    }
    year += rule.interval;
  }
  return results;
}

export function expandEvent(
  event: CalendarEvent,
  rangeStart: Date,
  rangeEnd: Date
): EventInstance[] {
  const startDate = parseDate(event.start);
  const endDate = parseDate(event.end);
  const durationMin = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 60000));

  if (!event.recurrence) {
    if (
      endDate.getTime() >= rangeStart.getTime() &&
      startDate.getTime() <= rangeEnd.getTime()
    ) {
      return [
        {
          eventId: event.id,
          instanceDate: toDateString(startDate),
          start: event.start,
          end: event.end,
          title: event.title,
          color: event.color,
          participantIds: event.participantIds,
          allDay: event.allDay,
          isRecurring: false,
          isOverride: false,
          notes: event.notes,
        },
      ];
    }
    return [];
  }

  const rule = event.recurrence;
  switch (rule.frequency) {
    case 'daily':
      return generateDaily(event, rule, rangeStart, rangeEnd, durationMin);
    case 'weekly':
      return generateWeekly(event, rule, rangeStart, rangeEnd, durationMin);
    case 'monthly':
      return generateMonthly(event, rule, rangeStart, rangeEnd, durationMin);
    case 'yearly':
      return generateYearly(event, rule, rangeStart, rangeEnd, durationMin);
    default:
      return [];
  }
}

export function expandEvents(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date
): EventInstance[] {
  const all: EventInstance[] = [];
  for (const ev of events) {
    all.push(...expandEvent(ev, rangeStart, rangeEnd));
  }
  all.sort((a, b) => {
    const sa = parseDate(a.start).getTime();
    const sb = parseDate(b.start).getTime();
    if (sa !== sb) return sa - sb;
    const ea = parseDate(a.end).getTime();
    const eb = parseDate(b.end).getTime();
    if (ea !== eb) return ea - eb;
    return a.eventId.localeCompare(b.eventId);
  });
  return all;
}
