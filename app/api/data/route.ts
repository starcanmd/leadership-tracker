import { NextResponse } from "next/server";
import { loadState, passcodeConfigured, passcodeOk } from "@/lib/server";
export const runtime = "nodejs";
export async function POST(req: Request) {
  let code = "";
  try { code = String((await req.json())?.code ?? ""); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  if (!passcodeConfigured()) return NextResponse.json({ error: "Set TRACKER_PASSCODE in Vercel first." }, { status: 503 });
  if (!passcodeOk(code)) return NextResponse.json({ error: "Passcode not recognized." }, { status: 403 });
  return NextResponse.json(await loadState(), { headers: { "Cache-Control": "no-store" } });
}
