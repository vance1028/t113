import { describe, it, expect } from 'vitest';
import type { CalendarEvent } from '../src/types/calendar';
import { findFreeSlots } from '../src/lib/freeSlots';
import { parseDate } from '../src/lib/dateUtils';

const mk = (start: string, end: string, pids: string[]): CalendarEvent => ({
  id: `e-${start}`,
  title: 'x',
  color: '#6366f1',
  participantIds: pids,
  start,
  end,
  allDay: false,
});

describe('freeSlots', () => {
  it('单人，全天空闲，1小时返回整天', () => {
    const events: CalendarEvent[] = [];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T00:00'),
      parseDate('2025-01-06T23:59'),
      60
    );
    expect(slots).toHaveLength(1);
    expect(slots[0].durationMinutes).toBeGreaterThanOrEqual(23 * 60);
  });

  it('单人，中午忙碌，返回上午和下午两个空闲段', () => {
    const events = [mk('2025-01-06T12:00', '2025-01-06T14:00', ['p1'])];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T09:00'),
      parseDate('2025-01-06T18:00'),
      60
    );
    expect(slots).toHaveLength(2);
    expect(slots[0].start).toBe('2025-01-06T09:00');
    expect(slots[0].end).toBe('2025-01-06T12:00');
    expect(slots[1].start).toBe('2025-01-06T14:00');
    expect(slots[1].end).toBe('2025-01-06T18:00');
  });

  it('多人空闲时段求交集', () => {
    const events = [
      mk('2025-01-06T09:00', '2025-01-06T10:00', ['p1']),
      mk('2025-01-06T11:00', '2025-01-06T12:00', ['p2']),
    ];
    const slots = findFreeSlots(
      events,
      ['p1', 'p2'],
      parseDate('2025-01-06T08:00'),
      parseDate('2025-01-06T13:00'),
      30
    );
    expect(slots).toHaveLength(3);
    expect(slots[0].start).toBe('2025-01-06T08:00');
    expect(slots[0].end).toBe('2025-01-06T09:00');
    expect(slots[1].start).toBe('2025-01-06T10:00');
    expect(slots[1].end).toBe('2025-01-06T11:00');
    expect(slots[2].start).toBe('2025-01-06T12:00');
    expect(slots[2].end).toBe('2025-01-06T13:00');
  });

  it('时长过滤：2小时的空闲中1小时请求应返回', () => {
    const events = [mk('2025-01-06T08:00', '2025-01-06T10:00', ['p1'])];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T00:00'),
      parseDate('2025-01-06T12:00'),
      60
    );
    expect(slots.length).toBeGreaterThanOrEqual(1);
    expect(slots[slots.length - 1].start).toBe('2025-01-06T10:00');
  });

  it('时长刚好满足的边界情况', () => {
    const events = [
      mk('2025-01-06T09:00', '2025-01-06T10:00', ['p1']),
      mk('2025-01-06T11:00', '2025-01-06T12:00', ['p1']),
    ];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T09:00'),
      parseDate('2025-01-06T12:00'),
      60
    );
    expect(slots).toHaveLength(1);
    expect(slots[0].start).toBe('2025-01-06T10:00');
    expect(slots[0].end).toBe('2025-01-06T11:00');
  });

  it('重叠忙碌时段合并', () => {
    const events = [
      mk('2025-01-06T09:00', '2025-01-06T11:00', ['p1']),
      mk('2025-01-06T10:00', '2025-01-06T12:00', ['p1']),
    ];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T09:00'),
      parseDate('2025-01-06T13:00'),
      60
    );
    expect(slots).toHaveLength(1);
    expect(slots[0].start).toBe('2025-01-06T12:00');
  });

  it('参与重复事件后的忙碌时段', () => {
    const events: CalendarEvent[] = [
      {
        id: 'e1',
        title: '例会',
        color: '#6366f1',
        participantIds: ['p1'],
        start: '2025-01-06T09:00',
        end: '2025-01-06T10:00',
        allDay: false,
        recurrence: { frequency: 'daily', interval: 1, endType: 'count', count: 3 },
      },
    ];
    const slots = findFreeSlots(
      events,
      ['p1'],
      parseDate('2025-01-06T08:00'),
      parseDate('2025-01-08T23:59'),
      60
    );
    expect(slots.length).toBeGreaterThan(0);
    const hasBusyGap = slots.some((s) => s.start.startsWith('2025-01-06T10:00'));
    expect(hasBusyGap).toBe(true);
  });

  it('同一份输入多次运行结果完全一致', () => {
    const events = [
      mk('2025-01-06T09:00', '2025-01-06T10:00', ['p1']),
      mk('2025-01-06T11:00', '2025-01-06T12:00', ['p2']),
      mk('2025-01-06T14:00', '2025-01-06T15:00', ['p1', 'p2']),
    ];
    const args: [typeof events, string[], Date, Date, number] = [
      events,
      ['p1', 'p2'],
      parseDate('2025-01-06T08:00'),
      parseDate('2025-01-06T18:00'),
      30,
    ];
    const r1 = findFreeSlots(...args);
    const r2 = findFreeSlots(...args);
    expect(r1).toEqual(r2);
  });
});
