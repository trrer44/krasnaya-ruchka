import { NextResponse } from "next/server";
import { track } from "@/lib/db";

// Воронка: какие шаги проходят предприниматели и где уходят. Смотреть на /stats.
const ALLOWED = new Set([
  "landing_view",
  "input_started",
  "example_click",
  "review_view",
  "answer_copied",
  "rules_copied",
  "comeback_copied",
  "share_click",
  "cta_click",
]);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { name?: string; ref?: string; visitor?: string } | null;
  if (!body?.name || !ALLOWED.has(body.name)) return NextResponse.json({ ok: false }, { status: 400 });
  track(body.name, body.ref?.slice(0, 24) ?? null, body.visitor?.slice(0, 40) ?? null);
  return NextResponse.json({ ok: true });
}
