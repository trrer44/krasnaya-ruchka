import type { ChatMsg } from "./review-types";

// Разбирает переписку, скопированную из мессенджера, на сообщения.
// Понимает строки вида «[12:04] Марина: текст», «12.12.2026, 14:03 - Марина: текст»,
// «Марина: текст» и заголовки Telegram «Марина, [12.12.2026 14:03]».
// Нужен для демо-режима и для примеров. С ключом переписку разбирает модель.

const SPEAKER =
  /^\[?\s*(?:\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?,?\s*)?(\d{1,2}:\d{2})?(?::\d{2})?\s*\]?\s*(?:[-–]\s*)?([^\n:[\]]{1,40}?):\s+(.+)$/;
const TG_HEADER = /^([^\n,[\]]{1,40}),\s*\[(?:[\d./]+\s*)?(\d{1,2}:\d{2})(?::\d{2})?\]$/;
const SELF = /^(вы|я|менеджер|продавец|администратор|оператор)$/i;

export type RawMsg = { name: string | null; time?: string; text: string };

// Сообщения с именами, как они стоят в переписке. Роли (клиент или менеджер) здесь не решаем.
export function splitChat(input: string): RawMsg[] {
  const lines = input
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Имя считаем говорящим, если перед ним есть время или оно встречается хотя бы дважды.
  const counts = new Map<string, number>();
  for (const l of lines) {
    const m = l.match(SPEAKER);
    if (m) counts.set(m[2].trim(), (counts.get(m[2].trim()) || 0) + 1);
  }

  const raw: RawMsg[] = [];
  for (const l of lines) {
    const tg = l.match(TG_HEADER);
    if (tg) {
      raw.push({ name: tg[1].trim(), time: tg[2], text: "" });
      continue;
    }
    const m = l.match(SPEAKER);
    if (m && (m[1] || (counts.get(m[2].trim()) || 0) >= 2)) {
      raw.push({ name: m[2].trim(), time: m[1], text: m[3].trim() });
      continue;
    }
    const last = raw[raw.length - 1];
    if (last && last.name) last.text = last.text ? `${last.text}\n${l}` : l;
    else raw.push({ name: null, text: l });
  }

  return raw.filter((r) => r.text);
}

// Роли по простому правилу: клиент тот, кто пишет первым под своим именем, остальные менеджер
export function guessClient(msgs: RawMsg[]): string | null {
  const named = msgs.filter((r) => r.name);
  return named.find((r) => !SELF.test(r.name!))?.name ?? named[0]?.name ?? null;
}

export function parseChat(input: string): ChatMsg[] {
  const msgs = splitChat(input);
  if (!msgs.length) return [];

  // Без имён: строки по очереди, первым пишет клиент.
  if (msgs.every((r) => !r.name)) {
    return msgs.map((r, i) => ({ from: i % 2 === 0 ? "client" : "manager", text: r.text }));
  }

  const clientName = guessClient(msgs);
  return msgs.map((r) => ({
    from: r.name === clientName ? "client" : "manager",
    text: r.text,
    ...(r.time ? { time: r.time } : {}),
  }));
}

export function normalizeChat(s: string): string {
  return s
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}
