import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store-context";
import { uid, type ListItem, type ListNote } from "@/lib/storage";

export const Route = createFileRoute("/lists")({ component: ListsPage });

const TEMPLATES: { id: ListNote["template"]; title: string; emoji: string; desc: string }[] = [
  { id: "checklist", title: "Checklist", emoji: "✅", desc: "A simple task list" },
  { id: "ranking", title: "Ranking", emoji: "🏆", desc: "Rate items 1.0–10.0" },
  { id: "grocery", title: "Grocery", emoji: "🛒", desc: "Items to buy" },
];

function ListsPage() {
  const { store, setStore } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(store.lists[0]?.id ?? null);
  const [showPicker, setShowPicker] = useState(false);

  const selected = store.lists.find((l) => l.id === selectedId) ?? null;

  const createList = (template: ListNote["template"]) => {
    const now = Date.now();
    const titles: Record<ListNote["template"], string> = {
      checklist: "New checklist",
      ranking: "New ranking",
      grocery: "Grocery list",
    };
    const seedItems: Record<ListNote["template"], ListItem[]> = {
      checklist: [{ id: uid(), text: "First task", done: false }],
      ranking: [],
      grocery: [{ id: uid(), text: "", done: false }],
    };
    const newList: ListNote = {
      id: uid(),
      title: titles[template],
      template,
      items: seedItems[template],
      createdAt: now,
      updatedAt: now,
    };
    setStore((s) => ({ ...s, lists: [newList, ...s.lists] }));
    setSelectedId(newList.id);
    setShowPicker(false);
  };

  const updateList = (id: string, patch: Partial<ListNote>) =>
    setStore((s) => ({
      ...s,
      lists: s.lists.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: Date.now() } : l)),
    }));

  const deleteList = (id: string) => {
    setStore((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }));
    setSelectedId((c) => (c === id ? null : c));
  };

  const addItem = (text = "") => {
    if (!selected) return;
    const item: ListItem =
      selected.template === "ranking"
        ? { id: uid(), text, rating: undefined }
        : { id: uid(), text, done: false };
    updateList(selected.id, { items: [...selected.items, item] });
  };

  const updateItem = (itemId: string, patch: Partial<ListItem>) => {
    if (!selected) return;
    updateList(selected.id, {
      items: selected.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    });
  };

  const removeItem = (itemId: string) => {
    if (!selected) return;
    updateList(selected.id, {
      items: selected.items.filter((i) => i.id !== itemId),
    });
  };

  const sortedItems = useMemo(() => {
    if (!selected) return [];
    if (selected.template === "ranking") {
      return [...selected.items].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }
    return selected.items;
  }, [selected]);

  const tplMeta = (t: ListNote["template"]) => TEMPLATES.find((x) => x.id === t)!;

  const setRating = (itemId: string, raw: string) => {
    if (raw === "") return updateItem(itemId, { rating: undefined });
    let n = parseFloat(raw);
    if (isNaN(n)) return;
    if (n < 0) n = 0;
    if (n > 10) n = 10;
    n = Math.round(n * 10) / 10;
    updateItem(itemId, { rating: n });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <aside className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 p-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold">Lists</h2>
          <button
            onClick={() => setShowPicker(true)}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
          >
            + New
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {store.lists.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-zinc-500">No lists yet</p>
          )}
          {store.lists.map((l) => {
            const meta = tplMeta(l.template);
            return (
              <button
                key={l.id}
                onClick={() => setSelectedId(l.id)}
                className={
                  "mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors " +
                  (selectedId === l.id
                    ? "bg-amber-50 dark:bg-amber-500/10"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60")
                }
              >
                <span className="text-lg">{meta.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{l.title}</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {l.items.length} {l.items.length === 1 ? "item" : "items"} · {meta.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {!selected ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center p-10 text-center">
            <div className="text-5xl">📋</div>
            <h3 className="mt-3 text-lg font-semibold">No list selected</h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
              Pick a list, or create one from a template.
            </p>
            <button
              onClick={() => setShowPicker(true)}
              className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
            >
              + New list
            </button>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-xl">{tplMeta(selected.template).emoji}</span>
                <input
                  value={selected.title}
                  onChange={(e) => updateList(selected.id, { title: e.target.value })}
                  className="border-none bg-transparent text-lg font-semibold outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {tplMeta(selected.template).title}
                </span>
                <button
                  onClick={() => deleteList(selected.id)}
                  className="rounded-md px-2 py-1 text-xs text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="space-y-1.5 p-4">
              {sortedItems.length === 0 && (
                <p className="rounded-lg border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500 dark:border-zinc-800">
                  No items. Add one below.
                </p>
              )}
              {sortedItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="group flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                >
                  {selected.template === "ranking" ? (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-xs font-bold text-white">
                      {idx + 1}
                    </div>
                  ) : (
                    <input
                      type="checkbox"
                      checked={!!item.done}
                      onChange={(e) => updateItem(item.id, { done: e.target.checked })}
                      className="h-4 w-4 cursor-pointer accent-amber-500"
                    />
                  )}
                  <input
                    value={item.text}
                    onChange={(e) => updateItem(item.id, { text: e.target.value })}
                    placeholder={selected.template === "ranking" ? "Add a movie…" : "What needs doing?"}
                    className={
                      "flex-1 border-none bg-transparent text-sm outline-none " +
                      (item.done ? "text-zinc-400 line-through" : "")
                    }
                  />
                  {selected.template === "ranking" && (
                    <div className="flex shrink-0 items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        value={item.rating ?? ""}
                        onChange={(e) => setRating(item.id, e.target.value)}
                        placeholder="–"
                        className="w-16 rounded-md border border-zinc-200 bg-white px-2 py-1 text-right text-sm tabular-nums outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950"
                      />
                      <span className="text-[10px] font-medium text-zinc-400">/10</span>
                    </div>
                  )}
                  <button
                    onClick={() => removeItem(item.id)}
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-zinc-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                  >
                    ✕
                  </button>
                </div>
              ))}

              <button
                onClick={() => addItem("")}
                className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-3 py-2 text-sm text-zinc-500 transition hover:border-amber-400 hover:text-amber-600 dark:border-zinc-700"
              >
                <span>+</span> Add item
              </button>
            </div>
          </div>
        )}
      </section>

      {showPicker && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowPicker(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold">Choose a template</h3>
            <p className="mt-0.5 text-xs text-zinc-500">Lists come with a head start.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => createList(t.id)}
                  className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left transition-all hover:scale-[1.02] hover:border-amber-300 hover:bg-white hover:shadow dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                >
                  <span className="text-2xl">{t.emoji}</span>
                  <span className="text-sm font-semibold">{t.title}</span>
                  <span className="text-xs text-zinc-500">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
