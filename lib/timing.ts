import type { ChatMsg } from "./review-types";

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

// Сколько клиент ждал ответа менеджера, в минутах. Считаем по времени сообщений,
// переход через полночь учитываем. first: первый ответ, longest: самое долгое ожидание.
export function replyTimes(messages: ChatMsg[]): { first: number | null; longest: number | null } {
  const waits: number[] = [];
  let waitingSince: string | null = null;
  for (const m of messages) {
    if (m.from === "client") {
      if (waitingSince == null && m.time) waitingSince = m.time;
    } else if (waitingSince != null && m.time) {
      let d = toMin(m.time) - toMin(waitingSince);
      if (d < 0) d += 24 * 60;
      waits.push(d);
      waitingSince = null;
    } else {
      waitingSince = null;
    }
  }
  return { first: waits.length ? waits[0] : null, longest: waits.length ? Math.max(...waits) : null };
}

export function formatWait(min: number): string {
  if (min < 1) return "меньше минуты";
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}
