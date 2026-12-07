import { NextResponse } from "next/server";
import { passcodeOk, saveState, summarize } from "@/lib/server";
import { EMPTY, type State } from "@/lib/types";
export const runtime = "nodejs";
export async function POST(req: Request) {
  let code = "", state: State | null = null;
  try { const b = await req.json(); code = String(b?.code ?? ""); state = b?.state ?? null; } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  if (!passcodeOk(code)) return NextResponse.json({ error: "Passcode not recognized." }, { status: 403 });
  if (!state || typeof state !== "object" || !Array.isArray(state.presentations) || !Array.isArray(state.reasons) || !Array.isArray(state.checks) || typeof state.weeks !== "object")
    return NextResponse.json({ error: "Bad state" }, { status: 400 });
  const clean: State = { ...EMPTY, weeks: state.weeks, checks: state.checks, presentations: state.presentations, reasons: state.reasons };
  const updatedAt = await saveState(clean);
  return NextResponse.json({ updatedAt, summary: summarize(clean, updatedAt) }, { headers: { "Cache-Control": "no-store" } });
}
