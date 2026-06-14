export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type EndType = 'never' | 'count' | 'until';

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type WeekdayOrdinal = 1 | 2 | 3 | 4 | -1;

export interface ByMonthDay {
  ordinal: WeekdayOrdinal;
  weekday: Weekday;
}

export interface RecurrenceRule {
  frequency: Frequency;
  interval: number;
  byWeekday?: Weekday[];
  byMonthDay?: ByMonthDay;
  endType: EndType;
  count?: number;
  until?: string;
}

export interface EventException {
  date: string;
}

export interface EventOverride {
  originalDate: string;
  start: string;
  end: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  color: string;
  participantIds: string[];
  start: string;
  end: string;
  allDay: boolean;
  notes?: string;
  recurrence?: RecurrenceRule;
  exceptions?: EventException[];
  overrides?: EventOverride[];
}

export interface EventInstance {
  eventId: string;
  instanceDate: string;
  start: string;
  end: string;
  title: string;
  color: string;
  participantIds: string[];
  allDay: boolean;
  isRecurring: boolean;
  isOverride: boolean;
  notes?: string;
}

export interface Participant {
  id: string;
  name: string;
  color: string;
}

export interface Conflict {
  participantId: string;
  instances: [EventInstance, EventInstance];
}

export interface TimeSlot {
  start: string;
  end: string;
  durationMinutes: number;
}

export type ViewMode = 'month' | 'week';
