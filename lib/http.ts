import "server-only";
import { NextResponse } from "next/server";

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}
