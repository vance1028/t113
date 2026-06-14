import { describe, it, expect } from 'vitest';
import type { EventInstance } from '../src/types/calendar';
import { detectConflicts } from '../src/lib/conflicts';

const mk = (
  eventId: string,
  instanceDate: string,
  start: string,
  end: string,
  participantIds: string[]
): EventInstance => ({
  eventId,
  instanceDate,
  start,
  end,
  title: 'x',
  color: '#6366f1',
  participantIds,
  allDay: false,
  isRecurring: false,
  isOverride: false,
});

describe('conflicts', () => {
  it('完全重叠的事件算冲突', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    const b = mk('e2', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    const c = detectConflicts([a, b]);
    expect(c).toHaveLength(1);
    expect(c[0].participantId).toBe('p1');
  });

  it('部分重叠算冲突', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:30', ['p1']);
    const b = mk('e2', '2025-01-06', '2025-01-06T10:00', '2025-01-06T11:00', ['p1']);
    expect(detectConflicts([a, b])).toHaveLength(1);
  });

  it('首尾相接不算冲突', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    const b = mk('e2', '2025-01-06', '2025-01-06T10:00', '2025-01-06T11:00', ['p1']);
    expect(detectConflicts([a, b])).toHaveLength(0);
  });

  it('不同参与者的重叠不算冲突', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    const b = mk('e2', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p2']);
    expect(detectConflicts([a, b])).toHaveLength(0);
  });

  it('同一事件的同一实例不重复算冲突', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    const b = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1']);
    expect(detectConflicts([a, b])).toHaveLength(0);
  });

  it('多个参与者分别检测', () => {
    const a = mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1', 'p2']);
    const b = mk('e2', '2025-01-06', '2025-01-06T09:30', '2025-01-06T10:30', ['p1', 'p2']);
    const c = detectConflicts([a, b]);
    expect(c).toHaveLength(2);
    const pids = c.map((x) => x.participantId).sort();
    expect(pids).toEqual(['p1', 'p2']);
  });

  it('同一份输入多次运行结果完全一致', () => {
    const instances = [
      mk('e1', '2025-01-06', '2025-01-06T09:00', '2025-01-06T10:00', ['p1', 'p2']),
      mk('e2', '2025-01-06', '2025-01-06T09:30', '2025-01-06T10:30', ['p1']),
      mk('e3', '2025-01-06', '2025-01-06T11:00', '2025-01-06T12:00', ['p2']),
    ];
    const r1 = detectConflicts(instances);
    const r2 = detectConflicts(instances);
    expect(r1).toEqual(r2);
  });
});
