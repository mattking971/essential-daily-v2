import { createRootRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState, useEffect } from "react";

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const stored = localStorage.getItem('theme');
    return (stored as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return { theme, setTheme };
}

const tabs = [
  { to: "/", label: "Docs", icon: "📝" },
  { to: "/calendar", label: "Calendar", icon: "📅" },
  { to: "/lists", label: "Lists", icon: "✅" },
  { to: "/budgets", label: "Budgets", icon: "💰" },
] as const;

const RootLayout = () => {
  const { theme, setTheme } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-sm">
              <span className="text-sm">✦</span>
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight">Essential Daily Archive</div>
              <div className="hidden text-[11px] text-zinc-500 sm:block dark:text-zinc-400">
                Your everyday, organized.
              </div>
            </div>
          </div>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-sm transition-all hover:scale-105 hover:shadow dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>

        <nav className="mx-auto max-w-6xl px-2 pb-2 sm:px-4">
          <div className="flex gap-1 overflow-x-auto rounded-2xl border border-zinc-200/70 bg-zinc-100/60 p-1 dark:border-zinc-800/70 dark:bg-zinc-900/60">
            {tabs.map((t) => {
              const active = t.to === "/" ? pathname === "/" : pathname.startsWith(t.to);
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={
                    "flex flex-1 min-w-[90px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 " +
                    (active
                      ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100")
                  }
                >
                  <span className="text-base">{t.icon}</span>
                  <span>{t.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
};

export const Route = createRootRoute({ component: RootLayout });
