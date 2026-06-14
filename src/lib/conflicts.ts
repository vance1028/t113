import type { Conflict, EventInstance } from '../types/calendar';
import { parseDate } from './dateUtils';

function timesOverlap(a: EventInstance, b: EventInstance): boolean {
  const as = parseDate(a.start).getTime();
  const ae = parseDate(a.end).getTime();
  const bs = parseDate(b.start).getTime();
  const be = parseDate(b.end).getTime();
  return as < be && bs < ae;
}

export function detectConflicts(instances: EventInstance[]): Conflict[] {
  const conflicts: Conflict[] = [];
  const byParticipant = new Map<string, EventInstance[]>();
  for (const inst of instances) {
    for (const pid of inst.participantIds) {
      if (!byParticipant.has(pid)) byParticipant.set(pid, []);
      byParticipant.get(pid)!.push(inst);
    }
  }
  for (const [pid, list] of byParticipant) {
    const sorted = list.slice().sort((a, b) => {
      const as = parseDate(a.start).getTime();
      const bs = parseDate(b.start).getTime();
      if (as !== bs) return as - bs;
      const ae = parseDate(a.end).getTime();
      const be = parseDate(b.end).getTime();
      return ae - be;
    });
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (parseDate(sorted[j].start).getTime() >= parseDate(sorted[i].end).getTime()) {
          break;
        }
        if (timesOverlap(sorted[i], sorted[j])) {
          const sameEventPair =
            sorted[i].eventId === sorted[j].eventId &&
            sorted[i].instanceDate === sorted[j].instanceDate;
          if (!sameEventPair) {
            conflicts.push({
              participantId: pid,
              instances: [sorted[i], sorted[j]],
            });
          }
        }
      }
    }
  }
  return conflicts;
}

export function getConflictingInstanceIds(conflicts: Conflict[]): Set<string> {
  const set = new Set<string>();
  for (const c of conflicts) {
    for (const inst of c.instances) {
      set.add(`${inst.eventId}|${inst.instanceDate}`);
    }
  }
  return set;
}
