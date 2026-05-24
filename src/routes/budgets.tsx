import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store-context";
import {
  uid,
  type BudgetCategory,
  type BudgetExpense,
  type BudgetNote,
  type DebtAccount,
  type DebtPayment,
} from "@/lib/storage";

export const Route = createFileRoute("/budgets")({ component: BudgetsPage });

const CAT_COLORS = [
  "bg-amber-500",
  "bg-rose-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-orange-500",
];

type Period = BudgetNote["period"];

const PRESETS: Record<Exclude<Period, "debt">, { income: number; categories: BudgetCategory[] }> = {
  daily: {
    income: 200,
    categories: [
      { id: "p1", name: "Food", amount: 50 },
      { id: "p2", name: "Transport", amount: 20 },
      { id: "p3", name: "Coffee", amount: 8 },
      { id: "p4", name: "Misc", amount: 30 },
      { id: "p5", name: "Debt payment", amount: 25, isDebtPayment: true },
    ],
  },
  weekly: {
    income: 1200,
    categories: [
      { id: "p1", name: "Groceries", amount: 150 },
      { id: "p2", name: "Transport", amount: 80 },
      { id: "p3", name: "Dining out", amount: 120 },
      { id: "p4", name: "Entertainment", amount: 80 },
      { id: "p5", name: "Savings", amount: 200 },
      { id: "p6", name: "Debt payment", amount: 150, isDebtPayment: true },
    ],
  },
  monthly: {
    income: 5000,
    categories: [
      { id: "p1", name: "Rent", amount: 1800 },
      { id: "p2", name: "Groceries", amount: 600 },
      { id: "p3", name: "Transport", amount: 250 },
      { id: "p4", name: "Utilities", amount: 200 },
      { id: "p5", name: "Entertainment", amount: 200 },
      { id: "p6", name: "Savings", amount: 800 },
      { id: "p7", name: "Debt payment", amount: 500, isDebtPayment: true },
    ],
  },
};

function fmt(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function fmt2(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

function BudgetsPage() {
  const { store, setStore } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(store.budgets[0]?.id ?? null);
  const [showPicker, setShowPicker] = useState(false);
  const [newExpense, setNewExpense] = useState<{ description: string; amount: string; category: string }>(
    { description: "", amount: "", category: "" },
  );

  const selected = store.budgets.find((b) => b.id === selectedId) ?? null;

  const createBudget = (period: Period) => {
    const now = Date.now();
    const titles: Record<Period, string> = {
      daily: "Daily spend",
      weekly: "Weekly budget",
      monthly: "Monthly budget",
      debt: "Debt tracker",
    };
    const base: BudgetNote = {
      id: uid(),
      title: titles[period],
      period,
      income: 0,
      categories: [],
      expenses: [],
      createdAt: now,
      updatedAt: now,
    };
    if (period === "debt") {
      base.debts = [
        {
          id: uid(),
          name: "Credit card",
          balance: 5000,
          apr: 19.99,
          monthlyPayment: 200,
          payments: [],
        },
      ];
    } else {
      const preset = PRESETS[period];
      base.income = preset.income;
      base.categories = preset.categories.map((c) => ({ ...c, id: uid() }));
    }
    setStore((s) => ({ ...s, budgets: [base, ...s.budgets] }));
    setSelectedId(base.id);
    setShowPicker(false);
  };

  const updateBudget = (id: string, patch: Partial<BudgetNote>) =>
    setStore((s) => ({
      ...s,
      budgets: s.budgets.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b)),
    }));

  const deleteBudget = (id: string) => {
    setStore((s) => ({ ...s, budgets: s.budgets.filter((b) => b.id !== id) }));
    setSelectedId((c) => (c === id ? null : c));
  };

  const addCategory = (asDebt = false) => {
    if (!selected) return;
    updateBudget(selected.id, {
      categories: [
        ...selected.categories,
        {
          id: uid(),
          name: asDebt ? "Debt payment" : "New category",
          amount: 0,
          isDebtPayment: asDebt || undefined,
        },
      ],
    });
  };

  const updateCategory = (id: string, patch: Partial<BudgetCategory>) => {
    if (!selected) return;
    updateBudget(selected.id, {
      categories: selected.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeCategory = (id: string) => {
    if (!selected) return;
    updateBudget(selected.id, { categories: selected.categories.filter((c) => c.id !== id) });
  };

  const addExpense = () => {
    if (!selected) return;
    const amt = parseFloat(newExpense.amount);
    if (!newExpense.description.trim() || isNaN(amt)) return;
    const cat = newExpense.category || selected.categories[0]?.name || "Misc";
    const e: BudgetExpense = {
      id: uid(),
      description: newExpense.description.trim(),
      amount: amt,
      category: cat,
      date: new Date().toISOString().slice(0, 10),
    };
    updateBudget(selected.id, { expenses: [e, ...selected.expenses] });
    setNewExpense({ description: "", amount: "", category: "" });
  };

  const removeExpense = (id: string) => {
    if (!selected) return;
    updateBudget(selected.id, { expenses: selected.expenses.filter((e) => e.id !== id) });
  };

  const totals = useMemo(() => {
    if (!selected) return { plannedTotal: 0, spentTotal: 0, byCat: {} as Record<string, number> };
    const byCat: Record<string, number> = {};
    let spentTotal = 0;
    for (const e of selected.expenses) {
      byCat[e.category] = (byCat[e.category] ?? 0) + e.amount;
      spentTotal += e.amount;
    }
    const plannedTotal = selected.categories.reduce((s, c) => s + c.amount, 0);
    return { plannedTotal, spentTotal, byCat };
  }, [selected]);

  // Debt helpers
  const updateDebt = (debtId: string, patch: Partial<DebtAccount>) => {
    if (!selected || !selected.debts) return;
    updateBudget(selected.id, {
      debts: selected.debts.map((d) => (d.id === debtId ? { ...d, ...patch } : d)),
    });
  };
  const addDebt = () => {
    if (!selected) return;
    const debts = selected.debts ?? [];
    updateBudget(selected.id, {
      debts: [
        ...debts,
        { id: uid(), name: "New debt", balance: 0, apr: 0, monthlyPayment: 0, payments: [] },
      ],
    });
  };
  const removeDebt = (debtId: string) => {
    if (!selected || !selected.debts) return;
    updateBudget(selected.id, { debts: selected.debts.filter((d) => d.id !== debtId) });
  };
  const addDebtPayment = (debtId: string, amount: number) => {
    if (!selected || !selected.debts || !amount || amount <= 0) return;
    const p: DebtPayment = {
      id: uid(),
      amount,
      date: new Date().toISOString().slice(0, 10),
    };
    updateBudget(selected.id, {
      debts: selected.debts.map((d) =>
        d.id === debtId
          ? {
              ...d,
              balance: Math.max(0, d.balance - amount),
              payments: [p, ...d.payments],
            }
          : d,
      ),
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <aside className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 p-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold">Budgets</h2>
          <button
            onClick={() => setShowPicker(true)}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
          >
            + New
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {store.budgets.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-zinc-500">No budgets yet</p>
          )}
          {store.budgets.map((b) => {
            const isDebt = b.period === "debt";
            const planned = b.categories.reduce((s, c) => s + c.amount, 0);
            const spent = b.expenses.reduce((s, e) => s + e.amount, 0);
            const debtTotal = (b.debts ?? []).reduce((s, d) => s + d.balance, 0);
            return (
              <button
                key={b.id}
                onClick={() => setSelectedId(b.id)}
                className={
                  "mb-1 flex w-full flex-col gap-1 rounded-lg px-3 py-2 text-left transition-colors " +
                  (selectedId === b.id
                    ? "bg-amber-50 dark:bg-amber-500/10"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60")
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-medium">{b.title}</div>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {b.period}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {isDebt ? `${fmt(debtTotal)} owed` : `${fmt(spent)} / ${fmt(planned)} planned`}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {!selected ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center p-10 text-center">
            <div className="text-5xl">💰</div>
            <h3 className="mt-3 text-lg font-semibold">No budget selected</h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
              Pick a budget, or create one from a template.
            </p>
            <button
              onClick={() => setShowPicker(true)}
              className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
            >
              + New budget
            </button>
          </div>
        ) : selected.period === "debt" ? (
          <DebtView
            budget={selected}
            onTitle={(t) => updateBudget(selected.id, { title: t })}
            onDelete={() => deleteBudget(selected.id)}
            onAddDebt={addDebt}
            onUpdateDebt={updateDebt}
            onRemoveDebt={removeDebt}
            onAddPayment={addDebtPayment}
          />
        ) : (
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  value={selected.title}
                  onChange={(e) => updateBudget(selected.id, { title: e.target.value })}
                  className="border-none bg-transparent text-xl font-semibold outline-none"
                />
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {selected.period}
                </span>
              </div>
              <button
                onClick={() => deleteBudget(selected.id)}
                className="rounded-md px-2 py-1 text-xs text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                Delete
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <SummaryCard
                label="Income"
                value={fmt(selected.income)}
                accent="from-emerald-400 to-emerald-600"
                editable
                onChange={(v) => updateBudget(selected.id, { income: parseFloat(v) || 0 })}
                rawValue={selected.income}
              />
              <SummaryCard
                label="Planned"
                value={fmt(totals.plannedTotal)}
                accent="from-amber-400 to-rose-500"
              />
              <SummaryCard
                label={totals.spentTotal > totals.plannedTotal ? "Over by" : "Remaining"}
                value={fmt(Math.abs(totals.plannedTotal - totals.spentTotal))}
                accent={
                  totals.spentTotal > totals.plannedTotal
                    ? "from-rose-500 to-rose-700"
                    : "from-blue-400 to-blue-600"
                }
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Categories</h3>
                <div className="flex gap-1">
                  <button
                    onClick={() => addCategory(true)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    + Debt payment
                  </button>
                  <button
                    onClick={() => addCategory(false)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-amber-600 transition hover:bg-amber-50 dark:hover:bg-amber-500/10"
                  >
                    + Category
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {selected.categories.map((c, i) => {
                  const spent = totals.byCat[c.name] ?? 0;
                  const pct = c.amount > 0 ? Math.min(100, (spent / c.amount) * 100) : 0;
                  const over = spent > c.amount;
                  const color = c.isDebtPayment ? "bg-rose-600" : CAT_COLORS[i % CAT_COLORS.length];
                  return (
                    <div
                      key={c.id}
                      className="group rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <div className="flex items-center gap-3">
                        <span className={"h-3 w-3 shrink-0 rounded-full " + color} />
                        <input
                          value={c.name}
                          onChange={(e) => updateCategory(c.id, { name: e.target.value })}
                          className="flex-1 border-none bg-transparent text-sm font-medium outline-none"
                        />
                        {c.isDebtPayment && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                            DEBT
                          </span>
                        )}
                        <div className="flex items-center gap-1 text-xs text-zinc-500">
                          <span>{fmt(spent)}</span>
                          <span>/</span>
                          <input
                            type="number"
                            value={c.amount}
                            onChange={(e) =>
                              updateCategory(c.id, { amount: parseFloat(e.target.value) || 0 })
                            }
                            className="w-20 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-right text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
                          />
                        </div>
                        <button
                          onClick={() => removeCategory(c.id)}
                          className="rounded-md px-1.5 py-0.5 text-xs text-zinc-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                        <div
                          className={"h-full rounded-full transition-all " + (over ? "bg-rose-500" : color)}
                          style={{ width: pct + "%" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Expenses</h3>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="grid gap-2 sm:grid-cols-[1fr_120px_140px_auto]">
                  <input
                    value={newExpense.description}
                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                    placeholder="Description"
                    className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
                  />
                  <input
                    type="number"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    placeholder="Amount"
                    className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
                  />
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="">Pick category</option>
                    {selected.categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={addExpense}
                    className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-amber-600"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                {selected.expenses.length === 0 && (
                  <p className="rounded-lg border border-dashed border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
                    No expenses logged yet.
                  </p>
                )}
                {selected.expenses.map((e) => (
                  <div
                    key={e.id}
                    className="group flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <div className="flex-1">
                      <div className="text-sm font-medium">{e.description}</div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {e.category} ·{" "}
                        {new Date(e.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </div>
                    </div>
                    <div className="text-sm font-semibold tabular-nums">-{fmt(e.amount)}</div>
                    <button
                      onClick={() => removeExpense(e.id)}
                      className="rounded-md px-1.5 py-0.5 text-xs text-zinc-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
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
            className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold">Choose a budget template</h3>
            <p className="mt-0.5 text-xs text-zinc-500">Pre-filled values you can edit later.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {(["daily", "weekly", "monthly", "debt"] as const).map((p) => {
                const meta = {
                  daily: { emoji: "☀️", title: "Daily", desc: "Day-to-day spending" },
                  weekly: { emoji: "📆", title: "Weekly", desc: "Pace your week" },
                  monthly: { emoji: "📊", title: "Monthly", desc: "Big-picture planning" },
                  debt: { emoji: "💳", title: "Debt tracker", desc: "Forecast payoff" },
                }[p];
                return (
                  <button
                    key={p}
                    onClick={() => createBudget(p)}
                    className="flex flex-col items-start gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left transition-all hover:scale-[1.02] hover:border-amber-300 hover:bg-white hover:shadow dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                  >
                    <span className="text-2xl">{meta.emoji}</span>
                    <span className="text-sm font-semibold">{meta.title}</span>
                    <span className="text-xs text-zinc-500">{meta.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function forecast(debt: DebtAccount) {
  // Returns array of {month, balance, interest, principal} until paid off (max 600 months)
  const rows: { month: number; balance: number; interest: number; principal: number; payment: number }[] = [];
  let bal = debt.balance;
  const r = debt.apr / 100 / 12;
  const pmt = debt.monthlyPayment;
  if (bal <= 0) return rows;
  if (pmt <= bal * r) {
    // payment doesn't even cover interest
    return rows;
  }
  for (let i = 1; i <= 600 && bal > 0; i++) {
    const interest = bal * r;
    let principal = pmt - interest;
    let payment = pmt;
    if (principal >= bal) {
      principal = bal;
      payment = bal + interest;
    }
    bal = Math.max(0, bal - principal);
    rows.push({ month: i, balance: bal, interest, principal, payment });
    if (bal <= 0) break;
  }
  return rows;
}

function DebtView({
  budget,
  onTitle,
  onDelete,
  onAddDebt,
  onUpdateDebt,
  onRemoveDebt,
  onAddPayment,
}: {
  budget: BudgetNote;
  onTitle: (t: string) => void;
  onDelete: () => void;
  onAddDebt: () => void;
  onUpdateDebt: (id: string, patch: Partial<DebtAccount>) => void;
  onRemoveDebt: (id: string) => void;
  onAddPayment: (id: string, amount: number) => void;
}) {
  const debts = budget.debts ?? [];
  const totalBalance = debts.reduce((s, d) => s + d.balance, 0);
  const totalMonthly = debts.reduce((s, d) => s + d.monthlyPayment, 0);

  const portfolio = useMemo(() => {
    const all = debts.map((d) => ({ debt: d, schedule: forecast(d) }));
    const maxMonths = Math.max(0, ...all.map((a) => a.schedule.length));
    const totalInterest = all.reduce(
      (s, a) => s + a.schedule.reduce((x, r) => x + r.interest, 0),
      0,
    );
    return { all, maxMonths, totalInterest };
  }, [debts]);

  const payoffDate = (months: number) => {
    if (!months) return "—";
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toLocaleDateString([], { month: "short", year: "numeric" });
  };

  return (
    <div className="space-y-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            value={budget.title}
            onChange={(e) => onTitle(e.target.value)}
            className="border-none bg-transparent text-xl font-semibold outline-none"
          />
          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            Debt
          </span>
        </div>
        <button
          onClick={onDelete}
          className="rounded-md px-2 py-1 text-xs text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/10"
        >
          Delete
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Total owed" value={fmt(totalBalance)} accent="from-rose-500 to-rose-700" />
        <SummaryCard label="Monthly payment" value={fmt(totalMonthly)} accent="from-amber-400 to-rose-500" />
        <SummaryCard
          label="Payoff in"
          value={portfolio.maxMonths ? `${portfolio.maxMonths} mo` : "—"}
          accent="from-blue-400 to-blue-600"
        />
      </div>

      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/5 dark:text-rose-300">
        <strong>Projected total interest:</strong> {fmt2(portfolio.totalInterest)} across all accounts
        {portfolio.maxMonths > 0 && (
          <> · <strong>Debt-free:</strong> {payoffDate(portfolio.maxMonths)}</>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Accounts</h3>
          <button
            onClick={onAddDebt}
            className="rounded-md px-2 py-1 text-xs font-medium text-amber-600 transition hover:bg-amber-50 dark:hover:bg-amber-500/10"
          >
            + Add debt
          </button>
        </div>

        <div className="space-y-3">
          {debts.length === 0 && (
            <p className="rounded-lg border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500 dark:border-zinc-800">
              No debts tracked. Add one to forecast payoff.
            </p>
          )}
          {debts.map((d) => (
            <DebtCard
              key={d.id}
              debt={d}
              onUpdate={(p) => onUpdateDebt(d.id, p)}
              onRemove={() => onRemoveDebt(d.id)}
              onPay={(amt) => onAddPayment(d.id, amt)}
              payoffDate={payoffDate}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DebtCard({
  debt,
  onUpdate,
  onRemove,
  onPay,
  payoffDate,
}: {
  debt: DebtAccount;
  onUpdate: (p: Partial<DebtAccount>) => void;
  onRemove: () => void;
  onPay: (amt: number) => void;
  payoffDate: (m: number) => string;
}) {
  const schedule = useMemo(() => forecast(debt), [debt]);
  const totalInterest = schedule.reduce((s, r) => s + r.interest, 0);
  const months = schedule.length;
  const paymentTooLow = debt.balance > 0 && months === 0;
  const [payAmt, setPayAmt] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={debt.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="flex-1 min-w-[140px] border-none bg-transparent text-base font-semibold outline-none"
        />
        <button
          onClick={onRemove}
          className="rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
        >
          Remove
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <NumberField
          label="Balance"
          value={debt.balance}
          onChange={(v) => onUpdate({ balance: v })}
          prefix="$"
        />
        <NumberField
          label="APR (%)"
          value={debt.apr}
          onChange={(v) => onUpdate({ apr: v })}
          step={0.01}
        />
        <NumberField
          label="Monthly payment"
          value={debt.monthlyPayment}
          onChange={(v) => onUpdate({ monthlyPayment: v })}
          prefix="$"
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
        <Stat label="Payoff" value={paymentTooLow ? "Never (raise pmt)" : months ? `${months} mo` : "Paid"} />
        <Stat label="Debt-free" value={paymentTooLow ? "—" : months ? payoffDate(months) : "—"} />
        <Stat label="Total interest" value={fmt2(totalInterest)} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="number"
          value={payAmt}
          onChange={(e) => setPayAmt(e.target.value)}
          placeholder="Log a payment"
          className="w-40 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
        />
        <button
          onClick={() => {
            const n = parseFloat(payAmt);
            if (n > 0) {
              onPay(n);
              setPayAmt("");
            }
          }}
          className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-emerald-600"
        >
          Apply payment
        </button>
        <button
          onClick={() => setShowSchedule((v) => !v)}
          className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          {showSchedule ? "Hide forecast" : "Show forecast"}
        </button>
      </div>

      {paymentTooLow && (
        <p className="mt-2 rounded-md bg-rose-100 px-3 py-1.5 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          Monthly payment doesn't cover interest. Increase it to pay this off.
        </p>
      )}

      {showSchedule && schedule.length > 0 && (
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-xs tabular-nums">
            <thead className="sticky top-0 bg-zinc-50 text-left dark:bg-zinc-800">
              <tr>
                <th className="px-3 py-2">Mo</th>
                <th className="px-3 py-2">Payment</th>
                <th className="px-3 py-2">Interest</th>
                <th className="px-3 py-2">Principal</th>
                <th className="px-3 py-2">Balance</th>
              </tr>
            </thead>
            <tbody>
              {schedule.map((r) => (
                <tr key={r.month} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-3 py-1.5 text-zinc-500">{r.month}</td>
                  <td className="px-3 py-1.5">{fmt2(r.payment)}</td>
                  <td className="px-3 py-1.5 text-rose-500">{fmt2(r.interest)}</td>
                  <td className="px-3 py-1.5 text-emerald-600">{fmt2(r.principal)}</td>
                  <td className="px-3 py-1.5 font-medium">{fmt2(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {debt.payments.length > 0 && (
        <div className="mt-3">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Payment history
          </h4>
          <ul className="mt-1 space-y-0.5">
            {debt.payments.slice(0, 5).map((p) => (
              <li key={p.id} className="flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <span>{new Date(p.date).toLocaleDateString()}</span>
                <span className="font-semibold text-emerald-600">-{fmt2(p.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  prefix,
  step,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  prefix?: string;
  step?: number;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{label}</span>
      <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-900">
        {prefix && <span className="text-xs text-zinc-400">{prefix}</span>}
        <input
          type="number"
          step={step ?? 1}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          className="flex-1 border-none bg-transparent py-1.5 text-sm outline-none"
        />
      </div>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white px-3 py-2 dark:bg-zinc-900">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
  editable,
  onChange,
  rawValue,
}: {
  label: string;
  value: string;
  accent: string;
  editable?: boolean;
  onChange?: (v: string) => void;
  rawValue?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</div>
        <div className={"h-2 w-2 rounded-full bg-gradient-to-br " + accent} />
      </div>
      {editable && onChange ? (
        <input
          type="number"
          value={rawValue ?? 0}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 w-full border-none bg-transparent text-2xl font-bold tabular-nums outline-none"
        />
      ) : (
        <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      )}
    </div>
  );
}
