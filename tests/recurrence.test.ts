import { describe, it, expect } from 'vitest';
import type { CalendarEvent } from '../src/types/calendar';
import { expandEvent } from '../src/lib/recurrence';
import { parseDate, toDateString } from '../src/lib/dateUtils';

const baseEvent = (): CalendarEvent => ({
  id: 'e1',
  title: '测试',
  color: '#6366f1',
  participantIds: ['p1'],
  start: '2025-01-06T09:00',
  end: '2025-01-06T10:00',
  allDay: false,
});

describe('recurrence - 单次事件', () => {
  it('无重复规则，范围内正确返回', () => {
    const ev = baseEvent();
    const rangeStart = parseDate('2025-01-01');
    const rangeEnd = parseDate('2025-01-31');
    const r = expandEvent(ev, rangeStart, rangeEnd);
    expect(r.length).toBe(1);
    expect(r[0].start).toBe('2025-01-06T09:00');
  });

  it('无重复规则，范围外返回空', () => {
    const ev = baseEvent();
    const rangeStart = parseDate('2025-02-01');
    const rangeEnd = parseDate('2025-02-28');
    expect(expandEvent(ev, rangeStart, rangeEnd)).toHaveLength(0);
  });
});

describe('recurrence - 按天重复', () => {
  it('每天重复，不限次数，范围 1月6日到1月10日应返回5次', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 1, endType: 'never' },
    };
    const r = expandEvent(ev, parseDate('2025-01-06'), parseDate('2025-01-10'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-06',
      '2025-01-07',
      '2025-01-08',
      '2025-01-09',
      '2025-01-10',
    ]);
  });

  it('每2天重复，按次数结束，共3次', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 2, endType: 'count', count: 3 },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-01-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-06',
      '2025-01-08',
      '2025-01-10',
    ]);
  });

  it('每天重复，到截止日结束', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 1, endType: 'until', until: '2025-01-09' },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-01-31'));
    expect(r).toHaveLength(4);
    expect(r[r.length - 1].instanceDate).toBe('2025-01-09');
  });
});

describe('recurrence - 按周重复', () => {
  it('每周一三五重复', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-01-06T09:00',
      end: '2025-01-06T10:00',
      recurrence: {
        frequency: 'weekly',
        interval: 1,
        byWeekday: [1, 3, 5],
        endType: 'never',
      },
    };
    const r = expandEvent(ev, parseDate('2025-01-06'), parseDate('2025-01-14'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-06',
      '2025-01-08',
      '2025-01-10',
      '2025-01-13',
    ]);
  });

  it('每两周周一重复', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-01-06T09:00',
      recurrence: {
        frequency: 'weekly',
        interval: 2,
        byWeekday: [1],
        endType: 'count',
        count: 3,
      },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-02-28'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-06',
      '2025-01-20',
      '2025-02-03',
    ]);
  });
});

describe('recurrence - 按月重复', () => {
  it('每月第15天重复，不跨月', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-01-15T09:00',
      end: '2025-01-15T10:00',
      recurrence: { frequency: 'monthly', interval: 1, endType: 'count', count: 3 },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-12-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-15',
      '2025-02-15',
      '2025-03-15',
    ]);
  });

  it('每月31号重复，2月无31号跳过不凭空多出', () => {
    const ev: CalendarEvent = {
      id: 'e2',
      title: '月末',
      color: '#f59e0b',
      participantIds: ['p1'],
      start: '2025-01-31T09:00',
      end: '2025-01-31T10:00',
      allDay: false,
      recurrence: { frequency: 'monthly', interval: 1, endType: 'count', count: 4 },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-12-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-31',
      '2025-03-31',
      '2025-05-31',
      '2025-07-31',
    ]);
  });

  it('每月第二个周二', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: {
        frequency: 'monthly',
        interval: 1,
        byMonthDay: { ordinal: 2, weekday: 2 },
        endType: 'count',
        count: 3,
      },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-06-30'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-14',
      '2025-02-11',
      '2025-03-11',
    ]);
  });

  it('每月最后一个周五', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: {
        frequency: 'monthly',
        interval: 1,
        byMonthDay: { ordinal: -1, weekday: 5 },
        endType: 'count',
        count: 3,
      },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2025-06-30'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-31',
      '2025-02-28',
      '2025-03-28',
    ]);
  });

  it('每两个月最后一个周五，跨月跨年', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-01-01T09:00',
      recurrence: {
        frequency: 'monthly',
        interval: 2,
        byMonthDay: { ordinal: -1, weekday: 5 },
        endType: 'count',
        count: 4,
      },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2026-06-30'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-31',
      '2025-03-28',
      '2025-05-30',
      '2025-07-25',
    ]);
  });
});

describe('recurrence - 按年重复', () => {
  it('每年重复', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-03-15T09:00',
      end: '2025-03-15T10:00',
      recurrence: { frequency: 'yearly', interval: 1, endType: 'count', count: 3 },
    };
    const r = expandEvent(ev, parseDate('2025-01-01'), parseDate('2030-12-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-03-15',
      '2026-03-15',
      '2027-03-15',
    ]);
  });
});

describe('recurrence - 例外与覆盖', () => {
  it('exceptions 跳过指定日期', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 1, endType: 'count', count: 5 },
      exceptions: [{ date: '2025-01-08' }],
    };
    const r = expandEvent(ev, parseDate('2025-01-06'), parseDate('2025-01-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-01-06',
      '2025-01-07',
      '2025-01-09',
      '2025-01-10',
    ]);
  });

  it('overrides 替换指定日期的时间', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 1, endType: 'count', count: 3 },
      overrides: [
        { originalDate: '2025-01-07', start: '2025-01-07T14:00', end: '2025-01-07T15:30' },
      ],
    };
    const r = expandEvent(ev, parseDate('2025-01-06'), parseDate('2025-01-31'));
    expect(r).toHaveLength(3);
    expect(r[1].start).toBe('2025-01-07T14:00');
    expect(r[1].end).toBe('2025-01-07T15:30');
    expect(r[1].isOverride).toBe(true);
    expect(r[0].isOverride).toBe(false);
  });
});

describe('recurrence - 确定性', () => {
  it('同一份输入多次运行结果完全一致', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: {
        frequency: 'monthly',
        interval: 1,
        byMonthDay: { ordinal: -1, weekday: 5 },
        endType: 'count',
        count: 12,
      },
    };
    const rangeStart = parseDate('2025-01-01');
    const rangeEnd = parseDate('2026-12-31');
    const r1 = expandEvent(ev, rangeStart, rangeEnd);
    const r2 = expandEvent(ev, rangeStart, rangeEnd);
    const r3 = expandEvent(ev, rangeStart, rangeEnd);
    expect(r1).toEqual(r2);
    expect(r2).toEqual(r3);
  });
});

describe('recurrence - 边界情况', () => {
  it('范围起始在事件开始之前，只返回范围内的', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      recurrence: { frequency: 'daily', interval: 1, endType: 'never' },
    };
    const r = expandEvent(ev, parseDate('2025-01-08'), parseDate('2025-01-10'));
    expect(r).toHaveLength(3);
    expect(r[0].instanceDate).toBe('2025-01-08');
  });

  it('跨年正确', () => {
    const ev: CalendarEvent = {
      ...baseEvent(),
      start: '2025-12-29T09:00',
      recurrence: { frequency: 'daily', interval: 1, endType: 'count', count: 5 },
    };
    const r = expandEvent(ev, parseDate('2025-12-01'), parseDate('2026-01-31'));
    expect(r.map((i) => i.instanceDate)).toEqual([
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
    ]);
  });
});
