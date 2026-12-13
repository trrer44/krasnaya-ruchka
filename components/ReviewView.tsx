import Link from "next/link";
import { Arrow, Nav, PenCircle } from "./Brand";
import { CopyButton } from "./CopyButton";
import { MoneyCalc } from "./MoneyCalc";
import { CtaLink, ShareBar } from "./ShareBar";
import { STAGES, type Review } from "@/lib/review-types";

const VERDICT = {
  lost: { label: "Клиент ушёл", cls: "pill-red" },
  won: { label: "Продажа", cls: "pill-green" },
  open: { label: "Клиент ждёт ответа", cls: "pill-amber" },
} as const;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ReviewView({ review: r, id, isExample }: { review: Review; id: string; isExample: boolean }) {
  const notes = new Map(r.notes.map((n) => [n.i, n]));
  const v = VERDICT[r.verdict];
  const errors = r.notes.filter((n) => n.type === "error").length;
  const ctaUrl = process.env.NEXT_PUBLIC_CTA_URL;
  const ctaText =
    process.env.NEXT_PUBLIC_CTA_TEXT || "Хотите, чтобы так проверялась каждая переписка менеджеров? Настроим за неделю.";
  const rulesText = `Памятка по переписке с клиентами:\n${r.rules.map((x, i) => `${i + 1}. ${x}`).join("\n")}`;

  return (
    <>
      <Nav>
        <Link className="btn btn-ghost btn-s" href="/">
          Новый разбор
        </Link>
      </Nav>

      <main className="report">
        <section className="r-hero">
          <div className="wrap r-hero-in" data-enter>
            <div>
              <div className="r-meta">
                <span className={`pill ${v.cls}`}>{v.label}</span>
                <span>{[r.niche && cap(r.niche), isExample ? "пример разбора" : "разбор переписки"].filter(Boolean).join(" · ")}</span>
              </div>
              <h1 className="display">{r.headline}</h1>
              {r.summary && <p className="r-summary">{r.summary}</p>}
              {r.demo && (
                <p className="hint">
                  Демо-режим: ИИ не подключён, поэтому разбор собран по простым правилам. С ИИ здесь будет подробный разбор
                  именно этой переписки.
                </p>
              )}
            </div>
            <div className={`r-grade ${r.grade >= 4 ? "is-good" : ""}`} role="img" aria-label={`Оценка ${r.grade} из 5`}>
              <div className="r-grade-mark">
                <span className="grade-num">{r.grade}</span>
                <PenCircle className="grade-circle" />
              </div>
              <span className="r-grade-label">
                оценка из 5
                <br />
                {errors ? `ошибок: ${errors}` : "без грубых ошибок"}
              </span>
            </div>
          </div>
        </section>

        <div className="wrap r-body">
          <section className="r-chat" aria-labelledby="chat-h">
            <h2 id="chat-h" className="r-h">
              Переписка с пометками
            </h2>

            <div className="paper">
              {r.messages.map((m, i) => {
                const note = notes.get(i);
                if (m.from === "client") {
                  return (
                    <div className="t-row client" key={i}>
                      <div className="bubble client">
                        <span className="u">{m.text}</span>
                        {m.time && <span className="time">{m.time}</span>}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="t-row manager" key={i}>
                    <div className={`bubble manager ${note?.type === "error" ? "err" : ""} ${note?.type === "good" ? "ok" : ""}`}>
                      <span className="u">{m.text}</span>
                      {m.time && <span className="time">{m.time}</span>}
                    </div>
                    {note && (
                      <div className={`note ${note.type === "good" ? "good" : ""}`}>
                        <p className="note-text">{note.note}</p>
                        {note.type === "error" && note.better && (
                          <div className="better">
                            <div className="better-top">
                              <b>Как можно было ответить</b>
                              <CopyButton text={note.better} label="Скопировать" event="answer_copied" refId={id} className="copy-mini" />
                            </div>
                            <p>{note.better}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {!isExample && (
              <p className="privacy-note">
                Ссылку на разбор знаете только вы. Телефоны и почты скрыты, переписки не используются для обучения моделей.
              </p>
            )}
          </section>

          <aside className="r-side">
            <section className="card money-card" aria-labelledby="money-h">
              <h2 id="money-h" className="card-label">
                Сколько это стоит
              </h2>
              <MoneyCalc price={r.price} chance={r.chance} good={r.good} />
            </section>

            {r.comeback && (
              <section className="card comeback-card" aria-labelledby="comeback-h">
                <h2 id="comeback-h" className="card-label">
                  Как вернуть клиента
                </h2>
                <p className="comeback-sub">Отправьте клиенту сегодня, пока он не купил у конкурента:</p>
                <div className="bubble manager comeback-text">{r.comeback}</div>
                <CopyButton text={r.comeback} label="Скопировать сообщение" event="comeback_copied" refId={id} className="btn btn-primary btn-block" />
              </section>
            )}

            {r.stages && (
              <section className="card stages-card" aria-labelledby="stages-h">
                <h2 id="stages-h" className="card-label">
                  Этапы продажи
                </h2>
                <ul className="stages">
                  {STAGES.map(([key, title]) => {
                    const val = r.stages?.[key];
                    return (
                      <li key={key} className="stage-row">
                        <span>{title}</span>
                        {val ? (
                          <span className="stage-val" role="img" aria-label={`${val} из 5`}>
                            <Segs value={val} />
                            <b>{val}</b>
                          </span>
                        ) : (
                          <span className="stage-none">{key === "speed" ? "нет времени" : "не было"}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {r.rules.length > 0 && (
              <section className="card rules-card" aria-labelledby="rules-h">
                <h2 id="rules-h" className="card-label">
                  Памятка менеджеру
                </h2>
                <ol className="rules">
                  {r.rules.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ol>
                <CopyButton text={rulesText} label="Скопировать памятку" event="rules_copied" refId={id} className="btn btn-ghost btn-block" />
              </section>
            )}

            <section className="card share-card" aria-labelledby="share-h">
              <h2 id="share-h" className="card-label">
                Знаете, кому ещё пригодится?
              </h2>
              <p>Отправьте сервис знакомому предпринимателю. Ваш разбор он не увидит, только главную страницу.</p>
              <ShareBar refId={id} />
            </section>

            {ctaUrl && (
              <section className="card cta-card">
                <p>{ctaText}</p>
                <CtaLink href={ctaUrl} refId={id}>
                  Обсудить внедрение
                </CtaLink>
              </section>
            )}
          </aside>
        </div>

        {isExample && (
          <section className="wrap try-own">
            <div>
              <h2 className="display">Это пример. Проверьте свою переписку</h2>
              <p>Вставьте переписку своего менеджера, и через 15 секунд увидите такой же разбор.</p>
            </div>
            <Link className="btn btn-primary btn-l" href="/">
              Проверить переписку
              <Arrow />
            </Link>
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="wrap footer-in">
          <span className="brand-foot">Красная ручка</span>
          <span>Разбор переписок с клиентами · 2026</span>
        </div>
      </footer>
    </>
  );
}

export function Segs({ value }: { value: number }) {
  const tone = value <= 2 ? "bad" : value === 3 ? "mid" : "good";
  return (
    <span className={`segs ${tone}`} aria-hidden>
      {[1, 2, 3, 4, 5].map((k) => (
        <i key={k} className={k <= value ? "on" : ""} />
      ))}
    </span>
  );
}
