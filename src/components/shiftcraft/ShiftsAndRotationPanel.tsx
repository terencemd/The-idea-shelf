import { useState } from 'react';
import { Plus, RefreshCw, Trash2, X } from 'lucide-react';
import type { ShiftColor, ShiftCraftState, ShiftTemplate } from './types';
import { SHIFT_COLOR_STYLES, computePaidHours, createId } from './storage';

interface ShiftsAndRotationPanelProps {
  state: ShiftCraftState;
  onUpdateTemplates: (next: ShiftTemplate[]) => void;
  onUpdateRotation: (pattern: string[]) => void;
  onUpdateRules: (restAfterNightRequired: boolean, maxConsecutiveDays: number) => void;
  onApplyRotationNow: () => void;
}

const COLOR_KEYS: ShiftColor[] = ['teal', 'amber', 'navy', 'sage', 'rose', 'slate'];

export function ShiftsAndRotationPanel({
  state,
  onUpdateTemplates,
  onUpdateRotation,
  onUpdateRules,
  onApplyRotationNow,
}: ShiftsAndRotationPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakMinutes, setBreakMinutes] = useState(60);
  const [color, setColor] = useState<ShiftColor>('teal');
  const [isOff, setIsOff] = useState(false);
  const [minStaffPerDay, setMinStaffPerDay] = useState(1);

  const openAdd = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setStartTime('08:00');
    setEndTime('17:00');
    setBreakMinutes(60);
    setColor('teal');
    setIsOff(false);
    setMinStaffPerDay(1);
    setFormOpen(true);
  };

  const openEdit = (t: ShiftTemplate) => {
    setEditingId(t.id);
    setCode(t.code);
    setName(t.name);
    setStartTime(t.startTime);
    setEndTime(t.endTime);
    setBreakMinutes(t.breakMinutes);
    setColor(t.color);
    setIsOff(t.isOff);
    setMinStaffPerDay(t.minStaffPerDay);
    setFormOpen(true);
  };

  const saveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = (code.trim() || name.trim().slice(0, 3) || 'SH').toUpperCase().slice(0, 4);
    const paidHours = computePaidHours(startTime, endTime, breakMinutes, isOff);
    const item: ShiftTemplate = {
      id: editingId || createId('tpl'),
      code: cleanCode,
      name: name.trim() || cleanCode,
      startTime,
      endTime,
      breakMinutes: isOff ? 0 : Math.max(0, Number(breakMinutes) || 0),
      paidHours,
      color,
      isOff,
      minStaffPerDay: isOff ? 0 : Math.max(0, Number(minStaffPerDay) || 0),
    };
    if (editingId) {
      onUpdateTemplates(state.shiftTemplates.map((t) => (t.id === editingId ? item : t)));
    } else {
      onUpdateTemplates([...state.shiftTemplates, item]);
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const deleteTemplate = (id: string) => {
    if (state.shiftTemplates.length <= 1) return;
    onUpdateTemplates(state.shiftTemplates.filter((t) => t.id !== id));
    onUpdateRotation(state.rotationPattern.filter((pid) => pid !== id));
  };

  const tplMap = new Map(state.shiftTemplates.map((t) => [t.id, t]));
  const previewPaid = computePaidHours(startTime, endTime, breakMinutes, isOff);

  return (
    <div className="space-y-8">
      {/* Shift Templates */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Shift Templates</h2>
            <p className="text-xs text-[#5F6878] dark:text-slate-400">
              Overnight shifts (end time earlier than start time) automatically calculate paid hours across midnight.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5C59]"
          >
            <Plus className="h-4 w-4" />
            New Shift
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={saveTemplate}
            className="rounded-2xl border border-[#E4DAC7] dark:border-slate-700 bg-[#FCF8EF] dark:bg-[#131C2D] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                {editingId ? 'Edit Shift Template' : 'Add Shift Template'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="text-[#5F6878]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs block">
                <span className="font-medium">Short Code (max 4)</span>
                <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={4} placeholder="M, N, OFF" className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm uppercase" />
              </label>
              <label className="text-xs block">
                <span className="font-medium">Label</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Morning Duty" className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" />
              </label>
              <label className="text-xs block">
                <span className="font-medium">Start Time</span>
                <input type="time" disabled={isOff} value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm disabled:opacity-50" />
              </label>
              <label className="text-xs block">
                <span className="font-medium">End Time</span>
                <input type="time" disabled={isOff} value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm disabled:opacity-50" />
              </label>
              <label className="text-xs block">
                <span className="font-medium">Unpaid Break (min)</span>
                <input type="number" disabled={isOff} min={0} max={240} value={breakMinutes} onChange={(e) => setBreakMinutes(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums disabled:opacity-50" />
              </label>
              <label className="text-xs block">
                <span className="font-medium">Min Staff / Day</span>
                <input type="number" disabled={isOff} min={0} max={50} value={minStaffPerDay} onChange={(e) => setMinStaffPerDay(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums disabled:opacity-50" />
              </label>
              <div className="text-xs">
                <span className="font-medium block">Color</span>
                <div className="mt-1.5 flex gap-1.5">
                  {COLOR_KEYS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`h-7 w-7 rounded-lg border ${SHIFT_COLOR_STYLES[c].dot} ${color === c ? 'ring-2 ring-offset-1 ring-[#17243B] dark:ring-white' : 'border-transparent'}`}
                      aria-label={SHIFT_COLOR_STYLES[c].label}
                    />
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-xs">
                <input type="checkbox" checked={isOff} onChange={(e) => setIsOff(e.target.checked)} className="h-4 w-4 accent-[#147D78]" />
                <span>Counts as Rest / Off Day</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-xs text-[#5F6878]">Calculated paid hours: <strong className="font-mono text-[#17243B] dark:text-white">{previewPaid.toFixed(2)}h</strong></span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-[#E4DAC7] dark:border-slate-700 px-4 py-2 text-xs font-medium">Cancel</button>
                <button type="submit" className="rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white">Save Shift</button>
              </div>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.shiftTemplates.map((tpl) => {
            const st = SHIFT_COLOR_STYLES[tpl.color];
            return (
              <div
                key={tpl.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${st.cell}`}>{tpl.code}</span>
                    <span className="text-sm font-semibold text-[#17243B] dark:text-white">{tpl.name}</span>
                  </div>
                  <p className="text-xs text-[#5F6878] dark:text-slate-400">
                    {tpl.isOff ? 'Rest day (0 paid hrs)' : `${tpl.startTime}–${tpl.endTime} · ${tpl.breakMinutes}m break · ${tpl.paidHours}h paid`}
                  </p>
                  {!tpl.isOff && (
                    <p className="text-[11px] text-[#5F6878] dark:text-slate-400">Minimum coverage: {tpl.minStaffPerDay} staff/day</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit(tpl)} className="rounded-md px-2 py-1 text-[11px] font-medium text-[#147D78] hover:bg-[#FAF4E8] dark:hover:bg-slate-800">
                    Edit
                  </button>
                  {state.shiftTemplates.length > 1 && (
                    <button type="button" onClick={() => deleteTemplate(tpl.id)} className="rounded-md p-1 text-[#5F6878] hover:text-rose-600" aria-label="Delete shift">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rotation Pattern Builder */}
      <section className="space-y-4 border-t border-[#E4DAC7] dark:border-slate-800 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Rotating Duty Pattern</h2>
            <p className="text-xs text-[#5F6878] dark:text-slate-400">
              Build your repeating day-by-day sequence. ShiftCraft staggers each employee so daily coverage stays balanced.
            </p>
          </div>
          <button
            type="button"
            onClick={onApplyRotationNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Apply to Current Roster
          </button>
        </div>

        <div className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {state.rotationPattern.length === 0 ? (
              <span className="text-xs text-[#5F6878]">Add shift steps below to define a rotation cycle.</span>
            ) : (
              state.rotationPattern.map((id, idx) => {
                const tpl = tplMap.get(id);
                if (!tpl) return null;
                return (
                  <button
                    key={`${id}_${idx}`}
                    type="button"
                    onClick={() => onUpdateRotation(state.rotationPattern.filter((_, i) => i !== idx))}
                    title="Click to remove step"
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${SHIFT_COLOR_STYLES[tpl.color].cell}`}
                  >
                    <span className="font-mono text-[10px] opacity-65">D{idx + 1}</span>
                    {tpl.code}
                    <X className="h-3 w-3 opacity-60" />
                  </button>
                );
              })
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E4DAC7] dark:border-slate-800 pt-3">
            <span className="text-xs font-medium text-[#5F6878]">Append step:</span>
            {state.shiftTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onUpdateRotation([...state.rotationPattern, tpl.id])}
                className="rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-2.5 py-1 text-xs font-semibold text-[#17243B] dark:text-white hover:border-[#147D78]"
              >
                + {tpl.code} ({tpl.name})
              </button>
            ))}
            {state.rotationPattern.length > 0 && (
              <button type="button" onClick={() => onUpdateRotation([])} className="ml-auto text-xs text-rose-600 hover:underline">
                Clear pattern
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Scheduling Rules */}
      <section className="space-y-3 border-t border-[#E4DAC7] dark:border-slate-800 pt-6">
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Conflict Check Rules</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4 text-xs">
            <input
              type="checkbox"
              checked={state.restAfterNightRequired}
              onChange={(e) => onUpdateRules(e.target.checked, state.maxConsecutiveDays)}
              className="mt-0.5 h-4 w-4 accent-[#147D78]"
            />
            <div>
              <p className="font-semibold text-[#17243B] dark:text-white">Flag overnight → morning turnaround</p>
              <p className="mt-0.5 text-[#5F6878] dark:text-slate-400">Warns when an employee is scheduled on a morning shift immediately after a night shift.</p>
            </div>
          </label>
          <div className="rounded-xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-4 text-xs">
            <label className="flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#17243B] dark:text-white">Max consecutive work days</p>
                <p className="mt-0.5 text-[#5F6878] dark:text-slate-400">Warn if someone works more than this many days in a row without a rest day.</p>
              </div>
              <input
                type="number"
                min={1}
                max={14}
                value={state.maxConsecutiveDays}
                onChange={(e) => onUpdateRules(state.restAfterNightRequired, Math.max(1, Math.min(14, Number(e.target.value) || 6)))}
                className="w-16 rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-[#FAF4E8] dark:bg-[#0E1522] px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums"
              />
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}
