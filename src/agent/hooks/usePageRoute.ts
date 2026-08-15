import { useCallback, useEffect, useState } from "react";

export type AppPage =
  | "workbench"
  | "skills"
  | "results"
  | "residents"
  | "dashboard"
  | "resources";

const VALID: AppPage[] = [
  "workbench",
  "skills",
  "results",
  "residents",
  "dashboard",
  "resources",
];

function pageFromHash(): AppPage {
  const raw = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return VALID.includes(raw as AppPage) ? (raw as AppPage) : "workbench";
}

function taskFromHash(): string | null {
  const hash = window.location.hash.replace(/^#\/?/, "");
  const q = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
  if (!q) return null;
  const params = new URLSearchParams(q);
  const t = params.get("task");
  return t ? decodeURIComponent(t) : null;
}

export function usePageRoute(defaultPage: AppPage = "workbench") {
  const [page, setPageState] = useState<AppPage>(() => pageFromHash() || defaultPage);
  const [focusTask, setFocusTaskState] = useState<string | null>(() => taskFromHash());

  useEffect(() => {
    const sync = () => {
      setPageState(pageFromHash() || defaultPage);
      setFocusTaskState(taskFromHash());
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [defaultPage]);

  const setPage = useCallback((next: AppPage, opts?: { task?: string | null }) => {
    const task = opts && "task" in opts ? opts.task : undefined;
    const base = `#${next}`;
    const nextHash =
      next === "results" && task ? `${base}?task=${encodeURIComponent(task)}` : base;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setPageState(next);
    setFocusTaskState(next === "results" && task ? task : next === "results" ? taskFromHash() : null);
  }, []);

  const clearFocusTask = useCallback(() => {
    setFocusTaskState(null);
    if (page === "results" && window.location.hash.includes("?task=")) {
      window.location.hash = "#results";
    }
  }, [page]);

  return [page, setPage, focusTask, clearFocusTask] as const;
}
