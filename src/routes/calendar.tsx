import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store-context";
import { uid, type CalendarEvent, type ColorLabel } from "@/lib/storage";

export const Route = createFileRoute("/calendar")({ component: CalendarPage });

const PALETTE = [
  "bg-blue-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-orange-500",
  "bg-lime-500",
  "bg-indigo-500",
];

function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function CalendarPage() {
  const { store, setStore } = useStore();
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string>(isoDate(today));
  const [showForm, setShowForm] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [draft, setDraft] = useState<Partial<CalendarEvent>>({
    title: "",
    time: "",
    location: "",
    notes: "",
    ptoDays: undefined,
    color: "bg-blue-500",
  });

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  const startDay = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();

  const days = useMemo(() => {
    const arr: { date: string; inMonth: boolean; day: number }[] = [];
    for (let i = startDay - 1; i >= 0; i--) {
      const d = new Date(monthStart);
      d.setDate(-i);
      arr.push({ date: isoDate(d), inMonth: false, day: d.getDate() });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(cursor.getFullYear(), cursor.getMonth(), i);
      arr.push({ date: isoDate(d), inMonth: true, day: i });
    }
    while (arr.length % 7 !== 0) {
      const last = new Date(arr[arr.length - 1].date);
      last.setDate(last.getDate() + 1);
      arr.push({ date: isoDate(last), inMonth: false, day: last.getDate() });
    }
    return arr;
  }, [cursor, daysInMonth, startDay, monthStart]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const e of store.events) {
      if (!e.date) continue;
      (map[e.date] ||= []).push(e);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    }
    return map;
  }, [store.events]);

  const todaysEvents = eventsByDate[selectedDate] ?? [];

  const upcoming = useMemo(
    () =>
      [...store.events]
        .filter((e) => e.date && e.date >= isoDate(today))
        .sort(
          (a, b) =>
            (a.date ?? "").localeCompare(b.date ?? "") ||
            (a.time ?? "").localeCompare(b.time ?? ""),
        ),
    [store.events, today],
  );

  const totalPto = useMemo(
    () => store.events.reduce((s, e) => s + (e.ptoDays ?? 0), 0),
    [store.events],
  );

  const addEvent = () => {
    const e: CalendarEvent = {
      id: uid(),
      title: draft.title || "Untitled",
      date: selectedDate,
      time: draft.time || undefined,
      location: draft.location || undefined,
      notes: draft.notes || undefined,
      ptoDays: draft.ptoDays && draft.ptoDays > 0 ? draft.ptoDays : undefined,
      color: draft.color || "bg-blue-500",
      createdAt: Date.now(),
    };
    setStore((s) => ({ ...s, events: [...s.events, e] }));
    setDraft({ title: "", time: "", location: "", notes: "", ptoDays: undefined, color: "bg-blue-500" });
    setShowForm(false);
  };

  const deleteEvent = (id: string) =>
    setStore((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) }));

  const updateLabel = (cls: string, label: string) => {
    setStore((s) => {
      const exists = s.colorLabels.some((c) => c.cls === cls);
      const next = exists
        ? s.colorLabels.map((c) => (c.cls === cls ? { ...c, label } : c))
        : [...s.colorLabels, { cls, label }];
      return { ...s, colorLabels: next };
    });
  };

  const removeLabel = (cls: string) => {
    setStore((s) => ({ ...s, colorLabels: s.colorLabels.filter((c) => c.cls !== cls) }));
  };

  const addLabelColor = () => {
    const used = new Set(store.colorLabels.map((c) => c.cls));
    const next = PALETTE.find((p) => !used.has(p));
    if (!next) return;
    setStore((s) => ({ ...s, colorLabels: [...s.colorLabels, { cls: next, label: "New label" }] }));
  };

  const labelFor = (cls: string) =>
    store.colorLabels.find((c) => c.cls === cls)?.label ?? "";

  const monthLabel = cursor.toLocaleDateString([], { month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            ‹
          </button>
          <div className="min-w-[180px] text-center text-lg font-semibold">{monthLabel}</div>
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            ›
          </button>
          <button
            onClick={() => {
              const t = new Date();
              setCursor(new Date(t.getFullYear(), t.getMonth(), 1));
              setSelectedDate(isoDate(t));
            }}
            className="ml-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            PTO total: {totalPto} {totalPto === 1 ? "day" : "days"}
          </span>
          <button
            onClick={() => setShowLegend((v) => !v)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {showLegend ? "Hide legend" : "Show legend"}
          </button>
          <div className="flex gap-1 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              onClick={() => setView("calendar")}
              className={
                "rounded-lg px-3 py-1 text-xs font-medium transition-colors " +
                (view === "calendar"
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100")
              }
            >
              Calendar
            </button>
            <button
              onClick={() => setView("list")}
              className={
                "rounded-lg px-3 py-1 text-xs font-medium transition-colors " +
                (view === "list"
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100")
              }
            >
              List
            </button>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
          >
            + Event
          </button>
        </div>
      </div>

      {showLegend && (
        <Legend
          labels={store.colorLabels}
          onChange={updateLabel}
          onRemove={removeLabel}
          onAdd={addLabelColor}
          canAdd={store.colorLabels.length < PALETTE.length}
        />
      )}

      {view === "calendar" ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((d) => {
                const evs = eventsByDate[d.date] ?? [];
                const isToday = d.date === isoDate(today);
                const isSelected = d.date === selectedDate;
                return (
                  <button
                    key={d.date + "-" + d.day}
                    onClick={() => setSelectedDate(d.date)}
                    className={
                      "group relative flex aspect-square min-h-[58px] flex-col items-start justify-start rounded-xl p-1.5 text-left transition-all " +
                      (isSelected
                        ? "bg-amber-500 text-white shadow-md ring-2 ring-amber-300 dark:ring-amber-400/40"
                        : isToday
                        ? "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100"
                        : d.inMonth
                        ? "bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800/70"
                        : "bg-transparent text-zinc-400 dark:text-zinc-600")
                    }
                  >
                    <span className="text-xs font-semibold">{d.day}</span>
                    <div className="mt-1 flex flex-wrap gap-0.5">
                      {evs.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={"h-1.5 w-1.5 rounded-full " + e.color}
                          title={e.title}
                        />
                      ))}
                      {evs.length > 3 && (
                        <span className="text-[9px] opacity-70">+{evs.length - 3}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-sm font-semibold">
              {new Date(selectedDate).toLocaleDateString([], {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {todaysEvents.length} event{todaysEvents.length === 1 ? "" : "s"}
            </p>
            <div className="mt-3 space-y-2">
              {todaysEvents.length === 0 && (
                <p className="rounded-lg border border-dashed border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
                  Nothing scheduled. Tap "+ Event" to add one.
                </p>
              )}
              {todaysEvents.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  labelFor={labelFor}
                  onDelete={() => deleteEvent(e.id)}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          {upcoming.length === 0 && (
            <p className="p-8 text-center text-sm text-zinc-500">No upcoming events</p>
          )}
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {upcoming.map((e) => {
              const d = new Date(e.date!);
              return (
                <li key={e.id} className="flex items-start gap-3 p-3">
                  <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-zinc-50 py-2 dark:bg-zinc-800/60">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                      {d.toLocaleDateString([], { month: "short" })}
                    </div>
                    <div className="text-lg font-bold leading-none">{d.getDate()}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">
                      {d.toLocaleDateString([], { weekday: "short" })}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={"h-2 w-2 rounded-full " + e.color} title={labelFor(e.color)} />
                      <h4 className="text-sm font-semibold">{e.title}</h4>
                      {e.time && <span className="text-xs text-zinc-500">{e.time}</span>}
                      {e.ptoDays ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                          PTO {e.ptoDays}d
                        </span>
                      ) : null}
                    </div>
                    {e.location && (
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">📍 {e.location}</p>
                    )}
                    {e.notes && (
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{e.notes}</p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteEvent(e.id)}
                    className="rounded-md px-2 py-1 text-xs text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setShowForm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold">New event</h3>
            <p className="text-xs text-zinc-500">All fields are optional.</p>
            <div className="mt-4 space-y-3">
              <input
                autoFocus
                value={draft.title ?? ""}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Title"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
                />
                <input
                  type="time"
                  value={draft.time ?? ""}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
                />
              </div>
              <input
                value={draft.location ?? ""}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                placeholder="Location"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
              />
              <div className="grid grid-cols-[1fr_120px] gap-2">
                <textarea
                  value={draft.notes ?? ""}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Notes"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
                />
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                    PTO days
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={draft.ptoDays ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        ptoDays: e.target.value === "" ? undefined : parseFloat(e.target.value),
                      })
                    }
                    placeholder="0"
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
                  />
                </div>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Color label
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {PALETTE.map((cls) => {
                    const lbl = labelFor(cls);
                    return (
                      <button
                        key={cls}
                        onClick={() => setDraft({ ...draft, color: cls })}
                        title={lbl || cls}
                        className={
                          "flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition-all " +
                          (draft.color === cls
                            ? "border-zinc-900 dark:border-white"
                            : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800")
                        }
                      >
                        <span className={"h-3 w-3 rounded-full " + cls} />
                        <span className="text-zinc-600 dark:text-zinc-300">{lbl || "—"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={addEvent}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
              >
                Add event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Legend({
  labels,
  onChange,
  onRemove,
  onAdd,
  canAdd,
}: {
  labels: ColorLabel[];
  onChange: (cls: string, label: string) => void;
  onRemove: (cls: string) => void;
  onAdd: () => void;
  canAdd: boolean;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Color legend
        </h3>
        {canAdd && (
          <button
            onClick={onAdd}
            className="rounded-md px-2 py-0.5 text-xs font-medium text-amber-600 transition hover:bg-amber-50 dark:hover:bg-amber-500/10"
          >
            + Add
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {labels.length === 0 && (
          <p className="text-xs text-zinc-500">No labels yet. Click + Add to start.</p>
        )}
        {labels.map((c) => (
          <div
            key={c.cls}
            className="group flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 py-1 pl-2 pr-1 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <span className={"h-3 w-3 shrink-0 rounded-full " + c.cls} />
            <input
              value={c.label}
              onChange={(e) => onChange(c.cls, e.target.value)}
              className="w-24 border-none bg-transparent text-xs outline-none"
            />
            <button
              onClick={() => onRemove(c.cls)}
              className="rounded-full px-1.5 text-[11px] text-zinc-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventRow({
  event,
  labelFor,
  onDelete,
}: {
  event: CalendarEvent;
  labelFor: (cls: string) => string;
  onDelete: () => void;
}) {
  const lbl = labelFor(event.color);
  return (
    <div className="group flex items-start gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
      <div className={"mt-1 h-3 w-3 shrink-0 rounded-full " + event.color} title={lbl} />
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold">{event.title || "Untitled"}</h4>
          {event.time && <span className="text-xs text-zinc-500">{event.time}</span>}
          {lbl && (
            <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
              {lbl}
            </span>
          )}
          {event.ptoDays ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              PTO {event.ptoDays}d
            </span>
          ) : null}
        </div>
        {event.location && (
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">📍 {event.location}</p>
        )}
        {event.notes && (
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{event.notes}</p>
        )}
      </div>
      <button
        onClick={onDelete}
        className="rounded-md px-2 py-1 text-xs text-rose-500 opacity-0 transition group-hover:opacity-100 hover:bg-rose-50 dark:hover:bg-rose-500/10"
      >
        ✕
      </button>
    </div>
  );
}
