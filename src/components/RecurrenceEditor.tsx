import { useState } from 'react';
import type { ByMonthDay, Frequency, RecurrenceRule, Weekday } from '../types/calendar';

interface Props {
  value: RecurrenceRule | undefined;
  onChange: (v: RecurrenceRule | undefined) => void;
}

const WEEKDAY_LABELS: { key: Weekday; label: string }[] = [
  { key: 1, label: '一' },
  { key: 2, label: '二' },
  { key: 3, label: '三' },
  { key: 4, label: '四' },
  { key: 5, label: '五' },
  { key: 6, label: '六' },
  { key: 0, label: '日' },
];

const ORDINAL_OPTIONS: { value: 1 | 2 | 3 | 4 | -1; label: string }[] = [
  { value: 1, label: '第一个' },
  { value: 2, label: '第二个' },
  { value: 3, label: '第三个' },
  { value: 4, label: '第四个' },
  { value: -1, label: '最后一个' },
];

function emptyRule(): RecurrenceRule {
  return {
    frequency: 'weekly',
    interval: 1,
    byWeekday: [],
    endType: 'never',
  };
}

export default function RecurrenceEditor({ value, onChange }: Props) {
  const enabled = value !== undefined;
  const [local, setLocal] = useState<RecurrenceRule>(value ?? emptyRule());

  const updateEnabled = (on: boolean) => {
    if (on) {
      const next = value ?? emptyRule();
      setLocal(next);
      onChange(next);
    } else {
      onChange(undefined);
    }
  };

  const update = (patch: Partial<RecurrenceRule>) => {
    const next: RecurrenceRule = { ...local, ...patch };
    setLocal(next);
    onChange(next);
  };

  const toggleWeekday = (wd: Weekday) => {
    const current = local.byWeekday ?? [];
    const next = current.includes(wd)
      ? current.filter((x) => x !== wd)
      : [...current, wd].sort() as Weekday[];
    update({ byWeekday: next.length > 0 ? next : undefined });
  };

  const setByMonthDay = (bmd: ByMonthDay | undefined) => {
    update({ byMonthDay: bmd });
  };

  return (
    <div className="space-y-3 border border-slate-700 rounded-lg p-4 bg-slate-800/50">
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input
          type="checkbox"
          className="accent-indigo-500 w-4 h-4"
          checked={enabled}
          onChange={(e) => updateEnabled(e.target.checked)}
        />
        重复此事件
      </label>

      {enabled && (
        <div className="space-y-4 ml-6 pl-2 border-l border-slate-600">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="text-xs text-slate-400">频率</label>
            <select
              className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600"
              value={local.frequency}
              onChange={(e) =>
                update({
                  frequency: e.target.value as Frequency,
                  byWeekday:
                    e.target.value === 'weekly' ? local.byWeekday ?? [] : undefined,
                  byMonthDay:
                    e.target.value === 'monthly' ? local.byMonthDay : undefined,
                })
              }
            >
              <option value="daily">每天</option>
              <option value="weekly">每周</option>
              <option value="monthly">每月</option>
              <option value="yearly">每年</option>
            </select>
            <label className="text-xs text-slate-400">间隔</label>
            <input
              type="number"
              min={1}
              className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600 w-16"
              value={local.interval}
              onChange={(e) => update({ interval: Math.max(1, Number(e.target.value) || 1) })}
            />
            <span className="text-xs text-slate-400">
              {local.frequency === 'daily' && '天'}
              {local.frequency === 'weekly' && '周'}
              {local.frequency === 'monthly' && '月'}
              {local.frequency === 'yearly' && '年'}
            </span>
          </div>

          {local.frequency === 'weekly' && (
            <div>
              <div className="text-xs text-slate-400 mb-1">重复于</div>
              <div className="flex flex-wrap gap-1">
                {WEEKDAY_LABELS.map((w) => {
                  const checked = (local.byWeekday ?? []).includes(w.key);
                  return (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => toggleWeekday(w.key)}
                      className={`w-8 h-8 rounded text-sm border transition ${
                        checked
                          ? 'bg-indigo-500 text-white border-indigo-400'
                          : 'bg-slate-700 text-slate-300 border-slate-600 hover:bg-slate-600'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {local.frequency === 'monthly' && (
            <div>
              <div className="text-xs text-slate-400 mb-1">
                按固定日期重复 / 按"第N个周几"重复
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  className="accent-indigo-500 w-4 h-4"
                  checked={!!local.byMonthDay}
                  onChange={(e) =>
                    setByMonthDay(
                      e.target.checked
                        ? { ordinal: 2, weekday: 2 }
                        : undefined
                    )
                  }
                />
                按"第几个周几"
              </label>
              {local.byMonthDay && (
                <div className="flex items-center gap-2 mt-2">
                  <select
                    className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600"
                    value={local.byMonthDay.ordinal}
                    onChange={(e) =>
                      setByMonthDay({
                        ...local.byMonthDay!,
                        ordinal: Number(e.target.value) as 1 | 2 | 3 | 4 | -1,
                      })
                    }
                  >
                    {ORDINAL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <select
                    className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600"
                    value={local.byMonthDay.weekday}
                    onChange={(e) =>
                      setByMonthDay({
                        ...local.byMonthDay!,
                        weekday: Number(e.target.value) as Weekday,
                      })
                    }
                  >
                    {WEEKDAY_LABELS.map((w) => (
                      <option key={w.key} value={w.key}>
                        周{w.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div>
            <div className="text-xs text-slate-400 mb-1">结束方式</div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="radio"
                  name="endType"
                  className="accent-indigo-500"
                  checked={local.endType === 'never'}
                  onChange={() => update({ endType: 'never', count: undefined, until: undefined })}
                />
                永不结束
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="radio"
                  name="endType"
                  className="accent-indigo-500"
                  checked={local.endType === 'count'}
                  onChange={() => update({ endType: 'count', count: local.count ?? 10, until: undefined })}
                />
                重复
                <input
                  type="number"
                  min={1}
                  className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600 w-16"
                  disabled={local.endType !== 'count'}
                  value={local.count ?? 10}
                  onChange={(e) => update({ count: Math.max(1, Number(e.target.value) || 1) })}
                />
                次
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="radio"
                  name="endType"
                  className="accent-indigo-500"
                  checked={local.endType === 'until'}
                  onChange={() => update({ endType: 'until', count: undefined, until: local.until ?? '2025-12-31' })}
                />
                到
                <input
                  type="date"
                  className="bg-slate-700 text-slate-100 text-sm rounded px-2 py-1 border border-slate-600"
                  disabled={local.endType !== 'until'}
                  value={local.until ?? ''}
                  onChange={(e) => update({ until: e.target.value })}
                />
                为止
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
