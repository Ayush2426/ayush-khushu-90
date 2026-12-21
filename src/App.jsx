import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Calendar,
  Check,
  Droplets,
  Flame,
  Heart,
  Minus,
  Plus,
  Send,
  Sparkles,
  Trophy,
  User,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

const ROW_ID = "ayush-khushu";
const LOCAL_KEY = "ayush-khushu-90-tracker-v1";
const TOTAL_DAYS = 90;
const WATER_STEP = 250;
const WATER_GOAL = 2000;

const HABITS = [
  { key: "noSugar", label: "No Sugar", sub: "Zero refined sugar & sweets", icon: Ban },
  { key: "noPalmOil", label: "No Palm Oil", sub: "Check labels & packaged food", icon: Sparkles },
  { key: "noJunk", label: "No Junk Food", sub: "Skip fried, fast & ultra-processed", icon: Flame },
];

const MILESTONES = [
  { day: 7, title: "First Spark", msg: "One full week clean together" },
  { day: 14, title: "Craving Breaker", msg: "Two weeks of real discipline" },
  { day: 30, title: "One Month Strong", msg: "A whole month reset locked in" },
  { day: 60, title: "Power Couple", msg: "Two-thirds done, unstoppable" },
  { day: 90, title: "90-Day Legends", msg: "Completed the full reset" },
];

const QUICK_NOTES = ["Proud of you", "We got this", "Stay strong", "Drink water"];

const todayISO = () => new Date().toISOString().split("T")[0];

const emptyPerson = () => ({
  noSugar: false,
  noPalmOil: false,
  noJunk: false,
  water: 0,
  note: "",
});

const getDayEntry = (days, dayNum) => {
  const existing = days?.[dayNum] || {};
  return {
    ayush: { ...emptyPerson(), ...(existing.ayush || {}) },
    khushu: { ...emptyPerson(), ...(existing.khushu || {}) },
  };
};

const getScore = (person) => {
  let score = 0;
  if (person.noSugar) score += 1;
  if (person.noPalmOil) score += 1;
  if (person.noJunk) score += 1;
  if (person.water >= WATER_GOAL) score += 1;
  return score;
};

const isPerfectDay = (person) => getScore(person) === 4;

const calcCurrentDay = (startDate) => {
  const start = new Date(`${startDate}T00:00:00`);
  const now = new Date(`${todayISO()}T00:00:00`);
  const diff = Math.floor((now - start) / 86400000) + 1;
  return Math.min(Math.max(diff, 1), TOTAL_DAYS);
};

const calcStreak = (days, upToDay, matcher) => {
  let streak = 0;
  for (let d = upToDay; d >= 1; d -= 1) {
    if (matcher(getDayEntry(days, d))) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
};

const loadLocal = () => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return { start_date: todayISO(), days: {} };
};

const saveLocal = (state) => {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
};

function DualProgressRings({ ayushPct, khushuPct }) {
  const outerR = 42;
  const innerR = 30;
  const outerC = 2 * Math.PI * outerR;
  const innerC = 2 * Math.PI * innerR;
  const outerOffset = outerC - (ayushPct / 100) * outerC;
  const innerOffset = innerC - (khushuPct / 100) * innerC;

  return (
    <div className="relative flex h-24 w-24 items-center justify-center shrink-0">
      <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
        <circle cx="50" cy="50" r={outerR} fill="none" stroke="#2a2a2a" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={outerR}
          fill="none"
          stroke="#f97316"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={outerC}
          strokeDashoffset={outerOffset}
          className="transition-all duration-500"
        />
        <circle cx="50" cy="50" r={innerR} fill="none" stroke="#2a2a2a" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={innerR}
          fill="none"
          stroke="#fb7185"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={innerC}
          strokeDashoffset={innerOffset}
          className="transition-all duration-500"
        />
      </svg>
      <Heart className="h-5 w-5 text-amber-400 fill-amber-400/20 absolute" />
    </div>
  );
}

function PersonPanel({
  personKey,
  name,
  accent,
  data,
  onToggleHabit,
  onChangeWater,
  onSaveNote,
}) {
  const [noteDraft, setNoteDraft] = useState(data.note || "");
  const isAyush = personKey === "ayush";
  const ringClass = isAyush ? "border-orange-500/30" : "border-rose-400/30";
  const badgeBg = isAyush ? "bg-orange-500/15 text-orange-400" : "bg-rose-400/15 text-rose-300";
  const activeBg = isAyush ? "bg-orange-500 border-orange-400 text-black" : "bg-rose-400 border-rose-300 text-black";
  const segActive = isAyush ? "bg-orange-500" : "bg-rose-400";
  const score = getScore(data);
  const waterSteps = Math.min(Math.round(data.water / WATER_STEP), 8);

  useEffect(() => {
    setNoteDraft(data.note || "");
  }, [data.note]);

  return (
    <section className={`rounded-2xl bg-[#1c1c1c] border ${ringClass} p-4 sm:p-5 space-y-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl font-bold text-sm ${badgeBg}`}>
            {name[0]}
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">{name}</h2>
            <p className="text-xs text-neutral-400">{score} / 4 completed</p>
          </div>
        </div>
        {score === 4 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-300">
            <Check className="h-3.5 w-3.5" /> Clean Day
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {HABITS.map(({ key, label, sub, icon: Icon }) => {
          const checked = Boolean(data[key]);
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleHabit(personKey, key)}
              className={`w-full min-h-[54px] flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${checked
                  ? "bg-neutral-800/90 border-neutral-600"
                  : "bg-[#151515] border-neutral-800 hover:border-neutral-700"
                }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${checked ? activeBg : "bg-neutral-900 border-neutral-700 text-neutral-400"
                    }`}
                >
                  {checked ? <Check className="h-4 w-4 stroke-[2.5]" /> : <Icon className="h-4 w-4" />}
                </span>
                <div>
                  <div className={`text-sm font-medium ${checked ? "text-white" : "text-neutral-200"}`}>
                    {label}
                  </div>
                  <div className="text-xs text-neutral-500">{sub}</div>
                </div>
              </div>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${checked ? badgeBg : "bg-neutral-800 text-neutral-500"
                  }`}
              >
                {checked ? "Done" : "Tap"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#151515] border border-neutral-800 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4" style={{ color: accent }} />
            <span className="text-sm font-medium text-white">Water Goal</span>
          </div>
          <span className="text-xs font-semibold tabular-nums text-neutral-300">
            {(data.water / 1000).toFixed(2)}L / 2.00L
          </span>
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {Array.from({ length: 8 }).map((_, idx) => {
            const targetMl = (idx + 1) * WATER_STEP;
            const filled = idx < waterSteps;
            return (
              <button
                key={targetMl}
                type="button"
                aria-label={`Set water to ${targetMl} ml`}
                onClick={() => onChangeWater(personKey, data.water === targetMl ? targetMl - WATER_STEP : targetMl)}
                className={`h-10 rounded-lg transition active:scale-95 ${filled ? segActive : "bg-neutral-800 hover:bg-neutral-700"
                  }`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeWater(personKey, Math.max(0, data.water - WATER_STEP))}
            className="h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-sm font-medium flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <Minus className="h-4 w-4" /> 250ml
          </button>
          <button
            type="button"
            onClick={() => onChangeWater(personKey, Math.min(3500, data.water + WATER_STEP))}
            className="h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-sm font-medium flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> 250ml
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-[#151515] border border-neutral-800 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Daily Note for Today</span>
          <div className="flex flex-wrap gap-1.5 justify-end">
            {QUICK_NOTES.slice(0, 2).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  const next = noteDraft ? `${noteDraft} · ${chip}` : chip;
                  setNoteDraft(next);
                  onSaveNote(personKey, next);
                }}
                className="rounded-full bg-neutral-800 px-2 py-0.5 text-[11px] text-neutral-300 hover:bg-neutral-700"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSaveNote(personKey, noteDraft);
            }}
            placeholder={`Write a note as ${name}...`}
            className="flex-1 min-w-0 h-11 rounded-xl bg-neutral-900 border border-neutral-800 px-3 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600"
          />
          <button
            type="button"
            onClick={() => onSaveNote(personKey, noteDraft)}
            className="h-11 w-11 shrink-0 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white flex items-center justify-center active:scale-95"
            aria-label="Save note"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_NOTES.slice(2).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                const next = noteDraft ? `${noteDraft} · ${chip}` : chip;
                setNoteDraft(next);
                onSaveNote(personKey, next);
              }}
              className="rounded-full bg-neutral-800 px-2.5 py-1 text-[11px] text-neutral-300 hover:bg-neutral-700"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [tracker, setTracker] = useState(loadLocal);
  const [tab, setTab] = useState("together");
  const [selectedDay, setSelectedDay] = useState(() => calcCurrentDay(loadLocal().start_date));
  const [syncStatus, setSyncStatus] = useState(isSupabaseConfigured ? "connecting" : "local");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const writeTimer = useRef(null);

  const currentDay = calcCurrentDay(tracker.start_date);
  const dayData = getDayEntry(tracker.days, selectedDay);

  // Initial load + realtime subscription
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let active = true;
    const fetchInitial = async () => {
      const { data, error } = await supabase
        .from("tracker_state")
        .select("start_date, days")
        .eq("id", ROW_ID)
        .single();

      if (!active) return;
      if (error || !data) {
        setSyncStatus("offline");
        return;
      }
      const next = { start_date: data.start_date, days: data.days || {} };
      setTracker(next);
      saveLocal(next);
      setSelectedDay(calcCurrentDay(next.start_date));
      setSyncStatus("live");
    };

    fetchInitial();

    const channel = supabase
      .channel("tracker-sync")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tracker_state", filter: `id=eq.${ROW_ID}` },
        (payload) => {
          const next = {
            start_date: payload.new.start_date,
            days: payload.new.days || {},
          };
          setTracker(next);
          saveLocal(next);
          setSyncStatus("live");
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const persistTracker = (nextState) => {
    setTracker(nextState);
    saveLocal(nextState);

    if (!isSupabaseConfigured || !supabase) return;

    clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(async () => {
      const { error } = await supabase
        .from("tracker_state")
        .update({
          start_date: nextState.start_date,
          days: nextState.days,
          updated_at: new Date().toISOString(),
        })
        .eq("id", ROW_ID);
      setSyncStatus(error ? "offline" : "live");
    }, 150);
  };

  const updatePersonField = (personKey, updater) => {
    const existingDay = getDayEntry(tracker.days, selectedDay);
    const updatedPerson = updater(existingDay[personKey]);
    const nextState = {
      ...tracker,
      days: {
        ...tracker.days,
        [selectedDay]: {
          ...existingDay,
          [personKey]: updatedPerson,
        },
      },
    };
    persistTracker(nextState);
  };

  const handleToggleHabit = (personKey, habitKey) => {
    updatePersonField(personKey, (prev) => ({ ...prev, [habitKey]: !prev[habitKey] }));
  };

  const handleChangeWater = (personKey, ml) => {
    updatePersonField(personKey, (prev) => ({ ...prev, water: ml }));
  };

  const handleSaveNote = (personKey, note) => {
    updatePersonField(personKey, (prev) => ({ ...prev, note }));
  };

  const handleStartDateChange = (newDate) => {
    if (!newDate) return;
    const nextState = { ...tracker, start_date: newDate };
    persistTracker(nextState);
    setSelectedDay(calcCurrentDay(newDate));
    setShowDatePicker(false);
  };

  const stats = useMemo(() => {
    const ayushStreak = calcStreak(tracker.days, currentDay, (d) => isPerfectDay(d.ayush));
    const khushuStreak = calcStreak(tracker.days, currentDay, (d) => isPerfectDay(d.khushu));
    const coupleStreak = calcStreak(
      tracker.days,
      currentDay,
      (d) => isPerfectDay(d.ayush) && isPerfectDay(d.khushu)
    );
    const ayushPct = Math.round((getScore(dayData.ayush) / 4) * 100);
    const khushuPct = Math.round((getScore(dayData.khushu) / 4) * 100);
    return { ayushStreak, khushuStreak, coupleStreak, ayushPct, khushuPct };
  }, [tracker.days, currentDay, dayData]);

  const heatmapColor = (dayNum) => {
    const d = getDayEntry(tracker.days, dayNum);
    const a = isPerfectDay(d.ayush);
    const k = isPerfectDay(d.khushu);
    if (a && k) return "bg-amber-400 text-black";
    if (a) return "bg-orange-500 text-black";
    if (k) return "bg-rose-400 text-black";
    if (getScore(d.ayush) > 0 || getScore(d.khushu) > 0) return "bg-neutral-700 text-neutral-200";
    return "bg-neutral-900 text-neutral-500";
  };

  const navItems = [
    { id: "ayush", label: "Ayush", icon: User },
    { id: "together", label: "Together", icon: Users },
    { id: "khushu", label: "Khushu", icon: Heart },
  ];

  return (
    <div className="min-h-screen bg-[#121212] text-neutral-100 pb-24 md:pb-10">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#121212]/90 backdrop-blur-md border-b border-neutral-800/80">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight truncate">
                Ayush & Khushu
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${syncStatus === "live"
                    ? "bg-emerald-500/15 text-emerald-400"
                    : syncStatus === "local"
                      ? "bg-amber-400/15 text-amber-300"
                      : "bg-neutral-800 text-neutral-400"
                  }`}
              >
                {syncStatus === "live" ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {syncStatus === "live" ? "Live" : syncStatus === "local" ? "Local" : "Sync"}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500">90-Day Clean Reset</p>
          </div>

          {/* Desktop segmented switcher */}
          <div className="hidden md:flex items-center rounded-xl bg-[#1c1c1c] border border-neutral-800 p-1 gap-1">
            {navItems.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${tab === id ? "bg-neutral-800 text-white" : "text-neutral-400 hover:text-white"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Start date picker toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDatePicker((v) => !v)}
              className="h-10 px-3 rounded-xl bg-[#1c1c1c] border border-neutral-800 text-xs font-medium text-neutral-300 flex items-center gap-1.5 hover:border-neutral-700"
            >
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">{tracker.start_date}</span>
              <span className="sm:hidden">Start</span>
            </button>
            {showDatePicker && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#1c1c1c] border border-neutral-700 p-3 shadow-xl space-y-2">
                <label className="block text-xs text-neutral-400">Day 1 Start Date</label>
                <input
                  type="date"
                  value={tracker.start_date}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full h-10 rounded-lg bg-neutral-900 border border-neutral-700 px-2.5 text-sm text-white"
                />
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {/* Local mode banner */}
        {syncStatus === "local" && (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            Running in local preview mode. Add <code className="font-mono">VITE_SUPABASE_URL</code> and{" "}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in Vercel to turn on live sync between both phones.
          </div>
        )}

        {/* Hero Bento Strip */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#1c1c1c] border border-neutral-800 p-4 flex flex-col justify-between">
            <span className="text-xs text-neutral-400">Viewing Day</span>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold tabular-nums text-white">{selectedDay}</span>
              <span className="text-sm text-neutral-500">/ {TOTAL_DAYS}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDay(currentDay)}
              className="mt-2 text-left text-[11px] font-medium text-amber-400 hover:underline"
            >
              {selectedDay === currentDay ? "Today" : `Jump to today (Day ${currentDay})`}
            </button>
          </div>

          <div className="rounded-2xl bg-[#1c1c1c] border border-neutral-800 p-4 flex flex-col justify-between">
            <span className="text-xs text-neutral-400">Couple Streak</span>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold tabular-nums text-amber-400">{stats.coupleStreak}</span>
              <span className="text-sm text-neutral-500">days</span>
            </div>
            <div className="mt-2 text-[11px] text-neutral-400">
              A: <span className="text-orange-400 font-medium">{stats.ayushStreak}d</span> · K:{" "}
              <span className="text-rose-300 font-medium">{stats.khushuStreak}d</span>
            </div>
          </div>

          <div className="col-span-2 md:col-span-1 rounded-2xl bg-[#1c1c1c] border border-neutral-800 p-4 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs text-neutral-400">Day {selectedDay} Rings</span>
              <div className="text-sm text-orange-400 font-medium">Ayush · {stats.ayushPct}%</div>
              <div className="text-sm text-rose-300 font-medium">Khushu · {stats.khushuPct}%</div>
            </div>
            <DualProgressRings ayushPct={stats.ayushPct} khushuPct={stats.khushuPct} />
          </div>
        </section>

        {/* Checklists */}
        <section
          className={
            tab === "together" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "max-w-xl mx-auto"
          }
        >
          {(tab === "together" || tab === "ayush") && (
            <PersonPanel
              personKey="ayush"
              name="Ayush"
              accent="#f97316"
              data={dayData.ayush}
              onToggleHabit={handleToggleHabit}
              onChangeWater={handleChangeWater}
              onSaveNote={handleSaveNote}
            />
          )}
          {(tab === "together" || tab === "khushu") && (
            <PersonPanel
              personKey="khushu"
              name="Khushu"
              accent="#fb7185"
              data={dayData.khushu}
              onToggleHabit={handleToggleHabit}
              onChangeWater={handleChangeWater}
              onSaveNote={handleSaveNote}
            />
          )}
        </section>

        {/* 90-Day Tap-Ready Heatmap */}
        <section className="rounded-2xl bg-[#1c1c1c] border border-neutral-800 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">90-Day Journey Map</h3>
              <p className="text-xs text-neutral-400">
                Day {selectedDay}: Ayush {getScore(dayData.ayush)}/4 · Khushu {getScore(dayData.khushu)}/4
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-neutral-400">
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-orange-500 inline-block" /> Ayush
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-rose-400 inline-block" /> Khushu
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-amber-400 inline-block" /> Both
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5 min-w-[320px]">
              {Array.from({ length: TOTAL_DAYS }).map((_, i) => {
                const dayNum = i + 1;
                const isSelected = dayNum === selectedDay;
                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDay(dayNum)}
                    className={`h-8 rounded-md text-[10px] font-semibold tabular-nums transition active:scale-95 ${heatmapColor(
                      dayNum
                    )} ${isSelected ? "ring-2 ring-white ring-offset-1 ring-offset-[#1c1c1c]" : ""}`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Milestones Strip */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 px-1">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Milestones</h3>
          </div>
          <div className="flex md:grid md:grid-cols-5 gap-3 overflow-x-auto snap-x snap-mandatory pb-2">
            {MILESTONES.map((m) => {
              const unlocked = stats.coupleStreak >= m.day || currentDay > m.day;
              return (
                <div
                  key={m.day}
                  className={`min-w-[165px] md:min-w-0 snap-start rounded-2xl border p-3.5 space-y-1 ${unlocked
                      ? "bg-amber-400/10 border-amber-400/30"
                      : "bg-[#1c1c1c] border-neutral-800"
                    }`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-400">
                    Day {m.day}
                  </div>
                  <div className="text-sm font-semibold text-white">{m.title}</div>
                  <div className="text-xs text-neutral-400">{m.msg}</div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Mobile Sticky Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#181818]/95 backdrop-blur-md border-t border-neutral-800 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-3 gap-2">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${active ? "bg-neutral-800 text-white" : "text-neutral-400"
                  }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}