import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Plus, Search, Trash2 } from 'lucide-react';
import { HEALTH_DISCLAIMER } from '../../data/health/healthCatalog';
import { FILIPINO_CARB_FOODS, type CarbFoodGroup } from '../../data/health/filipinoCarbFoods';
import { FILIPINO_RENAL_FOODS, type RenalFoodGroup } from '../../data/health/filipinoRenalFoods';

const INPUT_CLS =
  'mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13.5px] text-[#111827] outline-none focus:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]';
const LABEL_CLS = 'block text-[12px] font-medium text-[#4B5563] dark:text-[#A1A1AA]';

function DisclaimerBox() {
  return (
    <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[12.5px] leading-relaxed text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/40 dark:text-[#FDE68A]">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{HEALTH_DISCLAIMER}</p>
    </div>
  );
}

/* ============================================================================
 * 1. PROTEIN NEEDS CALCULATOR
 * ========================================================================== */
function ProteinNeedsCalc() {
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [age, setAge] = useState('44');
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [weight, setWeight] = useState('60');
  const [activity, setActivity] = useState<'sedentary' | 'light' | 'moderate' | 'active'>('moderate');
  const [goal, setGoal] = useState<'maintain' | 'build' | 'fatloss'>('maintain');
  const [pregnancy, setPregnancy] = useState(false);
  const [menopause, setMenopause] = useState(false);
  const [age50Override, setAge50Override] = useState(false);

  const result = useMemo(() => {
    const rawW = parseFloat(weight) || 0;
    const wKg = unit === 'lb' ? rawW * 0.453592 : rawW;
    const ageNum = parseInt(age, 10) || 30;
    if (wKg <= 0) return null;

    let lowPerKg = 0.8;
    let highPerKg = 1.0;

    if (activity === 'light') {
      lowPerKg = 1.0;
      highPerKg = 1.2;
    } else if (activity === 'moderate') {
      lowPerKg = 1.2;
      highPerKg = 1.5;
    } else if (activity === 'active') {
      lowPerKg = 1.4;
      highPerKg = 1.8;
    }

    if (goal === 'build') {
      lowPerKg = Math.max(lowPerKg, 1.4);
      highPerKg = Math.min(2.0, Math.max(highPerKg + 0.2, 1.8));
    } else if (goal === 'fatloss') {
      lowPerKg = Math.max(lowPerKg, 1.3);
      highPerKg = Math.min(2.0, Math.max(highPerKg + 0.2, 1.7));
    }

    const notes: string[] = [];
    if (ageNum >= 50 || age50Override) {
      lowPerKg = Math.max(lowPerKg, 1.0);
      highPerKg = Math.max(highPerKg, 1.2);
      notes.push('Age 50+ sarcopenia-adjusted floor applied (≥1.0–1.2 g/kg/day per PROT-AGE / ESPEN).');
    }
    if (sex === 'female' && menopause) {
      lowPerKg = Math.max(lowPerKg, 1.1);
      highPerKg = Math.max(highPerKg, 1.4);
      notes.push('Perimenopause/menopause range applied to support lean mass preservation.');
    }

    let minG = Math.round(wKg * lowPerKg);
    let maxG = Math.round(wKg * highPerKg);
    if (sex === 'female' && pregnancy) {
      minG = Math.max(minG, Math.round(wKg * 1.1)) + 15;
      maxG = Math.max(maxG, Math.round(wKg * 1.2)) + 25;
      notes.push('Pregnancy reference increment added (~1.1 g/kg + 2nd/3rd-trimester allowance). Confirm with your OB-GYN.');
    }

    const targetMid = Math.round((minG + maxG) / 2);
    const perMeal = Math.round(targetMid / 3);

    return { wKg, lowPerKg, highPerKg, minG, maxG, targetMid, perMeal, notes };
  }, [sex, age, unit, weight, activity, goal, pregnancy, menopause, age50Override]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={LABEL_CLS}>Sex</label>
          <select value={sex} onChange={(e) => setSex(e.target.value as 'female' | 'male')} className={INPUT_CLS}>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Age (years)</label>
          <input type="number" min={18} max={100} value={age} onChange={(e) => setAge(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className={LABEL_CLS}>Body Weight</label>
            <div className="inline-flex rounded border border-[#E5E7EB] text-[11px] dark:border-[#27272A]">
              <button type="button" onClick={() => setUnit('kg')} className={`px-2 py-0.5 ${unit === 'kg' ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-[#6B7280]'}`}>kg</button>
              <button type="button" onClick={() => setUnit('lb')} className={`px-2 py-0.5 ${unit === 'lb' ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-[#6B7280]'}`}>lb</button>
            </div>
          </div>
          <input type="number" min={25} max={400} step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <label className={LABEL_CLS}>Activity Level</label>
          <select value={activity} onChange={(e) => setActivity(e.target.value as typeof activity)} className={INPUT_CLS}>
            <option value="sedentary">Sedentary (desk work, minimal exercise)</option>
            <option value="light">Lightly active (1–2x/week movement)</option>
            <option value="moderate">Moderately active (3–4x/week workouts)</option>
            <option value="active">Very active (5+ intense sessions/week)</option>
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Primary Goal</label>
          <select value={goal} onChange={(e) => setGoal(e.target.value as typeof goal)} className={INPUT_CLS}>
            <option value="maintain">Maintain weight &amp; health</option>
            <option value="build">Build / preserve muscle (strength training)</option>
            <option value="fatloss">Fat loss while protecting lean mass</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-3.5 text-[13px] dark:border-[#27272A] dark:bg-[#09090B]">
        <span className="w-full text-[11.5px] font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#A1A1AA]">
          Life-Stage Adjustments (Optional)
        </span>
        {sex === 'female' && (
          <>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pregnancy} onChange={(e) => setPregnancy(e.target.checked)} className="h-4 w-4 accent-[#111827]" />
              <span>Pregnancy</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={menopause} onChange={(e) => setMenopause(e.target.checked)} className="h-4 w-4 accent-[#111827]" />
              <span>Perimenopause / Menopause</span>
            </label>
          </>
        )}
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={age50Override || (parseInt(age, 10) || 0) >= 50} onChange={(e) => setAge50Override(e.target.checked)} className="h-4 w-4 accent-[#111827]" />
          <span>Age 50+ (sarcopenia-adjusted RDA)</span>
        </label>
      </div>

      {result && (
        <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
            Estimated Daily Protein Range
          </p>
          <p className="mt-1 font-mono text-[28px] font-bold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
            {result.minG} – {result.maxG} g / day
          </p>
          <p className="mt-1 text-[13px] text-[#4B5563] dark:text-[#D4D4D8]">
            Based on {result.wKg.toFixed(1)} kg ({result.lowPerKg.toFixed(1)}–{result.highPerKg.toFixed(1)} g/kg/day) · Roughly <strong>~{result.perMeal} g per meal</strong> across 3 meals.
          </p>

          {result.notes.length > 0 && (
            <ul className="mt-3 space-y-1 text-[12.5px] text-[#374151] dark:text-[#D4D4D8]">
              {result.notes.map((n, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 border-t border-[#E5E7EB] pt-4 dark:border-[#27272A]">
            <p className="text-[12.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Example Filipino-Friendly Day (~{result.targetMid} g Protein)
            </p>
            <ul className="mt-2 grid gap-2 text-[12.5px] text-[#4B5563] sm:grid-cols-3 dark:text-[#D4D4D8]">
              <li className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-2.5 dark:border-[#27272A] dark:bg-[#18181B]">
                <strong>Breakfast (~{Math.round(result.targetMid * 0.28)} g):</strong> 2 boiled/scrambled eggs + 100 g firm tokwa or Greek yogurt + 1/2 cup rice/pandesal.
              </li>
              <li className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-2.5 dark:border-[#27272A] dark:bg-[#18181B]">
                <strong>Lunch (~{Math.round(result.targetMid * 0.36)} g):</strong> Grilled bangus or chicken tinola (120–150 g) + gulay + rice.
              </li>
              <li className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-2.5 dark:border-[#27272A] dark:bg-[#18181B]">
                <strong>Dinner (~{Math.round(result.targetMid * 0.36)} g):</strong> Lean pork/fish sinigang or ginisang monggo with chicken/tofu + vegetables.
              </li>
            </ul>
          </div>
          <DisclaimerBox />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. MENOPAUSE SYMPTOM TIMELINE ESTIMATOR
 * ========================================================================== */
const PERI_SYMPTOMS = [
  'Hot flashes or sudden warmth',
  'Night sweats or waking drenched',
  'New sleep disruption / waking at 2–4 AM',
  'Mood shifts, irritability, or new anxiety',
  'Brain fog or word-finding difficulty',
  'Vaginal dryness or discomfort',
  'Joint aches or stiffness',
  'Heavier, lighter, or unpredictable bleeding',
];

function MenopauseEstimatorCalc() {
  const [age, setAge] = useState('46');
  const [cyclePattern, setCyclePattern] = useState<'regular' | 'varied7' | 'skipped60' | 'none12'>('varied7');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([PERI_SYMPTOMS[0], PERI_SYMPTOMS[2]]);

  const toggleSymptom = (s: string) =>
    setSelectedSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const ageNum = parseInt(age, 10) || 45;
  const stage = useMemo(() => {
    if (cyclePattern === 'none12') {
      return {
        label: 'Likely Postmenopause Range',
        timeline:
          'Defined retrospectively after 12 consecutive period-free months (assuming no hormonal IUD/medication suppressing bleeding). Vasomotor symptoms often gradually ease over 2–5 years, while bone and heart health become top long-term priorities.',
        badgeCls: 'bg-[#EEF2FF] text-[#3730A3] dark:bg-[#312E81]/40 dark:text-[#C7D2FE]',
      };
    }
    if (cyclePattern === 'skipped60') {
      return {
        label: 'Likely Late Perimenopause Range',
        timeline:
          'Under STRAW+10 staging, intervals of 60+ days without a period typically mark late perimenopause—often lasting roughly 1 to 3 years before the final menstrual period.',
        badgeCls: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]',
      };
    }
    if (cyclePattern === 'varied7' || (ageNum >= 42 && selectedSymptoms.length >= 2)) {
      return {
        label: 'Likely Early Perimenopause Range',
        timeline:
          'Persistent cycle-length shifts of 7+ days and/or emerging vasomotor and sleep symptoms commonly occur in early perimenopause, which can span 2 to 6+ years before periods stop completely.',
        badgeCls: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]',
      };
    }
    return {
      label: 'Likely Premenopause / Reproductive Stage',
      timeline:
        'Regular menstrual cycles without persistent 7-day shifts generally align with premenopause. If you have disruptive symptoms (fatigue, palpitations, cycle changes under age 40), ask your doctor to check thyroid, iron/CBC, and other causes.',
      badgeCls: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D]/40 dark:text-[#BBF7D0]',
    };
  }, [ageNum, cyclePattern, selectedSymptoms.length]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLS}>Age (years)</label>
          <input type="number" min={25} max={80} value={age} onChange={(e) => setAge(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <label className={LABEL_CLS}>Cycle Pattern Over the Past 12 Months</label>
          <select value={cyclePattern} onChange={(e) => setCyclePattern(e.target.value as typeof cyclePattern)} className={INPUT_CLS}>
            <option value="regular">Regular predictable cycles (within ±2–3 days)</option>
            <option value="varied7">Cycle lengths varying by 7+ days from usual</option>
            <option value="skipped60">Skipped periods (60+ days between periods)</option>
            <option value="none12">No menstrual period for 12+ consecutive months</option>
          </select>
        </div>
      </div>

      <div>
        <p className={LABEL_CLS}>Symptoms Experienced Recently (Check all that apply)</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PERI_SYMPTOMS.map((s) => {
            const active = selectedSymptoms.includes(s);
            return (
              <label
                key={s}
                className={`flex cursor-pointer items-center gap-2.5 rounded-md border p-3 text-[13px] transition-colors ${
                  active
                    ? 'border-[#111827] bg-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#18181B]'
                    : 'border-[#E5E7EB] bg-[#FAF9F6] dark:border-[#27272A] dark:bg-[#09090B]'
                }`}
              >
                <input type="checkbox" checked={active} onChange={() => toggleSymptom(s)} className="h-4 w-4 accent-[#111827]" />
                <span>{s}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${stage.badgeCls}`}>{stage.label}</span>
          <span className="font-mono text-[11.5px] text-[#6B7280] dark:text-[#A1A1AA]">
            {selectedSymptoms.length} of {PERI_SYMPTOMS.length} symptoms noted
          </span>
        </div>
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#D4D4D8]">{stage.timeline}</p>

        {ageNum < 40 && cyclePattern !== 'regular' && (
          <p className="mt-2 text-[12.5px] font-medium text-[#B45309] dark:text-[#FBBF24]">
            Note: Irregular or absent periods under age 40 warrant prompt OB-GYN evaluation (including screening for thyroid conditions, PCOS, or premature ovarian insufficiency).
          </p>
        )}

        <div className="mt-4 border-t border-[#E5E7EB] pt-4 dark:border-[#27272A]">
          <p className="text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            What to Discuss With Your OB-GYN / Physician
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[12.5px] text-[#4B5563] dark:text-[#D4D4D8]">
            <li>Share your last 6–12 months of period dates and any unusually heavy or post-menopausal bleeding.</li>
            <li>Ask whether baseline labs (TSH/thyroid, CBC/ferritin, fasting glucose, lipid panel) make sense to rule out look-alikes.</li>
            <li>Discuss evidence-based symptom relief options (lifestyle, non-hormonal options, or menopausal hormone therapy if appropriate for your personal/family history).</li>
            <li>Review bone health (calcium, vitamin D, strength training, and DEXA timing) and breast/cervical screening schedules.</li>
          </ul>
        </div>
        <DisclaimerBox />
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PCOS SYMPTOM & CYCLE TRACKER (100% LOCALSTORAGE)
 * ========================================================================== */
interface PcosLogEntry {
  id: string;
  date: string;
  cycleStart: boolean;
  symptoms: string[];
  flags: string[];
  note: string;
}

const PCOS_STORAGE_KEY = 'tis_health_pcos_logs_v1';
const PCOS_SYMPTOMS = ['Acne flare', 'Fatigue / crash', 'Cravings', 'Pelvic discomfort', 'Bloating', 'Hair shedding / hirsutism', 'Mood dip'];
const PCOS_FLAGS = ['7+ hrs sleep', '30 min walk / exercise', 'Balanced low-GI meal', 'High stress day'];

function PcosTrackerCalc() {
  const [logs, setLogs] = useState<PcosLogEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(PCOS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PcosLogEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [cycleStart, setCycleStart] = useState(false);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [flags, setFlags] = useState<string[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(PCOS_STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage quota errors
    }
  }, [logs]);

  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    const entry: PcosLogEntry = {
      id: `${date}-${Date.now()}`,
      date,
      cycleStart,
      symptoms,
      flags,
      note: note.trim().slice(0, 240),
    };
    setLogs((prev) => [entry, ...prev].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 365));
    setCycleStart(false);
    setSymptoms([]);
    setFlags([]);
    setNote('');
  };

  const summary = useMemo(() => {
    const cycleDates = logs
      .filter((l) => l.cycleStart)
      .map((l) => l.date)
      .sort();
    let avgCycleDays: number | null = null;
    if (cycleDates.length >= 2) {
      let total = 0;
      for (let i = 1; i < cycleDates.length; i++) {
        const diff = Math.round(
          (new Date(cycleDates[i]).getTime() - new Date(cycleDates[i - 1]).getTime()) / (1000 * 60 * 60 * 24),
        );
        if (diff > 10 && diff < 180) total += diff;
      }
      avgCycleDays = Math.round(total / (cycleDates.length - 1));
    }
    const symCounts: Record<string, number> = {};
    for (const l of logs) {
      for (const s of l.symptoms) symCounts[s] = (symCounts[s] || 0) + 1;
    }
    const topSymptoms = Object.entries(symCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    return { totalLogs: logs.length, cycleCount: cycleDates.length, avgCycleDays, topSymptoms };
  }, [logs]);

  const exportText = () => {
    const lines = [
      'PCOS Symptom & Cycle Summary (Local Browser Export)',
      `Total Logged Days: ${summary.totalLogs} | Cycle Start Dates: ${summary.cycleCount} | Est. Avg Cycle: ${summary.avgCycleDays ? `${summary.avgCycleDays} days` : 'Need 2+ cycle starts'}`,
      '',
      ...logs.map(
        (l) =>
          `${l.date}${l.cycleStart ? ' [CYCLE START]' : ''} | Symptoms: ${l.symptoms.join(', ') || 'None'} | Habits: ${l.flags.join(', ') || 'None'}${l.note ? ` | Note: ${l.note}` : ''}`,
      ),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pcos-log-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#DCFCE7] bg-[#F0FDF4] p-3 text-[12.5px] text-[#166534] dark:border-[#14532D] dark:bg-[#052E16]/40 dark:text-[#BBF7D0]">
        <strong>100% Private Local Storage:</strong> Your logs are saved only in this browser on this device. No account, no cloud sync, and no data ever leaves your device.
      </div>

      <form onSubmit={addEntry} className="space-y-4 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLS}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={INPUT_CLS} />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] font-medium text-[#111827] dark:text-[#FAFAFA]">
              <input type="checkbox" checked={cycleStart} onChange={(e) => setCycleStart(e.target.checked)} className="h-4 w-4 accent-[#111827]" />
              <span>Day 1 of menstrual period (Cycle Start)</span>
            </label>
          </div>
        </div>

        <div>
          <span className={LABEL_CLS}>Symptoms</span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {PCOS_SYMPTOMS.map((s) => {
              const on = symptoms.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSymptoms((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))}
                  className={`rounded-md border px-2.5 py-1 text-[12px] font-medium ${
                    on
                      ? 'border-[#111827] bg-[#111827] text-white dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#374151] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#D4D4D8]'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className={LABEL_CLS}>Lifestyle Flags</span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {PCOS_FLAGS.map((f) => {
              const on = flags.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFlags((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p, f]))}
                  className={`rounded-md border px-2.5 py-1 text-[12px] font-medium ${
                    on
                      ? 'border-[#15803D] bg-[#15803D] text-white'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#374151] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#D4D4D8]'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className={LABEL_CLS}>Optional Note (e.g., medication, sleep quality, stress)</label>
          <input type="text" maxLength={240} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Short note for your own reference…" className={INPUT_CLS} />
        </div>

        <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]">
          <Plus className="h-4 w-4" />
          Save Local Entry
        </button>
      </form>

      {/* Monthly Summary */}
      <div className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">Your Local Summary</h3>
          {logs.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={exportText} className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2.5 py-1 text-[12px] font-medium hover:bg-[#F9FAFB] dark:border-[#3F3F46]">
                <Download className="h-3.5 w-3.5" /> Export .txt
              </button>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="inline-flex items-center gap-1 rounded border border-[#FECACA] px-2.5 py-1 text-[12px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear all
              </button>
            </div>
          )}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded border border-[#E5E7EB] bg-[#FAF9F6] p-3 dark:border-[#27272A] dark:bg-[#09090B]">
            <p className="text-[11px] uppercase text-[#6B7280]">Logged Days</p>
            <p className="mt-0.5 font-mono text-[20px] font-bold">{summary.totalLogs}</p>
          </div>
          <div className="rounded border border-[#E5E7EB] bg-[#FAF9F6] p-3 dark:border-[#27272A] dark:bg-[#09090B]">
            <p className="text-[11px] uppercase text-[#6B7280]">Est. Avg Cycle Length</p>
            <p className="mt-0.5 font-mono text-[20px] font-bold">{summary.avgCycleDays ? `${summary.avgCycleDays} days` : '—'}</p>
          </div>
          <div className="rounded border border-[#E5E7EB] bg-[#FAF9F6] p-3 dark:border-[#27272A] dark:bg-[#09090B]">
            <p className="text-[11px] uppercase text-[#6B7280]">Most Frequent Symptoms</p>
            <p className="mt-0.5 text-[12.5px] font-medium">
              {summary.topSymptoms.length > 0
                ? summary.topSymptoms.map(([k, v]) => `${k} (${v})`).join(', ')
                : 'No symptoms logged yet'}
            </p>
          </div>
        </div>

        {logs.length > 0 && (
          <div className="mt-4 divide-y divide-[#E5E7EB] text-[12.5px] dark:divide-[#27272A]">
            {logs.slice(0, 12).map((l) => (
              <div key={l.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <span className="font-mono font-semibold text-[#111827] dark:text-[#FAFAFA]">{l.date}</span>
                  {l.cycleStart && (
                    <span className="ml-2 rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#B91C1C]">
                      Cycle Day 1
                    </span>
                  )}
                  {l.symptoms.length > 0 && <p className="mt-0.5 text-[#4B5563] dark:text-[#D4D4D8]">Symptoms: {l.symptoms.join(', ')}</p>}
                  {l.flags.length > 0 && <p className="text-[#15803D] dark:text-[#4ADE80]">Habits: {l.flags.join(', ')}</p>}
                  {l.note && <p className="text-[#6B7280] dark:text-[#A1A1AA]">Note: {l.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setLogs((prev) => prev.filter((x) => x.id !== l.id))}
                  aria-label="Delete log"
                  className="text-[#9CA3AF] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <DisclaimerBox />
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. DIABETES CARB COUNTING HELPER (FILIPINO FOOD DATABASE + PLATE BUILDER)
 * ========================================================================== */
function DiabetesCarbCalc() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'All' | CarbFoodGroup>('All');
  const [plate, setPlate] = useState<Array<{ foodId: string; servings: number }>>([
    { foodId: 'white-rice-1cup', servings: 0.5 },
    { foodId: 'sinigang-baboy-1bowl', servings: 1 },
  ]);

  const groups: Array<'All' | CarbFoodGroup> = [
    'All',
    'Rice & Grains',
    'Bread & Bakery',
    'Noodles & Pasta',
    'Ulam (Main Dishes)',
    'Fruits',
    'Merienda & Drinks',
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FILIPINO_CARB_FOODS.filter((f) => {
      if (group !== 'All' && f.group !== group) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.group.toLowerCase().includes(q) || f.note.toLowerCase().includes(q);
    });
  }, [query, group]);

  const addToPlate = (foodId: string) => {
    setPlate((prev) => {
      const existing = prev.find((p) => p.foodId === foodId);
      if (existing) {
        return prev.map((p) => (p.foodId === foodId ? { ...p, servings: +(p.servings + 0.5).toFixed(1) } : p));
      }
      return [...prev, { foodId, servings: 1 }];
    });
  };

  const totals = useMemo(() => {
    let carbs = 0;
    let fiber = 0;
    for (const item of plate) {
      const food = FILIPINO_CARB_FOODS.find((f) => f.id === item.foodId);
      if (!food) continue;
      carbs += food.carbsG * item.servings;
      fiber += food.fiberG * item.servings;
    }
    return {
      carbs: Math.round(carbs),
      fiber: +fiber.toFixed(1),
      exchanges: +(carbs / 15).toFixed(1),
    };
  }, [plate]);

  return (
    <div className="space-y-5">
      {/* Live Plate Total */}
      <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Your Plate Estimate
            </p>
            <p className="font-mono text-[26px] font-bold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
              {totals.carbs} g carbs{' '}
              <span className="text-[14px] font-normal text-[#6B7280] dark:text-[#A1A1AA]">
                (~{totals.exchanges} ADA 15 g choices · {totals.fiber} g fiber)
              </span>
            </p>
          </div>
          {plate.length > 0 && (
            <button type="button" onClick={() => setPlate([])} className="text-[12px] font-medium text-[#B91C1C] hover:underline">
              Clear plate
            </button>
          )}
        </div>

        {plate.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-[#6B7280]">Tap "+ Add" on any Filipino food below to build your plate.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {plate.map((item) => {
              const food = FILIPINO_CARB_FOODS.find((f) => f.id === item.foodId);
              if (!food) return null;
              return (
                <div key={item.foodId} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-2 text-[13px] dark:border-[#27272A] dark:bg-[#18181B]">
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-[#111827] dark:text-[#FAFAFA]">{food.name}</span>
                    <span className="ml-2 text-[11.5px] text-[#6B7280]">({food.servingLabel})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPlate((prev) =>
                          prev
                            .map((p) => (p.foodId === item.foodId ? { ...p, servings: +(p.servings - 0.5).toFixed(1) } : p))
                            .filter((p) => p.servings > 0),
                        )
                      }
                      className="h-7 w-7 rounded border border-[#E5E7EB] font-mono text-[13px] dark:border-[#3F3F46]"
                    >
                      −
                    </button>
                    <span className="w-10 text-center font-mono text-[12.5px]">{item.servings}×</span>
                    <button
                      type="button"
                      onClick={() => addToPlate(item.foodId)}
                      className="h-7 w-7 rounded border border-[#E5E7EB] font-mono text-[13px] dark:border-[#3F3F46]"
                    >
                      +
                    </button>
                    <span className="w-14 text-right font-mono font-semibold">{Math.round(food.carbsG * item.servings)} g</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <DisclaimerBox />
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Filipino food (rice, pandesal, pancit, mango, sinigang)…"
            className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FFFFFF] pl-9 pr-3 text-[13px] outline-none focus:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B]"
          />
        </div>
        <select value={group} onChange={(e) => setGroup(e.target.value as typeof group)} className="h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3 text-[13px] dark:border-[#27272A] dark:bg-[#09090B]">
          {groups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      <div className="grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {filtered.map((food) => (
          <div key={food.id} className="flex items-start justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-3 text-[12.5px] dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">{food.name}</p>
              <p className="text-[11.5px] text-[#6B7280] dark:text-[#A1A1AA]">{food.servingLabel}</p>
              <p className="mt-1 font-mono text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                ~{food.carbsG} g carbs · {food.fiberG} g fiber
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">{food.note}</p>
            </div>
            <button
              type="button"
              onClick={() => addToPlate(food.id)}
              className="shrink-0 rounded border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-[11.5px] font-semibold hover:border-[#111827] dark:border-[#3F3F46] dark:bg-[#09090B]"
            >
              + Add
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. RENAL DIET POTASSIUM & PHOSPHORUS CHECKER (FILIPINO FOOD DATABASE)
 * ========================================================================== */
function RenalDietCalc() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'All' | RenalFoodGroup>('All');
  const [flagFilter, setFlagFilter] = useState<'all' | 'low' | 'moderate' | 'high'>('all');
  const [kTarget, setKTarget] = useState('2000');
  const [pTarget, setPTarget] = useState('900');
  const [dayItems, setDayItems] = useState<Array<{ foodId: string; servings: number }>>([
    { foodId: 'white-rice-1cup', servings: 2 },
    { foodId: 'sayote-halfcup', servings: 1 },
    { foodId: 'egg-white-2pcs', servings: 1 },
  ]);

  const groups: Array<'All' | RenalFoodGroup> = [
    'All',
    'Staples & Grains',
    'Vegetables',
    'Fruits',
    'Proteins & Ulam',
    'Beverages & Condiments',
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FILIPINO_RENAL_FOODS.filter((f) => {
      if (group !== 'All' && f.group !== group) return false;
      if (flagFilter !== 'all' && f.potassiumFlag !== flagFilter) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.note.toLowerCase().includes(q);
    });
  }, [query, group, flagFilter]);

  const addFood = (foodId: string) => {
    setDayItems((prev) => {
      const ex = prev.find((i) => i.foodId === foodId);
      if (ex) return prev.map((i) => (i.foodId === foodId ? { ...i, servings: +(i.servings + 1).toFixed(1) } : i));
      return [...prev, { foodId, servings: 1 }];
    });
  };

  const totals = useMemo(() => {
    let k = 0;
    let p = 0;
    for (const item of dayItems) {
      const food = FILIPINO_RENAL_FOODS.find((f) => f.id === item.foodId);
      if (!food) continue;
      k += food.potassiumMg * item.servings;
      p += food.phosphorusMg * item.servings;
    }
    return { k: Math.round(k), p: Math.round(p) };
  }, [dayItems]);

  const kLim = Math.max(500, parseInt(kTarget, 10) || 2000);
  const pLim = Math.max(300, parseInt(pTarget, 10) || 900);

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6B7280]">Running Potassium (K)</p>
            <p className={`mt-0.5 font-mono text-[24px] font-bold tabular-nums ${totals.k > kLim ? 'text-[#B91C1C]' : 'text-[#111827] dark:text-[#FAFAFA]'}`}>
              {totals.k.toLocaleString()} <span className="text-[13px] font-normal text-[#6B7280]">/ {kLim.toLocaleString()} mg ref</span>
            </p>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#27272A]">
              <div className={`h-full ${totals.k > kLim ? 'bg-[#DC2626]' : 'bg-[#15803D]'}`} style={{ width: `${Math.min(100, (totals.k / kLim) * 100)}%` }} />
            </div>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6B7280]">Running Phosphorus (P)</p>
            <p className={`mt-0.5 font-mono text-[24px] font-bold tabular-nums ${totals.p > pLim ? 'text-[#B91C1C]' : 'text-[#111827] dark:text-[#FAFAFA]'}`}>
              {totals.p.toLocaleString()} <span className="text-[13px] font-normal text-[#6B7280]">/ {pLim.toLocaleString()} mg ref</span>
            </p>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#27272A]">
              <div className={`h-full ${totals.p > pLim ? 'bg-[#DC2626]' : 'bg-[#2563EB]'}`} style={{ width: `${Math.min(100, (totals.p / pLim) * 100)}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px]">
          <label className="inline-flex items-center gap-1.5">
            <span className="text-[#6B7280]">Daily K ref (mg):</span>
            <input type="number" value={kTarget} onChange={(e) => setKTarget(e.target.value)} className="h-7 w-20 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 font-mono dark:border-[#3F3F46] dark:bg-[#18181B]" />
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span className="text-[#6B7280]">Daily P ref (mg):</span>
            <input type="number" value={pTarget} onChange={(e) => setPTarget(e.target.value)} className="h-7 w-20 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 font-mono dark:border-[#3F3F46] dark:bg-[#18181B]" />
          </label>
          {dayItems.length > 0 && (
            <button type="button" onClick={() => setDayItems([])} className="ml-auto font-medium text-[#B91C1C] hover:underline">
              Clear day
            </button>
          )}
        </div>

        {dayItems.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {dayItems.map((it) => {
              const food = FILIPINO_RENAL_FOODS.find((f) => f.id === it.foodId);
              if (!food) return null;
              return (
                <div key={it.foodId} className="flex items-center justify-between gap-2 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-1.5 text-[12.5px] dark:border-[#27272A] dark:bg-[#18181B]">
                  <span className="truncate font-medium">{food.name} ({it.servings}×)</span>
                  <div className="flex items-center gap-3 font-mono text-[11.5px]">
                    <span>K: {Math.round(food.potassiumMg * it.servings)} mg</span>
                    <span>P: {Math.round(food.phosphorusMg * it.servings)} mg</span>
                    <button type="button" onClick={() => setDayItems((p) => p.filter((x) => x.foodId !== it.foodId))} className="text-[#9CA3AF] hover:text-[#DC2626]">
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <DisclaimerBox />
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Filipino food (sayote, buko, banana, bangus)…"
            className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FFFFFF] pl-9 pr-3 text-[13px] outline-none focus:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B]"
          />
        </div>
        <select value={group} onChange={(e) => setGroup(e.target.value as typeof group)} className="h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3 text-[12.5px] dark:border-[#27272A] dark:bg-[#09090B]">
          {groups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <select value={flagFilter} onChange={(e) => setFlagFilter(e.target.value as typeof flagFilter)} className="h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3 text-[12.5px] dark:border-[#27272A] dark:bg-[#09090B]">
          <option value="all">All K levels</option>
          <option value="low">Low K (≤150 mg)</option>
          <option value="moderate">Moderate K</option>
          <option value="high">High K (&gt;200 mg)</option>
        </select>
      </div>

      <div className="grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {filtered.map((food) => {
          const badge =
            food.potassiumFlag === 'low'
              ? 'bg-[#DCFCE7] text-[#166534]'
              : food.potassiumFlag === 'moderate'
                ? 'bg-[#FEF3C7] text-[#92400E]'
                : 'bg-[#FEE2E2] text-[#B91C1C]';
          return (
            <div key={food.id} className="flex items-start justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-3 text-[12.5px] dark:border-[#27272A] dark:bg-[#18181B]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">{food.name}</p>
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${badge}`}>
                    {food.potassiumFlag} K
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6B7280]">{food.servingLabel}</p>
                <p className="mt-1 font-mono text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  K: ~{food.potassiumMg} mg · P: ~{food.phosphorusMg} mg
                </p>
                <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">{food.note}</p>
              </div>
              <button
                type="button"
                onClick={() => addFood(food.id)}
                className="shrink-0 rounded border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-[11.5px] font-semibold hover:border-[#111827] dark:border-[#3F3F46] dark:bg-[#09090B]"
              >
                + Add
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. GESTATIONAL DIABETES RISK & INFO CHECKER
 * ========================================================================== */
const GDM_FACTORS = [
  { id: 'prior-gdm', label: 'History of gestational diabetes in a previous pregnancy', weight: 3 },
  { id: 'bmi', label: 'Pre-pregnancy BMI ≥ 23 (Asian overweight) or ≥ 25 (obese)', weight: 2 },
  { id: 'family', label: 'First-degree relative (parent or sibling) with type 2 diabetes', weight: 2 },
  { id: 'pcos', label: 'History of PCOS or insulin resistance', weight: 2 },
  { id: 'macrosomia', label: 'Previous baby weighing ≥ 4.0 kg (8.8 lb) at birth', weight: 2 },
  { id: 'age', label: 'Age 25 or older (especially 35+)', weight: 1 },
  { id: 'bp', label: 'History of high blood pressure or elevated fasting blood sugar before pregnancy', weight: 2 },
];

function GdmRiskCalc() {
  const [checked, setChecked] = useState<string[]>([]);
  const toggle = (id: string) => setChecked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const score = GDM_FACTORS.reduce((acc, f) => (checked.includes(f.id) ? acc + f.weight : acc), 0);
  const tier =
    score >= 4 || checked.includes('prior-gdm')
      ? {
          title: 'Higher Educational Risk Factor Profile',
          color: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]',
          guidance:
            'Multiple standard GDM risk factors are present. OB-GYNs often discuss early glucose screening at your first prenatal visit—in addition to standard 24–28 week OGTT testing if the early test is normal.',
        }
      : score >= 2
        ? {
            title: 'Moderate Educational Risk Factor Profile',
            color: 'bg-[#EFF6FF] text-[#1E40AF] dark:bg-[#1E3A8A]/40 dark:text-[#BFDBFE]',
            guidance:
              'One or more standard risk factors are present. Discuss optimal timing for your 75 g Oral Glucose Tolerance Test (OGTT) with your OB-GYN.',
          }
        : {
            title: 'Baseline Prenatal Screening Profile',
            color: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D]/40 dark:text-[#BBF7D0]',
            guidance:
              'Even with fewer listed risk factors, universal screening (typically a 75 g OGTT at 24–28 weeks of gestation) is standard in Philippine prenatal care because Southeast Asian ethnicity carries baseline insulin-resistance risk.',
          };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#4B5563] dark:text-[#D4D4D8]">
        Select any educational risk factors that apply to you. This questionnaire is strictly informational and is <strong>not</strong> a medical diagnosis.
      </p>
      <div className="space-y-2">
        {GDM_FACTORS.map((f) => {
          const on = checked.includes(f.id);
          return (
            <label
              key={f.id}
              className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-[13.5px] ${
                on ? 'border-[#111827] bg-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#18181B]' : 'border-[#E5E7EB] bg-[#FAF9F6] dark:border-[#27272A] dark:bg-[#09090B]'
              }`}
            >
              <input type="checkbox" checked={on} onChange={() => toggle(f.id)} className="h-4 w-4 accent-[#111827]" />
              <span>{f.label}</span>
            </label>
          );
        })}
      </div>

      <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
        <span className={`inline-block rounded-full px-3 py-1 text-[12px] font-semibold ${tier.color}`}>{tier.title}</span>
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#D4D4D8]">{tier.guidance}</p>
        <p className="mt-2 text-[12.5px] font-medium text-[#111827] dark:text-[#FAFAFA]">
          Important: Only a laboratory glucose test ordered and interpreted by your OB-GYN can diagnose or rule out gestational diabetes.
        </p>
        <DisclaimerBox />
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. BLOOD PRESSURE CATEGORY CHECKER (AHA/ACC)
 * ========================================================================== */
function BloodPressureCalc() {
  const [sys, setSys] = useState('118');
  const [dia, setDia] = useState('76');

  const res = useMemo(() => {
    const s = parseInt(sys, 10);
    const d = parseInt(dia, 10);
    if (!Number.isFinite(s) || !Number.isFinite(d) || s < 50 || d < 30 || s > 300 || d > 200) return null;

    if (s > 180 || d > 120) {
      return {
        cat: 'Hypertensive Crisis Range (>180 / >120 mmHg)',
        cls: 'bg-[#FEE2E2] text-[#991B1B]',
        desc: 'If you have chest pain, shortness of breath, back pain, numbness/weakness, vision changes, or difficulty speaking, seek emergency medical care immediately. If without symptoms, wait 5 minutes, recheck, and contact a physician urgently.',
      };
    }
    if (s >= 140 || d >= 90) {
      return {
        cat: 'Stage 2 High Blood Pressure Range (≥140 or ≥90 mmHg)',
        cls: 'bg-[#FEE2E2] text-[#991B1B]',
        desc: 'Falls in the AHA/ACC Stage 2 range. Log repeated seated readings over several days and share them with your physician for formal evaluation and management.',
      };
    }
    if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) {
      return {
        cat: 'Stage 1 High Blood Pressure Range (130–139 or 80–89 mmHg)',
        cls: 'bg-[#FEF3C7] text-[#92400E]',
        desc: 'Falls in the AHA/ACC Stage 1 range. Clinicians typically review repeated home logs, lifestyle habits (sodium, activity, sleep), and overall cardiovascular risk.',
      };
    }
    if (s >= 120 && s <= 129 && d < 80) {
      return {
        cat: 'Elevated Blood Pressure Range (120–129 and <80 mmHg)',
        cls: 'bg-[#FEF9C3] text-[#854D0E]',
        desc: 'Systolic reading is mildly above optimal while diastolic is below 80. Preventive habits (reducing patis/toyo/processed sodium and walking regularly) are often emphasized.',
      };
    }
    return {
      cat: 'Normal Blood Pressure Range (<120 and <80 mmHg)',
      cls: 'bg-[#DCFCE7] text-[#166534]',
      desc: 'Falls within the standard AHA/ACC normal adult range. Keep up healthy habits and routine preventive checkups.',
    };
  }, [sys, dia]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLS}>Systolic (Top number, mmHg)</label>
          <input type="number" min={60} max={260} value={sys} onChange={(e) => setSys(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <label className={LABEL_CLS}>Diastolic (Bottom number, mmHg)</label>
          <input type="number" min={40} max={160} value={dia} onChange={(e) => setDia(e.target.value)} className={INPUT_CLS} />
        </div>
      </div>

      {res && (
        <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
          <p className="font-mono text-[22px] font-bold text-[#111827] dark:text-[#FAFAFA]">
            {sys} / {dia} mmHg
          </p>
          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-[12px] font-semibold ${res.cls}`}>
            {res.cat}
          </span>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#D4D4D8]">{res.desc}</p>
          <DisclaimerBox />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 8. BMI + WAIST-TO-HEIGHT RATIO CALCULATOR (WHO ASIAN-PACIFIC CUTOFFS)
 * ========================================================================== */
function BmiWhtrCalc() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weight, setWeight] = useState('64');
  const [height, setHeight] = useState('165');
  const [waist, setWaist] = useState('80');

  const res = useMemo(() => {
    const w = parseFloat(weight) || 0;
    const h = parseFloat(height) || 0;
    const wst = parseFloat(waist) || 0;
    if (w <= 0 || h <= 0) return null;

    const wKg = unit === 'imperial' ? w * 0.453592 : w;
    const hCm = unit === 'imperial' ? h * 2.54 : h;
    const wCm = unit === 'imperial' ? wst * 2.54 : wst;

    const hM = hCm / 100;
    const bmi = wKg / (hM * hM);
    const whtr = wCm > 0 ? wCm / hCm : null;

    const asianCat =
      bmi < 18.5
        ? 'Underweight (<18.5)'
        : bmi < 23.0
          ? 'Normal — Asian WHO (18.5–22.9)'
          : bmi < 25.0
            ? 'Overweight / At Risk — Asian WHO (23.0–24.9)'
            : bmi < 30.0
              ? 'Obese Class I — Asian WHO (25.0–29.9)'
              : 'Obese Class II — Asian WHO (≥30.0)';

    const globalCat =
      bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

    const whtrNote =
      whtr === null
        ? null
        : whtr < 0.4
          ? 'Below typical range (<0.40)'
          : whtr < 0.5
            ? 'Healthy central adiposity range (<0.50)'
            : whtr < 0.6
              ? 'Increased central adiposity range (0.50–0.59)'
              : 'High central adiposity range (≥0.60)';

    return { bmi, asianCat, globalCat, whtr, whtrNote };
  }, [unit, weight, height, waist]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <div className="inline-flex rounded border border-[#E5E7EB] text-[12px] dark:border-[#27272A]">
          <button type="button" onClick={() => setUnit('metric')} className={`px-3 py-1 ${unit === 'metric' ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-[#6B7280]'}`}>
            Metric (kg / cm)
          </button>
          <button type="button" onClick={() => setUnit('imperial')} className={`px-3 py-1 ${unit === 'imperial' ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-[#6B7280]'}`}>
            Imperial (lb / in)
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={LABEL_CLS}>Weight ({unit === 'metric' ? 'kg' : 'lb'})</label>
          <input type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <label className={LABEL_CLS}>Height ({unit === 'metric' ? 'cm' : 'inches'})</label>
          <input type="number" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} className={INPUT_CLS} />
        </div>
        <div>
          <label className={LABEL_CLS}>Waist Circumference ({unit === 'metric' ? 'cm' : 'inches'})</label>
          <input type="number" step="0.1" value={waist} onChange={(e) => setWaist(e.target.value)} className={INPUT_CLS} />
        </div>
      </div>

      {res && (
        <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#09090B]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
              <p className="font-mono text-[11px] uppercase text-[#6B7280]">Body Mass Index (BMI)</p>
              <p className="mt-1 font-mono text-[26px] font-bold text-[#111827] dark:text-[#FAFAFA]">{res.bmi.toFixed(1)}</p>
              <p className="mt-1 text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{res.asianCat}</p>
              <p className="mt-0.5 text-[11.5px] text-[#6B7280]">Global WHO reference: {res.globalCat}</p>
            </div>
            <div className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
              <p className="font-mono text-[11px] uppercase text-[#6B7280]">Waist-to-Height Ratio (WHtR)</p>
              <p className="mt-1 font-mono text-[26px] font-bold text-[#111827] dark:text-[#FAFAFA]">
                {res.whtr !== null ? res.whtr.toFixed(2) : '—'}
              </p>
              <p className="mt-1 text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                {res.whtrNote || 'Enter waist measurement'}
              </p>
              <p className="mt-0.5 text-[11.5px] text-[#6B7280]">Public-health rule of thumb: keep waist &lt; half your height (&lt;0.50)</p>
            </div>
          </div>
          <DisclaimerBox />
        </div>
      )}
    </div>
  );
}

export function HealthCalculatorWorkspace({ slug }: { slug: string }) {
  switch (slug) {
    case 'protein-needs-calculator':
      return <ProteinNeedsCalc />;
    case 'menopause-symptom-timeline-estimator':
      return <MenopauseEstimatorCalc />;
    case 'pcos-symptom-cycle-tracker':
      return <PcosTrackerCalc />;
    case 'diabetes-carb-counting-helper':
      return <DiabetesCarbCalc />;
    case 'renal-diet-potassium-phosphorus-checker':
      return <RenalDietCalc />;
    case 'gestational-diabetes-risk-checker':
      return <GdmRiskCalc />;
    case 'blood-pressure-category-checker':
      return <BloodPressureCalc />;
    case 'bmi-waist-to-height-calculator':
      return <BmiWhtrCalc />;
    default:
      return null;
  }
}
