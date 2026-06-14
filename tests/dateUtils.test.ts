import { describe, it, expect } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  daysInMonth,
  diffDays,
  diffMinutes,
  getNthWeekdayOfMonth,
  isSameDay,
  parseDate,
  startOfMonth,
  startOfWeek,
  toDateString,
  toDateTimeString,
} from '../src/lib/dateUtils';

describe('dateUtils', () => {
  it('toDateString 正确格式化日期', () => {
    const d = new Date(2025, 0, 5, 10, 30);
    expect(toDateString(d)).toBe('2025-01-05');
  });

  it('toDateTimeString 正确格式化日期时间', () => {
    const d = new Date(2025, 0, 5, 9, 5);
    expect(toDateTimeString(d)).toBe('2025-01-05T09:05');
  });

  it('parseDate 解析日期字符串', () => {
    const d = parseDate('2025-03-15');
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
    expect(d.getHours()).toBe(0);
  });

  it('parseDate 解析日期时间字符串', () => {
    const d = parseDate('2025-03-15T14:30');
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
    expect(d.getHours()).toBe(14);
    expect(d.getMinutes()).toBe(30);
  });

  it('addDays 正确增加天数', () => {
    const d = new Date(2025, 0, 31);
    const r = addDays(d, 1);
    expect(r.getFullYear()).toBe(2025);
    expect(r.getMonth()).toBe(1);
    expect(r.getDate()).toBe(1);
  });

  it('addMonths 处理月末无对应日期时回退', () => {
    const d = new Date(2025, 0, 31);
    const r = addMonths(d, 1);
    expect(r.getFullYear()).toBe(2025);
    expect(r.getMonth()).toBe(1);
    expect(r.getDate()).toBe(28);
  });

  it('addMonths 跨年正确', () => {
    const d = new Date(2025, 11, 15);
    const r = addMonths(d, 2);
    expect(r.getFullYear()).toBe(2026);
    expect(r.getMonth()).toBe(1);
  });

  it('addYears 处理闰年 2月29日', () => {
    const d = new Date(2024, 1, 29);
    const r = addYears(d, 1);
    expect(r.getFullYear()).toBe(2025);
    expect(r.getMonth()).toBe(1);
    expect(r.getDate()).toBe(28);
  });

  it('daysInMonth 返回正确天数', () => {
    expect(daysInMonth(2025, 0)).toBe(31);
    expect(daysInMonth(2025, 1)).toBe(28);
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2025, 3)).toBe(30);
  });

  it('isSameDay 判断同一天', () => {
    expect(isSameDay(new Date(2025, 0, 5, 10), new Date(2025, 0, 5, 23))).toBe(true);
    expect(isSameDay(new Date(2025, 0, 5), new Date(2025, 0, 6))).toBe(false);
  });

  it('startOfWeek 周一开始', () => {
    const d = new Date(2025, 0, 8);
    const s = startOfWeek(d, 1);
    expect(s.getDay()).toBe(1);
    expect(s.getDate()).toBe(6);
  });

  it('startOfMonth 返回月首日', () => {
    const d = new Date(2025, 4, 20);
    const s = startOfMonth(d);
    expect(s.getDate()).toBe(1);
    expect(s.getMonth()).toBe(4);
  });

  it('diffMinutes 计算分钟差', () => {
    const a = new Date(2025, 0, 1, 10, 0);
    const b = new Date(2025, 0, 1, 11, 30);
    expect(diffMinutes(b, a)).toBe(90);
  });

  it('diffDays 计算天数差', () => {
    const a = new Date(2025, 0, 1);
    const b = new Date(2025, 0, 5);
    expect(diffDays(b, a)).toBe(4);
  });

  it('getNthWeekdayOfMonth 第二个周二', () => {
    expect(getNthWeekdayOfMonth(2025, 0, 2, 2)).toBe(14);
  });

  it('getNthWeekdayOfMonth 最后一个周五', () => {
    expect(getNthWeekdayOfMonth(2025, 0, 5, -1)).toBe(31);
  });

  it('getNthWeekdayOfMonth 2025年2月最后一个周五', () => {
    expect(getNthWeekdayOfMonth(2025, 1, 5, -1)).toBe(28);
  });

  it('同一份输入多次运行结果一致', () => {
    const d = new Date(2025, 5, 15);
    const r1 = toDateString(addMonths(d, 3));
    const r2 = toDateString(addMonths(d, 3));
    expect(r1).toBe(r2);
  });
});
