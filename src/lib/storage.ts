// Lightweight localStorage wrapper for the Essential Daily Archive
export type DocNote = {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  createdAt: number;
};

export type CalendarEvent = {
  id: string;
  title?: string;
  date?: string; // YYYY-MM-DD
  time?: string; // HH:MM
  location?: string;
  ptoDays?: number;
  notes?: string;
  color: string; // tailwind bg color class
  createdAt: number;
};

export type ColorLabel = {
  cls: string; // tailwind bg class, e.g. "bg-blue-500"
  label: string; // user-defined label
};

export type ListItem = {
  id: string;
  text: string;
  done?: boolean;
  rank?: number;
  rating?: number; // 1-10 decimal, used for ranking template
};

export type ListNote = {
  id: string;
  title: string;
  template: "checklist" | "ranking" | "grocery";
  items: ListItem[];
  updatedAt: number;
  createdAt: number;
};

export type BudgetCategory = {
  id: string;
  name: string;
  amount: number;
  isDebtPayment?: boolean;
};

export type BudgetExpense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
};

export type DebtPayment = {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
};

export type DebtAccount = {
  id: string;
  name: string;
  balance: number; // current outstanding balance
  apr: number; // annual percentage rate, e.g. 19.99
  monthlyPayment: number; // planned monthly payment
  payments: DebtPayment[];
};

export type BudgetNote = {
  id: string;
  title: string;
  period: "daily" | "weekly" | "monthly" | "debt";
  income: number;
  categories: BudgetCategory[];
  expenses: BudgetExpense[];
  debts?: DebtAccount[];
  updatedAt: number;
  createdAt: number;
};

export type Store = {
  docs: DocNote[];
  events: CalendarEvent[];
  lists: ListNote[];
  budgets: BudgetNote[];
  colorLabels: ColorLabel[];
};

const KEY = "eda-store-v2";

const DEFAULT_LABELS: ColorLabel[] = [
  { cls: "bg-blue-500", label: "Work" },
  { cls: "bg-rose-500", label: "Personal" },
  { cls: "bg-amber-500", label: "Important" },
  { cls: "bg-emerald-500", label: "Health" },
  { cls: "bg-violet-500", label: "Social" },
];

const empty = (): Store => ({
  docs: [],
  events: [],
  lists: [],
  budgets: [],
  colorLabels: DEFAULT_LABELS,
});

export const loadStore = (): Store => {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const s = empty();
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
    const parsed = JSON.parse(raw) as Partial<Store>;
    return {
      docs: parsed.docs ?? [],
      events: parsed.events ?? [],
      lists: parsed.lists ?? [],
      budgets: parsed.budgets ?? [],
      colorLabels: parsed.colorLabels ?? DEFAULT_LABELS,
    };
  } catch {
    return empty();
  }
};

export const saveStore = (s: Store) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
};

export const uid = () => Math.random().toString(36).slice(2, 10);
