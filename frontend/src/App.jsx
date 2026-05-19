import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE_URL = "http://127.0.0.1:5000";
const STORAGE_KEY = "burnout-tracker-user";
const THEME_KEY = "burnout-tracker-theme";

const moodOptions = Array.from({ length: 10 }, (_, index) => index + 1);
const motivationalQuotes = [
  "Small steps still move you forward.",
  "Rest is part of productive work.",
  "Progress matters more than perfection.",
  "Your energy is a resource worth protecting.",
];
const breakActivities = [
  "Take a 10-minute walk without your phone.",
  "Stretch your neck, shoulders, and back for 5 minutes.",
  "Make tea or water and step away from the screen.",
  "Write down one win from today before starting again.",
];

const cn = (...values) => values.filter(Boolean).join(" ");

const themes = {
  dark: {
    app: "min-h-screen overflow-x-hidden bg-[#0b1220] text-slate-100",
    navbar:
      "overflow-hidden rounded-2xl border border-white/10 bg-[#111827] text-slate-100 shadow-lg shadow-slate-950/40 ring-1 ring-inset ring-cyan-400/10 before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02)_45%,rgba(34,211,238,0.06))]",
    card: "overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-slate-100 shadow-lg shadow-slate-950/30 backdrop-blur-lg ring-1 ring-inset ring-cyan-400/10 before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-[linear-gradient(135deg,rgba(59,130,246,0.20),rgba(34,211,238,0.08)_45%,rgba(168,85,247,0.08))] before:[mask-image:linear-gradient(to_bottom,white,transparent)]",
    softCard: "overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-slate-100 shadow-lg shadow-slate-950/30 backdrop-blur-lg ring-1 ring-inset ring-cyan-400/10 before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-[linear-gradient(135deg,rgba(14,165,233,0.18),rgba(34,211,238,0.08)_40%,rgba(147,51,234,0.10))] before:[mask-image:linear-gradient(to_bottom,white,transparent)]",
    subtle: "text-gray-500",
    input:
      "rounded-xl border border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-500 shadow-inner shadow-slate-950/20 backdrop-blur-lg focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30",
    button:
      "rounded-xl bg-gradient-to-r from-blue-500 to-cyan-400 text-slate-950 shadow-md shadow-cyan-950/30 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/20 hover:from-blue-400 hover:to-cyan-300 focus:ring-2 focus:ring-cyan-300/40 transition-all duration-200",
    secondaryButton:
      "rounded-xl border border-white/10 bg-white/5 text-slate-100 shadow-md shadow-slate-950/20 backdrop-blur-lg hover:scale-105 hover:bg-white/10 hover:shadow-lg hover:shadow-cyan-500/10 focus:ring-2 focus:ring-cyan-300/20 transition-all duration-200",
    chip: "overflow-hidden rounded-xl border border-white/10 bg-white/5 text-slate-200 shadow-sm shadow-slate-950/20 backdrop-blur-lg",
    divider: "border-white/10",
    mediaFrame: "border border-white/10 bg-white/5 shadow-lg shadow-slate-950/20 backdrop-blur-lg",
    mutedLabel: "text-slate-400",
    emptyTone: "border-white/10 bg-white/5 text-slate-300",
    brandLabel: "bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent",
    sectionLabel: "bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent",
    sectionLabelAlt: "bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent",
    dangerLabel: "text-rose-300",
    toastSuccess: "border-emerald-400/30 bg-[#111827] text-emerald-100",
    toastError: "border-rose-400/30 bg-[#111827] text-rose-100",
  },
  light: {
    app: "min-h-screen overflow-x-hidden bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 text-slate-900",
    navbar:
      "overflow-hidden rounded-2xl border border-gray-200 bg-white text-slate-900 shadow-md shadow-slate-300/55",
    card: "overflow-hidden rounded-2xl border border-gray-200 bg-white text-slate-900 shadow-md shadow-slate-300/55",
    softCard: "overflow-hidden rounded-2xl border border-gray-200 bg-white text-slate-900 shadow-md shadow-slate-300/55",
    subtle: "text-slate-700",
    input:
      "rounded-xl border border-gray-200 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm shadow-slate-200/40 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20",
    button:
      "rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-slate-300/50 hover:scale-105 hover:shadow-lg hover:shadow-cyan-300/40 hover:from-blue-500 hover:to-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-200",
    secondaryButton:
      "rounded-xl border border-gray-200 bg-white text-slate-700 shadow-sm shadow-slate-200/70 hover:scale-105 hover:bg-slate-50 hover:shadow-md hover:shadow-slate-300/70 focus:ring-2 focus:ring-slate-900/10 transition-all duration-200",
    chip: "overflow-hidden rounded-xl border border-gray-200 bg-white text-slate-800 shadow-sm shadow-slate-200/60",
    divider: "border-gray-200",
    mediaFrame: "border border-gray-200 bg-white text-slate-900 shadow-md shadow-slate-300/40",
    mutedLabel: "text-slate-500",
    emptyTone: "border-gray-200 bg-white text-slate-700",
    brandLabel: "text-sky-600",
    sectionLabel: "text-sky-700",
    sectionLabelAlt: "text-slate-600",
    dangerLabel: "text-red-600",
    toastSuccess: "border-emerald-300 bg-white text-emerald-700",
    toastError: "border-rose-300 bg-white text-rose-700",
  },
};

const riskTone = {
  Low: "border-green-400/40 bg-green-400/12 text-green-300 shadow-[0_0_0_1px_rgba(74,222,128,0.12)]",
  Medium: "border-yellow-400/40 bg-yellow-400/12 text-yellow-300 shadow-[0_0_0_1px_rgba(250,204,21,0.12)]",
  High: "border-red-400/40 bg-red-400/12 text-red-300 shadow-[0_0_0_1px_rgba(248,113,113,0.12)]",
};

const insightTone = {
  good: "border-green-400/35 bg-green-400/10 text-green-200",
  warning: "border-yellow-400/35 bg-yellow-400/10 text-yellow-200",
  high: "border-red-400/35 bg-red-400/10 text-red-200",
};

const lightRiskTone = {
  Low: "border-green-200 bg-green-50 text-green-700 shadow-sm shadow-green-100/70",
  Medium: "border-yellow-200 bg-yellow-50 text-yellow-700 shadow-sm shadow-yellow-100/70",
  High: "border-red-200 bg-red-50 text-red-700 shadow-sm shadow-red-100/70",
};

const lightInsightTone = {
  good: "border-green-200 bg-green-50 text-green-700 shadow-sm shadow-green-100/70",
  warning: "border-yellow-200 bg-yellow-50 text-yellow-700 shadow-sm shadow-yellow-100/70",
  high: "border-red-200 bg-red-50 text-red-700 shadow-sm shadow-red-100/70",
};

function Spinner({ className = "h-4 w-4" }) {
  return (
    <span
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-current border-r-transparent",
        className,
      )}
    />
  );
}

function IconShell({ children }) {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 via-cyan-400/18 to-purple-500/18 text-cyan-300 ring-1 ring-inset ring-cyan-300/15">
      {children}
    </span>
  );
}

function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M13 3c1 3-1 4 1 7 1 1 3 2 3 6a5 5 0 1 1-10 0c0-3 2-5 4-7 2-2 2-4 2-6Z" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M4 19h16" />
      <path d="M7 16V9" />
      <path d="M12 16V5" />
      <path d="M17 16v-6" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
    </svg>
  );
}

function PlannerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M8 3v3M16 3v3M4 9h16" />
      <rect x="4" y="5" width="16" height="16" rx="2" />
    </svg>
  );
}

function SummaryIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M7 8h10M7 12h10M7 16h6" />
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}

function EmptyState({ theme, title, message }) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-dashed p-6 text-center", theme.card, theme.divider)}>
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-2xl">
        ✨
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className={cn("mt-2 text-sm", theme.subtle)}>{message}</p>
    </div>
  );
}

function LoadingPanel({ theme, label }) {
  return (
    <div className={cn("relative overflow-hidden flex h-56 items-center justify-center rounded-2xl", theme.card)}>
      <div className="flex items-center gap-3 text-sm font-medium">
        <Spinner className="h-5 w-5" />
        <span>{label}</span>
      </div>
    </div>
  );
}

function ToastViewport({ toasts, onDismiss }) {
  const activeTheme = themes[window.localStorage.getItem(THEME_KEY) || "dark"];
  return (
    <div className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "animate-enter rounded-2xl border px-4 py-3 shadow-xl backdrop-blur",
            toast.type === "success" ? activeTheme.toastSuccess : activeTheme.toastError,
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{toast.title}</p>
              <p className="mt-1 text-sm">{toast.message}</p>
            </div>
            <button className="text-xs uppercase tracking-[0.2em]" onClick={() => onDismiss(toast.id)}>
              Close
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    let message = "Something went wrong.";
    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }

  const contentType = response.headers.get("Content-Type") || "";
  if (contentType.includes("application/pdf")) {
    return response.blob();
  }
  return response.json();
}

function AuthForm({ mode, onSubmit, onSwitch, loading, theme }) {
  const [form, setForm] = useState({ email: "", password: "" });

  return (
    <div className={cn("min-h-screen px-6 py-10", theme.app)}>
      <div className="mx-auto flex min-h-[80vh] max-w-5xl items-center">
        <div className="grid w-full gap-8 md:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-enter">
            <div className={cn("relative overflow-hidden rounded-2xl p-8 md:p-10", theme.card)}>
              <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.brandLabel)}>
                Student Productivity OS
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-5xl">
                Track burnout before it tracks you.
              </h1>
              <p className={cn("mt-5 max-w-xl text-base leading-7", theme.subtle)}>
                A calm dashboard for study rhythm, sleep, mood, streaks, and weekly recovery signals.
              </p>
            </div>
          </div>

          <div className={cn("animate-enter relative overflow-hidden rounded-2xl p-8", theme.softCard)}>
            <h2 className="text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className={cn("mt-2 text-sm", theme.subtle)}>
              {mode === "login"
                ? "Sign in to continue to your dashboard."
                : "Start logging study, sleep, and mood in one place."}
            </p>

            <form
              className="mt-8 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                onSubmit(form);
              }}
            >
              <input
                type="email"
                placeholder="Email address"
                className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              />
              <input
                type="password"
                placeholder="Password"
                className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              />
              <button
                type="submit"
                disabled={loading}
                className={cn(
                  "flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
                  theme.button,
                )}
              >
                {loading && <Spinner />}
                {loading ? "Loading..." : mode === "login" ? "Login" : "Sign up"}
              </button>
            </form>

            <button className={cn("mt-5 text-sm font-medium", theme.subtle)} onClick={onSwitch}>
              {mode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ user, onLogout, themeMode, onToggleTheme, addToast }) {
  const theme = themes[themeMode];
  const activeRiskTone = themeMode === "light" ? lightRiskTone : riskTone;
  const activeInsightTone = themeMode === "light" ? lightInsightTone : insightTone;
  const [entryForm, setEntryForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    study_hours: "",
    sleep_hours: "",
    mood: "7",
  });
  const [taskForm, setTaskForm] = useState({ title: "", deadline: "" });
  const [entries, setEntries] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [burnout, setBurnout] = useState(null);
  const [insights, setInsights] = useState([]);
  const [summary, setSummary] = useState(null);
  const [achievements, setAchievements] = useState({ streak: 0, total_points: 0, badges: [] });
  const [loading, setLoading] = useState({
    dashboard: true,
    entrySubmit: false,
    taskSubmit: false,
    report: false,
  });
  const [breakSuggestion, setBreakSuggestion] = useState(breakActivities[0]);
  const [quoteIndex, setQuoteIndex] = useState(0);

  const loadDashboard = async () => {
    setLoading((current) => ({ ...current, dashboard: true }));
    try {
      const [entriesResponse, tasksResponse, burnoutResponse, insightsResponse, summaryResponse, achievementResponse] =
        await Promise.all([
          apiRequest(`/api/entries?user_id=${user.id}`),
          apiRequest(`/api/tasks?user_id=${user.id}`),
          apiRequest(`/api/burnout/latest?user_id=${user.id}`),
          apiRequest(`/api/insights?user_id=${user.id}`),
          apiRequest(`/api/summary/weekly?user_id=${user.id}`),
          apiRequest(`/api/achievements?user_id=${user.id}`),
        ]);

      setEntries(entriesResponse.entries || []);
      setTasks(tasksResponse.tasks || []);
      setBurnout(burnoutResponse.burnout || null);
      setInsights(insightsResponse.insights || []);
      setSummary(summaryResponse.summary || null);
      setAchievements(achievementResponse.achievements || { streak: 0, total_points: 0, badges: [] });
    } catch (error) {
      addToast("error", "Could not load dashboard", error.message);
    } finally {
      setLoading((current) => ({ ...current, dashboard: false }));
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user.id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIndex((current) => (current + 1) % motivationalQuotes.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const chartData = useMemo(
    () =>
      [...entries]
        .reverse()
        .map((entry) => ({
          date: entry.date?.slice(5) || entry.date,
          studyHours: Number(entry.study_hours || 0),
          sleepHours: Number(entry.sleep_hours || 0),
          mood: Number(entry.mood || 0),
        })),
    [entries],
  );

  const pendingTasks = tasks.filter((task) => !task.completed);
  const completedTasks = tasks.filter((task) => task.completed);

  const stats = [
    {
      title: "Burnout score",
      value: burnout ? `${burnout.score}/100` : "--",
      meta: burnout ? burnout.risk_level : "No data",
      icon: <FlameIcon />,
      tone: burnout ? activeRiskTone[burnout.risk_level] : theme.emptyTone,
    },
    {
      title: "Current streak",
      value: `${achievements.streak || 0} days`,
      meta: "Daily consistency",
      icon: <SparkIcon />,
      tone: "border-cyan-400/35 bg-cyan-400/12 text-cyan-200 shadow-[0_0_0_1px_rgba(34,211,238,0.10)]",
    },
    {
      title: "Total points",
      value: `${achievements.total_points || 0}`,
      meta: "Momentum score",
      icon: <SummaryIcon />,
      tone: "border-purple-400/35 bg-purple-400/12 text-purple-200 shadow-[0_0_0_1px_rgba(192,132,252,0.10)]",
    },
  ];

  const refreshDerivedState = async () => {
    try {
      const [burnoutResponse, insightsResponse, summaryResponse, achievementResponse] = await Promise.all([
        apiRequest(`/api/burnout/latest?user_id=${user.id}`),
        apiRequest(`/api/insights?user_id=${user.id}`),
        apiRequest(`/api/summary/weekly?user_id=${user.id}`),
        apiRequest(`/api/achievements?user_id=${user.id}`),
      ]);

      setBurnout(burnoutResponse.burnout || null);
      setInsights(insightsResponse.insights || []);
      setSummary(summaryResponse.summary || null);
      setAchievements(achievementResponse.achievements || { streak: 0, total_points: 0, badges: [] });
    } catch (error) {
      addToast("error", "Refresh failed", error.message);
    }
  };

  const handleEntrySubmit = async (event) => {
    event.preventDefault();
    setLoading((current) => ({ ...current, entrySubmit: true }));

    try {
      const payload = await apiRequest("/api/entries", {
        method: "POST",
        body: JSON.stringify({ ...entryForm, user_id: user.id }),
      });

      setEntries((current) => [payload.entry, ...current]);
      setBurnout({
        score: payload.entry.burnout_score,
        risk_level: payload.entry.risk_level,
        based_on_date: payload.entry.date,
        study_hours: payload.entry.study_hours,
        sleep_hours: payload.entry.sleep_hours,
        mood: payload.entry.mood,
      });
      setEntryForm((current) => ({
        ...current,
        study_hours: "",
        sleep_hours: "",
        mood: "7",
      }));

      addToast("success", "Entry saved", "Your dashboard updated instantly.");
      await refreshDerivedState();
    } catch (error) {
      addToast("error", "Could not save entry", error.message);
    } finally {
      setLoading((current) => ({ ...current, entrySubmit: false }));
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setLoading((current) => ({ ...current, taskSubmit: true }));

    try {
      const payload = await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ ...taskForm, user_id: user.id }),
      });
      setTasks((current) => [...current, payload.task]);
      setTaskForm({ title: "", deadline: "" });
      addToast("success", "Task added", "Planner updated successfully.");
    } catch (error) {
      addToast("error", "Could not add task", error.message);
    } finally {
      setLoading((current) => ({ ...current, taskSubmit: false }));
    }
  };

  const handleToggleTask = async (task) => {
    try {
      const payload = task.completed
        ? await apiRequest(`/api/tasks/${task.id}`, {
            method: "PUT",
            body: JSON.stringify({ completed: false }),
          })
        : await apiRequest("/api/tasks/complete", {
            method: "POST",
            body: JSON.stringify({ task_id: task.id }),
          });

      setTasks((current) => current.map((item) => (item.id === task.id ? payload.task : item)));
      addToast("success", "Task updated", payload.task.completed ? "Marked completed." : "Moved back to pending.");
    } catch (error) {
      addToast("error", "Could not update task", error.message);
    }
  };

  const handleDownloadReport = async () => {
    setLoading((current) => ({ ...current, report: true }));
    try {
      const file = await apiRequest(`/api/report/weekly?user_id=${user.id}`);
      const url = window.URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "weekly-productivity-report.pdf";
      anchor.click();
      window.URL.revokeObjectURL(url);
      addToast("success", "Report downloaded", "Your weekly PDF report is ready.");
    } catch (error) {
      addToast("error", "Report download failed", error.message);
    } finally {
      setLoading((current) => ({ ...current, report: false }));
    }
  };

  return (
    <div className={cn(theme.app, "transition-colors duration-300")}>
      <div className="absolute inset-x-0 top-0 -z-0 h-[30rem] bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.24),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(34,211,238,0.18),_transparent_30%),radial-gradient(circle_at_center,_rgba(168,85,247,0.08),_transparent_42%)]" />

      <div className="relative z-10 animate-fade-in px-6 py-8">
        <div className="mx-auto max-w-7xl space-y-10">
          <nav className={cn("animate-slide-up relative overflow-hidden px-6 py-4", theme.navbar)}>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className={cn("text-xs font-semibold uppercase tracking-[0.35em]", theme.brandLabel)}>Burnout Tracker</p>
                <h1 className="mt-1 text-3xl font-bold">Student Productivity OS</h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a href="#dashboard" className={cn("rounded-full px-4 py-2 text-sm font-medium", theme.chip)}>
                  Dashboard
                </a>
                <a href="#about" className={cn("rounded-full px-4 py-2 text-sm font-medium", theme.chip)}>
                  About
                </a>
                <button
                  onClick={onToggleTheme}
                  className={cn("px-4 py-2 text-sm font-medium", theme.secondaryButton)}
                >
                  {themeMode === "dark" ? "Light mode" : "Dark mode"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className={cn("rounded-2xl px-4 py-3 text-sm", theme.chip)}>
                  <p className="font-semibold">{user.email}</p>
                  <p className={theme.subtle}>Signed in</p>
                </div>
                <button
                  onClick={onLogout}
                  className={cn(
                    "px-4 py-3 text-sm font-semibold",
                    theme.button,
                  )}
                >
                  Logout
                </button>
              </div>
            </div>
          </nav>

          <section id="dashboard" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className={cn("interactive-panel animate-slide-up relative overflow-hidden p-8", theme.card)}>
              <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>Overview</p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">A calmer dashboard for study momentum.</h2>
              <p className={cn("mt-4 max-w-2xl text-base leading-7", theme.subtle)}>
                Track burnout, planner tasks, mood trends, and recovery signals in one startup-style workspace built
                for students.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={handleDownloadReport}
                  disabled={loading.report}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
                    theme.button,
                  )}
                >
                  {loading.report && <Spinner />}
                  {loading.report ? "Loading..." : "Download report"}
                </button>
                <span className={cn("rounded-2xl px-4 py-3 text-sm", theme.chip)}>
                  {entries.length} entries logged
                </span>
              </div>
            </div>

            <div className={cn("interactive-panel animate-slide-up delay-1 relative overflow-hidden p-8", theme.softCard)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabelAlt)}>Mood refresher</p>
                  <h3 className="mt-3 text-3xl font-bold">Reset your energy for the next session.</h3>
                </div>
                <IconShell>
                  <SparkIcon />
                </IconShell>
              </div>
              <p className={cn("mt-4 text-sm leading-6", theme.subtle)}>{motivationalQuotes[quoteIndex]}</p>
              <div className={cn("mt-5 overflow-hidden rounded-2xl", theme.mediaFrame)}>
                <iframe
                  title="Relaxing lofi music"
                  className="h-52 w-full"
                  src="https://www.youtube.com/embed/jfKfPfyJRdk?si=zG6YzQ7O8L0L2vZQ"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className={cn("relative overflow-hidden mt-5 rounded-2xl p-4", theme.card)}>
                <p className="text-sm font-semibold">Break suggestion</p>
                <p className={cn("mt-2 text-sm", theme.subtle)}>{breakSuggestion}</p>
                <button
                  className={cn(
                    "mt-4 px-4 py-3 text-sm font-semibold",
                    theme.secondaryButton,
                  )}
                  onClick={() =>
                    setBreakSuggestion(
                      breakActivities[Math.floor(Math.random() * breakActivities.length)],
                    )
                  }
                >
                  Suggest break activity
                </button>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className={cn("interactive-card animate-slide-up delay-1 relative overflow-hidden p-6", theme.softCard)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={cn("text-sm font-medium", theme.subtle)}>{stat.title}</p>
                    <p className="mt-3 text-3xl font-semibold">{stat.value}</p>
                  </div>
                  <IconShell>{stat.icon}</IconShell>
                </div>
                <div className={cn("mt-6 rounded-2xl border px-4 py-3 text-sm font-medium", stat.tone)}>{stat.meta}</div>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className={cn("interactive-panel animate-slide-up delay-2 relative overflow-hidden p-6", theme.softCard)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>Planner</p>
                  <h3 className="mt-2 text-3xl font-bold">Study planner</h3>
                </div>
                <IconShell>
                  <PlannerIcon />
                </IconShell>
              </div>

              <form className="mt-6 space-y-4" onSubmit={handleTaskSubmit}>
                <input
                  className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                  placeholder="Task title"
                  value={taskForm.title}
                  onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                />
                <input
                  type="date"
                  className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                  value={taskForm.deadline}
                  onChange={(event) => setTaskForm((current) => ({ ...current, deadline: event.target.value }))}
                />
                <button
                  type="submit"
                  disabled={loading.taskSubmit}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
                    theme.button,
                  )}
                >
                  {loading.taskSubmit && <Spinner />}
                  {loading.taskSubmit ? "Loading..." : "Add task"}
                </button>
              </form>

              <div className="mt-8 space-y-6">
                <div>
                  <h4 className={cn("text-sm font-semibold uppercase tracking-[0.25em]", theme.sectionLabel)}>Pending tasks</h4>
                  <div className="mt-4 space-y-3">
                    {pendingTasks.length ? (
                      pendingTasks.map((task) => (
                        <button
                          key={task.id}
                          onClick={() => handleToggleTask(task)}
                          className={cn(
                            "interactive-card flex w-full items-center justify-between rounded-2xl p-4 text-left",
                            theme.card,
                          )}
                        >
                          <div>
                            <p className="font-medium">{task.title}</p>
                            <p className={cn("mt-1 text-sm", theme.subtle)}>Due {task.deadline}</p>
                          </div>
                          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", theme.chip)}>Mark done</span>
                        </button>
                      ))
                    ) : (
                      <EmptyState
                        theme={theme}
                        title="No pending tasks"
                        message="Add one focused task with a deadline to start planning your week."
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h4 className={cn("text-sm font-semibold uppercase tracking-[0.25em]", theme.sectionLabelAlt)}>Completed tasks</h4>
                  <div className="mt-4 space-y-3">
                    {completedTasks.length ? (
                      completedTasks.map((task) => (
                        <button
                          key={task.id}
                          onClick={() => handleToggleTask(task)}
                          className={cn(
                            "interactive-card flex w-full items-center justify-between rounded-2xl p-4 text-left",
                            theme.card,
                          )}
                        >
                          <div>
                            <p className="font-medium line-through">{task.title}</p>
                            <p className={cn("mt-1 text-sm", theme.subtle)}>Completed</p>
                          </div>
                          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", theme.chip)}>Undo</span>
                        </button>
                      ))
                    ) : (
                      <EmptyState
                        theme={theme}
                        title="Nothing completed yet"
                        message="Your finished study tasks will show up here as momentum builds."
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className={cn("interactive-panel animate-slide-up delay-2 relative overflow-hidden p-6", theme.softCard)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabelAlt)}>Charts</p>
                  <h3 className="mt-2 text-3xl font-bold">Study and recovery trends</h3>
                </div>
                <IconShell>
                  <ChartIcon />
                </IconShell>
              </div>

              {loading.dashboard ? (
                <LoadingPanel theme={theme} label="Loading charts..." />
              ) : chartData.length ? (
                <div className="mt-6 grid grid-cols-1 gap-6">
                  <div className={cn("relative overflow-hidden rounded-2xl p-4", theme.card)}>
                    <p className="mb-4 text-sm font-semibold">Study hours over time</p>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                          <XAxis dataKey="date" stroke="#94a3b8" />
                          <YAxis stroke="#94a3b8" />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="studyHours" stroke="#34d399" strokeWidth={3} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className={cn("relative overflow-hidden rounded-2xl p-4", theme.card)}>
                    <p className="mb-4 text-sm font-semibold">Sleep hours over time</p>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                          <XAxis dataKey="date" stroke="#94a3b8" />
                          <YAxis stroke="#94a3b8" />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="sleepHours" stroke="#38bdf8" strokeWidth={3} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className={cn("relative overflow-hidden rounded-2xl p-4", theme.card)}>
                    <p className="mb-4 text-sm font-semibold">Mood trend</p>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                          <XAxis dataKey="date" stroke="#94a3b8" />
                          <YAxis stroke="#94a3b8" />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="mood" fill="#a78bfa" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    theme={theme}
                    title="No chart data yet"
                    message="Log your first study entry and your trend charts will appear here automatically."
                  />
                </div>
              )}
            </div>
          </section>

          <section className={cn("interactive-panel animate-slide-up delay-3 relative overflow-hidden p-6", theme.softCard)}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>AI insights</p>
                <h3 className="mt-2 text-3xl font-bold">Rule-based signals from your recent week</h3>
              </div>
              <IconShell>
                <SparkIcon />
              </IconShell>
            </div>

            {loading.dashboard ? (
              <div className="mt-6">
                <LoadingPanel theme={theme} label="Loading insights..." />
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {insights.map((insight, index) => (
                  <div
                    key={`${insight.title}-${index}`}
                    className={cn(
                      "interactive-card relative overflow-hidden rounded-2xl border p-5",
                      activeInsightTone[insight.level] || theme.emptyTone,
                    )}
                  >
                    <p className="text-sm font-semibold uppercase tracking-[0.2em]">{insight.level}</p>
                    <h4 className="mt-3 text-lg font-semibold">{insight.title}</h4>
                    <p className="mt-3 text-sm leading-6">{insight.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className={cn("interactive-panel animate-slide-up delay-3 relative overflow-hidden p-6", theme.softCard)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>Daily entry</p>
                  <h3 className="mt-2 text-3xl font-bold">Log today's study rhythm</h3>
                </div>
                <IconShell>
                  <SummaryIcon />
                </IconShell>
              </div>

              <form className="mt-6 grid grid-cols-1 gap-4" onSubmit={handleEntrySubmit}>
                <input
                  type="date"
                  className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                  value={entryForm.date}
                  onChange={(event) => setEntryForm((current) => ({ ...current, date: event.target.value }))}
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Study hours"
                  className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                  value={entryForm.study_hours}
                  onChange={(event) => setEntryForm((current) => ({ ...current, study_hours: event.target.value }))}
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Sleep hours"
                  className={cn("w-full rounded-2xl px-4 py-3 text-sm", theme.input)}
                  value={entryForm.sleep_hours}
                  onChange={(event) => setEntryForm((current) => ({ ...current, sleep_hours: event.target.value }))}
                />
                <select
                  className={cn(
                    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan-400",
                    themeMode === "dark" && "border-white/10 bg-white/5 text-white backdrop-blur-lg",
                  )}
                  value={entryForm.mood}
                  onChange={(event) => setEntryForm((current) => ({ ...current, mood: event.target.value }))}
                >
                  {moodOptions.map((value) => (
                    <option key={value} value={value} className="bg-white text-gray-900">
                      Mood {value}/10
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={loading.entrySubmit}
                  className={cn(
                    "flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
                    theme.button,
                  )}
                >
                  {loading.entrySubmit && <Spinner />}
                  {loading.entrySubmit ? "Loading..." : "Save daily entry"}
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 gap-6">
              <div className={cn("interactive-card animate-slide-up delay-4 relative overflow-hidden p-6", theme.softCard)}>
                <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.dangerLabel)}>Latest burnout</p>
                {burnout ? (
                  <>
                    <div className="mt-4 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-4xl font-semibold">{burnout.score}/100</p>
                        <p className={cn("mt-2 text-sm", theme.subtle)}>Based on {burnout.based_on_date}</p>
                      </div>
                      <span className={cn("rounded-2xl border px-4 py-2 text-sm font-semibold", activeRiskTone[burnout.risk_level])}>
                        {burnout.risk_level}
                      </span>
                    </div>
                    <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                      <div className={cn("rounded-2xl p-3", theme.card)}>
                        <p className={cn("text-xs uppercase tracking-[0.2em]", theme.mutedLabel)}>Study</p>
                        <p className="mt-2 text-lg font-semibold">{burnout.study_hours}h</p>
                      </div>
                      <div className={cn("rounded-2xl p-3", theme.card)}>
                        <p className={cn("text-xs uppercase tracking-[0.2em]", theme.mutedLabel)}>Sleep</p>
                        <p className="mt-2 text-lg font-semibold">{burnout.sleep_hours}h</p>
                      </div>
                      <div className={cn("rounded-2xl p-3", theme.card)}>
                        <p className={cn("text-xs uppercase tracking-[0.2em]", theme.mutedLabel)}>Mood</p>
                        <p className="mt-2 text-lg font-semibold">{burnout.mood}/10</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      theme={theme}
                      title="No burnout score yet"
                      message="Save your first daily entry to calculate a burnout score."
                    />
                  </div>
                )}
              </div>

              <div className={cn("interactive-card animate-slide-up delay-4 relative overflow-hidden p-6", theme.softCard)}>
                <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabelAlt)}>Weekly summary</p>
                {summary ? (
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className={cn("rounded-2xl p-4", theme.card)}>
                      <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Total study</p>
                      <p className="mt-2 text-2xl font-semibold">{summary.total_study_hours}h</p>
                    </div>
                    <div className={cn("rounded-2xl p-4", theme.card)}>
                      <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Avg sleep</p>
                      <p className="mt-2 text-2xl font-semibold">{summary.average_sleep_hours}h</p>
                    </div>
                    <div className={cn("rounded-2xl p-4", theme.card)}>
                      <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Avg mood</p>
                      <p className="mt-2 text-2xl font-semibold">{summary.average_mood}/10</p>
                    </div>
                    <div className={cn("rounded-2xl p-4", theme.card)}>
                      <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Trend</p>
                      <p className="mt-2 text-2xl font-semibold">{summary.burnout_trend}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      theme={theme}
                      title="No weekly summary yet"
                      message="A summary appears after you start logging daily entries."
                    />
                  </div>
                )}
              </div>
            </div>

            <div className={cn("interactive-panel animate-slide-up delay-4 relative overflow-hidden p-6", theme.softCard)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabelAlt)}>Achievements</p>
                  <h3 className="mt-2 text-3xl font-bold">Streaks, points, and badges</h3>
                </div>
                <IconShell>
                  <FlameIcon />
                </IconShell>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className={cn("relative overflow-hidden rounded-2xl p-5", theme.card)}>
                  <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Streak</p>
                  <p className="mt-3 text-3xl font-semibold">{achievements.streak || 0}</p>
                </div>
                <div className={cn("relative overflow-hidden rounded-2xl p-5", theme.card)}>
                  <p className={cn("text-xs uppercase tracking-[0.2em]", theme.subtle)}>Points</p>
                  <p className="mt-3 text-3xl font-semibold">{achievements.total_points || 0}</p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {achievements.badges?.length ? (
                  achievements.badges.map((badge) => (
                    <div key={badge.name} className={cn("interactive-card relative overflow-hidden rounded-2xl p-5", theme.card)}>
                      <p className="text-2xl">{badge.icon}</p>
                      <h4 className="mt-3 text-lg font-semibold">{badge.name}</h4>
                      <p className={cn("mt-2 text-sm leading-6", theme.subtle)}>{badge.description}</p>
                    </div>
                  ))
                ) : (
                  <div className="sm:col-span-2">
                    <EmptyState
                      theme={theme}
                      title="No badges yet"
                      message="Log daily entries consistently and your first badges will unlock here."
                    />
                  </div>
                )}
              </div>
            </div>

            <div className={cn("interactive-panel animate-slide-up delay-4 relative overflow-hidden p-6", theme.softCard)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>History</p>
                  <h3 className="mt-2 text-3xl font-bold">Past entries</h3>
                </div>
                <IconShell>
                  <SummaryIcon />
                </IconShell>
              </div>

              {loading.dashboard ? (
                <div className="mt-6">
                  <LoadingPanel theme={theme} label="Loading entries..." />
                </div>
              ) : entries.length ? (
                <div className="mt-6 space-y-4">
                  {entries.map((entry) => (
                    <div key={entry.id} className={cn("interactive-card relative overflow-hidden rounded-2xl p-5", theme.card)}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold">{entry.date}</p>
                          <p className={cn("mt-1 text-sm", theme.subtle)}>
                            Study {entry.study_hours}h | Sleep {entry.sleep_hours}h | Mood {entry.mood}/10
                          </p>
                        </div>
                        <span className={cn("rounded-2xl border px-3 py-2 text-xs font-semibold", activeRiskTone[entry.risk_level])}>
                          {entry.burnout_score}/100 | {entry.risk_level}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    theme={theme}
                    title="No entries yet"
                    message="Add your first daily check-in to start building a meaningful dashboard."
                  />
                </div>
              )}
            </div>
          </section>

          <section id="about" className={cn("animate-slide-up delay-4 relative overflow-hidden p-6", theme.navbar)}>
            <p className={cn("text-sm font-semibold uppercase tracking-[0.3em]", theme.sectionLabel)}>About</p>
            <h3 className="mt-3 text-3xl font-bold">Built to make self-awareness easier.</h3>
            <p className={cn("mt-4 max-w-3xl text-sm leading-7", theme.subtle)}>
              This dashboard combines study logging, planner tasks, recovery metrics, burnout scoring, weekly summary,
              and rule-based AI insights into one simple workspace. The goal is not just to work harder, but to keep
              your habits sustainable.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  });
  const [authMode, setAuthMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [themeMode, setThemeMode] = useState(() => window.localStorage.getItem(THEME_KEY) || "dark");

  const addToast = (type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, type, title, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3500);
  };

  const dismissToast = (id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  useEffect(() => {
    window.localStorage.setItem(THEME_KEY, themeMode);
  }, [themeMode]);

  const handleAuthSubmit = async (form) => {
    setAuthLoading(true);
    try {
      const path = authMode === "login" ? "/api/login" : "/api/signup";
      const payload = await apiRequest(path, {
        method: "POST",
        body: JSON.stringify(form),
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload.user));
      setUser(payload.user);
      addToast("success", authMode === "login" ? "Logged in" : "Account created", payload.message);
    } catch (error) {
      addToast("error", "Authentication failed", error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    addToast("success", "Logged out", "See you again soon.");
  };

  return (
    <>
      {user ? (
        <Dashboard
          user={user}
          onLogout={handleLogout}
          themeMode={themeMode}
          onToggleTheme={() => setThemeMode((current) => (current === "dark" ? "light" : "dark"))}
          addToast={addToast}
        />
      ) : (
        <AuthForm
          mode={authMode}
          onSubmit={handleAuthSubmit}
          onSwitch={() => setAuthMode((current) => (current === "login" ? "signup" : "login"))}
          loading={authLoading}
          theme={themes[themeMode]}
        />
      )}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
