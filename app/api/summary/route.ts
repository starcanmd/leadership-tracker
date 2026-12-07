import { NextResponse } from "next/server";
import { loadState, summarize } from "@/lib/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const { state, updatedAt } = await loadState();
  return NextResponse.json(summarize(state, updatedAt), { headers: { "Cache-Control": "no-store" } });
}
