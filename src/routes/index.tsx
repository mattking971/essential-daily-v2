import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store-context";
import { uid, type DocNote } from "@/lib/storage";

export const Route = createFileRoute("/")({ component: DocsPage });

function formatDate(t: number) {
  const d = new Date(t);
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  if (isToday) return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function DocsPage() {
  const { store, setStore } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(store.docs[0]?.id ?? null);
  const [query, setQuery] = useState("");

  const docs = useMemo(
    () =>
      [...store.docs]
        .filter(
          (d) =>
            !query ||
            d.title.toLowerCase().includes(query.toLowerCase()) ||
            d.content.toLowerCase().includes(query.toLowerCase()),
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [store.docs, query],
  );

  const selected = store.docs.find((d) => d.id === selectedId) ?? null;

  const createDoc = () => {
    const now = Date.now();
    const newDoc: DocNote = {
      id: uid(),
      title: "Untitled note",
      content: "",
      updatedAt: now,
      createdAt: now,
    };
    setStore((s) => ({ ...s, docs: [newDoc, ...s.docs] }));
    setSelectedId(newDoc.id);
  };

  const updateDoc = (id: string, patch: Partial<DocNote>) => {
    setStore((s) => ({
      ...s,
      docs: s.docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d)),
    }));
  };

  const deleteDoc = (id: string) => {
    setStore((s) => ({ ...s, docs: s.docs.filter((d) => d.id !== id) }));
    setSelectedId((curr) => (curr === id ? null : curr));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      {/* Sidebar list */}
      <aside className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 p-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold">Docs</h2>
          <button
            onClick={createDoc}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
          >
            + New
          </button>
        </div>
        <div className="p-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes…"
            className="mb-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm outline-none transition focus:border-amber-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:focus:bg-zinc-900"
          />
          <div className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
            {docs.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-zinc-500">No notes yet</p>
            )}
            {docs.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={
                  "w-full rounded-lg px-3 py-2 text-left transition-colors " +
                  (selectedId === d.id
                    ? "bg-amber-50 text-zinc-900 dark:bg-amber-500/10 dark:text-amber-100"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60")
                }
              >
                <div className="truncate text-sm font-medium">{d.title || "Untitled"}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>{formatDate(d.updatedAt)}</span>
                  <span className="truncate">{d.content.slice(0, 40) || "No additional text"}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Editor */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {!selected ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center p-10 text-center">
            <div className="text-5xl">📝</div>
            <h3 className="mt-3 text-lg font-semibold">No note selected</h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
              Pick a note from the list, or create a new one to start writing.
            </p>
            <button
              onClick={createDoc}
              className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
            >
              + New note
            </button>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Edited {formatDate(selected.updatedAt)}
              </span>
              <button
                onClick={() => deleteDoc(selected.id)}
                className="rounded-md px-2 py-1 text-xs text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                Delete
              </button>
            </div>
            <input
              value={selected.title}
              onChange={(e) => updateDoc(selected.id, { title: e.target.value })}
              placeholder="Title"
              className="border-none bg-transparent px-6 pt-6 text-2xl font-bold outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
            />
            <textarea
              value={selected.content}
              onChange={(e) => updateDoc(selected.id, { content: e.target.value })}
              placeholder="Start writing…"
              className="min-h-[55vh] flex-1 resize-none border-none bg-transparent px-6 pb-6 pt-3 text-[15px] leading-relaxed outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
            />
          </div>
        )}
      </section>
    </div>
  );
}
