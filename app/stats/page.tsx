import { Suspense } from "react";
import type { Metadata } from "next";
import { Nav } from "@/components/Brand";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Воронка", robots: { index: false } };

// Воронка за последние 30 дней. Открывается по ключу: /stats?key=STATS_KEY
const STEPS: [string, string][] = [
  ["landing_view", "Открыли главную"],
  ["example_click", "Попробовали пример"],
  ["input_started", "Начали вставлять свою переписку"],
  ["review_created", "Получили разбор своей переписки"],
  ["review_view", "Открыли разбор (свой или пример)"],
  ["answer_copied", "Скопировали готовый ответ"],
  ["rules_copied", "Скопировали памятку менеджеру"],
  ["comeback_copied", "Скопировали сообщение для клиента"],
  ["share_click", "Отправили знакомому"],
  ["cta_click", "Нажали «Обсудить внедрение»"],
];

const VERDICTS: Record<string, string> = { lost: "клиент ушёл", won: "продажа", open: "клиент ждёт" };

export default function StatsPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  return (
    <Suspense fallback={null}>
      <Stats searchParams={searchParams} />
    </Suspense>
  );
}

async function Stats({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const expected = process.env.STATS_KEY;
  if (!expected || key !== expected) {
    return (
      <main className="wrap page-plain">
        <h1>Нужен ключ доступа</h1>
        <p className="sub">Откройте страницу по ссылке вида /stats?key=… Ключ задаётся в переменной STATS_KEY.</p>
      </main>
    );
  }

  const { rows, outcomes } = loadFunnel();
  const by = new Map(rows.map((r) => [r.name, r]));
  const first = by.get(STEPS[0][0])?.uniq || 0;

  return (
    <>
      <Nav />
      <main className="wrap page-plain">
        <div>
          <h1>Воронка за 30 дней</h1>
          <div className="grades" style={{ marginTop: 32 }}>
            {STEPS.map(([id, title]) => {
              const r = by.get(id);
              const uniq = r?.uniq || 0;
              const pct = first ? Math.round((uniq / first) * 100) : 0;
              return (
                <div className="grade-row" key={id} style={{ gridTemplateColumns: "1fr 120px" }}>
                  <div>
                    <b>{title}</b>
                    <span className="hint" style={{ marginLeft: 10 }}>
                      {uniq} уникальных, {r?.total || 0} всего
                    </span>
                    <div style={{ height: 6, background: "var(--surface-2)", borderRadius: 3, marginTop: 10 }}>
                      <div style={{ width: `${pct}%`, height: 6, background: "var(--red)", borderRadius: 3 }} />
                    </div>
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 560, textAlign: "right", letterSpacing: "-0.03em" }}>{pct}%</div>
                </div>
              );
            })}
          </div>
          <p className="loss-note" style={{ marginTop: 24 }}>
            Итоги разобранных переписок:{" "}
            {outcomes.length ? outcomes.map((o) => `${VERDICTS[o.outcome] ?? o.outcome}: ${o.n}`).join(", ") : "пока нет"}
          </p>
        </div>
      </main>
    </>
  );
}

function loadFunnel() {
  const since = Date.now() - 30 * 24 * 3600 * 1000;
  const rows = db()
    .prepare(
      `SELECT name, COUNT(*) AS total, COUNT(DISTINCT COALESCE(check_id, visitor)) AS uniq
       FROM events WHERE created_at > ? GROUP BY name`,
    )
    .all(since) as { name: string; total: number; uniq: number }[];
  const outcomes = db()
    .prepare("SELECT json_extract(report, '$.verdict') AS outcome, COUNT(*) AS n FROM reviews WHERE created_at > ? GROUP BY outcome")
    .all(since) as { outcome: string; n: number }[];
  return { rows, outcomes };
}
