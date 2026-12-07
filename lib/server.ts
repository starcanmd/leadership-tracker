import "server-only";
import { timingSafeEqual } from "crypto";
import { getJSON, setJSON } from "./store";
import { EMPTY, type State, type Summary } from "./types";

// The passcode lives in the TRACKER_PASSCODE environment variable on Vercel. It is never in the code.
export function passcodeOk(code: string): boolean {
  const want = process.env.TRACKER_PASSCODE || "";
  if (!want) return false;
  const a = Buffer.from(code.trim());
  const b = Buffer.from(want.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}
export const passcodeConfigured = () => Boolean(process.env.TRACKER_PASSCODE);

export async function loadState(): Promise<{ state: State; updatedAt: string | null }> {
  const saved = await getJSON<{ state: State; updatedAt: string }>("state");
  return { state: { ...EMPTY, ...(saved?.state ?? {}) }, updatedAt: saved?.updatedAt ?? null };
}
export async function saveState(state: State): Promise<string> {
  const updatedAt = new Date().toISOString();
  await setJSON("state", { state, updatedAt });
  return updatedAt;
}

// The public summary holds counts only. Names, notes and the reasons themselves stay behind the passcode.
export function summarize(state: State, updatedAt: string | null): Summary {
  const weeks = Object.values(state.weeks).filter((w) => w.className.trim() || w.concise || w.phrase || w.notes.trim());
  const shares = state.presentations
    .filter((p) => typeof p.estimate === "number")
    .map((p) => ({ date: p.date, estimate: p.estimate as number }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const byTheme = new Map<string, Set<string>>();
  for (const r of state.reasons) {
    const t = r.theme.trim().toLowerCase();
    if (!t) continue;
    if (!byTheme.has(t)) byTheme.set(t, new Set());
    byTheme.get(t)!.add(r.person.trim().toLowerCase());
  }
  return {
    weeksLogged: weeks.length,
    weeksConcise: weeks.filter((w) => w.concise).length,
    checksDone: state.checks.length,
    checksNoDifference: state.checks.filter((c) => !c.ranLonger).length,
    shares,
    inRange: shares.filter((s) => s.estimate >= 50 && s.estimate <= 60).length,
    peopleAsked: new Set(state.reasons.map((r) => r.quarter + "|" + r.person.trim().toLowerCase())).size,
    themesAtThree: [...byTheme.values()].filter((s) => s.size >= 3).length,
    updatedAt,
  };
}
