"use client";

// Анонимный id посетителя для воронки. Хранится только в браузере.
export function visitorId(): string {
  try {
    let v = localStorage.getItem("kr_visitor");
    if (!v) {
      v = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("kr_visitor", v);
    }
    return v;
  } catch {
    return "anon";
  }
}

export function sendEvent(name: string, ref?: string) {
  const body = JSON.stringify({ name, ref, visitor: visitorId() });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {}
  fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
}
