import Link from "next/link";
import { Analyzer } from "@/components/Analyzer";
import { Arrow, Nav, PenCircle } from "@/components/Brand";
import { Reveal } from "@/components/Motion";
import { Segs } from "@/components/ReviewView";
import { Track } from "@/components/Track";
import { EXAMPLE_REVIEWS } from "@/lib/examples";

const rub = new Intl.NumberFormat("ru-RU");

const NICHES = [
  "Салоны красоты",
  "Ремонт квартир",
  "Онлайн-школы",
  "Автосервисы",
  "Стоматологии",
  "Доставка цветов",
  "Фитнес-клубы",
  "Мебель на заказ",
  "Недвижимость",
  "Туризм",
];

const COMPARE = [
  ["Читать переписки менеджеров по вечерам", "Разбор одной переписки за 15 секунд"],
  ["«Клиент просто подумает»", "Точный момент, где клиент остыл"],
  ["Общие советы с тренинга", "Готовый ответ вместо каждой ошибки"],
  ["Непонятно, сколько стоят ошибки", "Потери в рублях за месяц"],
  ["Клиент ушёл, и всё", "Сообщение, которое вернёт его сегодня"],
];

const FAQ = [
  [
    "Какие переписки можно проверить?",
    "Любые переписки с клиентами: WhatsApp, Telegram, Авито, Instagram, чат на сайте. Скопируйте текст или добавьте до трёх скриншотов.",
  ],
  [
    "Что происходит с перепиской?",
    "Телефоны, почты и номера карт мы заменяем на «[скрыто]» ещё до проверки. Переписки не используются для обучения моделей, ссылку на разбор знаете только вы.",
  ],
  [
    "Насколько точен расчёт потерь?",
    "Это оценка: модель смотрит, сколько клиентов из 100 купили бы после такой переписки и после хорошей. Число заявок и средний чек вы меняете сами прямо в разборе.",
  ],
  ["Сколько это стоит?", "Нисколько. Регистрация не нужна: вставили переписку и через 15 секунд получили разбор."],
  [
    "Можно проверять все переписки автоматически?",
    "Да. Красная ручка подключается к мессенджерам и CRM, проверяет каждую переписку и присылает владельцу сводку за день.",
  ],
];

export default function Home() {
  return (
    <>
      <Track name="landing_view" />
      <Nav>
        <a href="#razbor" className="nav-link">
          Как работает
        </a>
        <a href="#keysy" className="nav-link">
          Кейсы
        </a>
        <a href="#voprosy" className="nav-link">
          Вопросы
        </a>
        <a href="#check" className="btn btn-primary btn-s nav-cta">
          Проверить переписку
        </a>
      </Nav>

      <main>
        <section className="hero" id="check">
          <div className="hero-grid" aria-hidden />
          <div className="wrap hero-in">
            <p className="strip" data-enter>
              <span>
                <i className="sq" />
                ИИ-разбор переписки
              </span>
              <span>15 секунд</span>
              <span>Бесплатно</span>
              <span>Без регистрации</span>
            </p>
            <h1 className="display" data-enter>
              Где менеджер{" "}
              <span className="circled">
                потерял
                <PenCircle />
              </span>
              <br />
              клиента?
            </h1>
            <p className="lead" data-enter>
              Вставьте переписку менеджера с клиентом, купил он или нет. Красная ручка покажет ошибки, готовые ответы вместо них
              и сколько денег уходит каждый месяц.
            </p>

            <div className="prompt-zone" data-enter>
              <Floaters />
              <Analyzer />
            </div>
          </div>
        </section>

        <div className="marquee" aria-label="Для каких бизнесов">
          <div className="marquee-track">
            {[0, 1].map((k) => (
              <ul key={k} aria-hidden={k === 1}>
                {NICHES.map((n) => (
                  <li key={n}>
                    {n}
                    <PenMark />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        <section className="section" id="pochemu">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="label">
                  <i className="sq" />
                  Зачем это нужно
                </p>
                <h2 className="display">Клиенты уходят молча</h2>
              </div>
              <p>
                Менеджер ответил, клиент написал «подумаю» и пропал. Владелец узнаёт об этом в конце месяца, по выручке.
              </p>
            </div>
            <div className="compare">
              <div className="compare-head">
                <span>Как проверяют сейчас</span>
                <span>С Красной ручкой</span>
              </div>
              {COMPARE.map(([was, now]) => (
                <div className="compare-row" key={was}>
                  <s>{was}</s>
                  <p>
                    <span className="tick" aria-hidden>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 12.8l4.6 4.4L19.5 6.8" />
                      </svg>
                    </span>
                    {now}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-white" id="razbor">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="label">
                  <i className="sq" />
                  Пример разбора
                </p>
                <h2 className="display">Так выглядит разбор</h2>
              </div>
              <p>
                Салон красоты: клиентка спросила цену окрашивания и ушла. Ошибки подчёркнуты красным, под каждой ответ,
                который можно было отправить.
              </p>
            </div>
            <Showcase />
          </div>
        </section>

        <section className="section" id="vnutri">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="label">
                  <i className="sq" />
                  Что внутри
                </p>
                <h2 className="display">Шесть ответов за 15 секунд</h2>
              </div>
              <p>Разбор читается за минуту. Ответы, памятка и сообщение клиенту копируются в один клик.</p>
            </div>
            <Features />
          </div>
        </section>

        <section className="section section-white" id="keysy">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="label">
                  <i className="sq" />
                  Кейсы
                </p>
                <h2 className="display">Что меняется через месяц</h2>
              </div>
              <p>
                Так выглядит результат, когда Красная ручка проверяет каждую переписку отдела продаж. Демонстрационные
                кейсы, цифры для примера.
              </p>
            </div>
            <Cases />
          </div>
        </section>

        <section className="section" id="voprosy">
          <div className="wrap faq-in">
            <div>
              <p className="label">
                <i className="sq" />
                Вопросы
              </p>
              <h2 className="display">Частые вопросы</h2>
            </div>
            <div className="faq">
              {FAQ.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>
                    {q}
                    <span className="plus" aria-hidden />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section close-section">
          <div className="wrap">
            <div className="close-card">
              <div className="close-in">
                <h2 className="display">
                  Проверьте одну переписку – <span>это 15 секунд</span>
                </h2>
                <a href="#check" className="btn btn-primary btn-l">
                  Вставить переписку
                  <Arrow />
                </a>
                <ul className="close-facts">
                  <li>Переписки не используются для обучения моделей</li>
                  <li>Телефоны и почты скрываем до проверки</li>
                  <li>Ссылку на разбор знаете только вы</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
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

function PenMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 12.8l4.6 4.4L19.5 6.8" />
    </svg>
  );
}

// Кусочки разбора вокруг поля: сразу видно, что получится на выходе
function Floaters() {
  return (
    <div className="floaters" aria-hidden>
      <div className="fl fl-1">
        <div className="bubble manager err">
          <span className="u">Здравствуйте, от 6500</span>
        </div>
        <p className="fl-note">37 минут и голая цена</p>
      </div>
      <div className="fl fl-2">
        <div className="fl-grade">
          <span>2</span>
          <PenCircle className="grade-circle" />
        </div>
        <div>
          <b>Оценка</b>
          <span className="pill pill-red">Клиент ушёл</span>
        </div>
      </div>
      <div className="fl fl-3">
        <span className="fl-label">Уходит в месяц</span>
        <b>~59 000 ₽</b>
      </div>
      <div className="fl fl-4">
        <span className="fl-label ok">Как ответить</span>
        <p>Какой у вас сейчас цвет и к какой дате нужно?</p>
      </div>
    </div>
  );
}

const CASES = [
  {
    niche: "Салон красоты",
    metric: "Заявок дошло до записи",
    was: 14,
    now: 29,
    story: "Администраторы называли цену без вопросов. Каждый вечер владелица получала разбор и памятку на утро.",
    stats: [
      ["4 мин", "первый ответ вместо 37"],
      ["+186 000 ₽", "выручки в месяц"],
    ],
    href: "/r/primer-salon",
  },
  {
    niche: "Ремонт квартир",
    metric: "Заявок дошло до замера",
    was: 22,
    now: 38,
    story: "Клиенты уходили на просьбе «скажите цену без замера». Добавили ответ с ценой по фото и вилкой до 10%.",
    stats: [
      ["6 недель", "до результата"],
      ["+1,2 млн ₽", "выручки за квартал"],
    ],
    href: "/r/primer-remont",
  },
  {
    niche: "Онлайн-школа",
    metric: "Записались на пробный урок",
    was: 41,
    now: 63,
    story: "Заявки терялись вечером и в выходные. Ручка находила тех, кто ждёт ответа, и давала текст, чтобы вернуть их.",
    stats: [
      ["2%", "заявок без ответа вместо 17%"],
      ["+94 ученика", "за первый месяц"],
    ],
    href: "/r/primer-school",
  },
];

function Cases() {
  return (
    <div className="cases">
      {CASES.map((c) => (
        <Link href={c.href} className="case" key={c.niche}>
          <div className="case-top">
            <span className="label-mono">{c.niche}</span>
            <span className="case-tag">демо-кейс</span>
          </div>
          <span className="case-metric">{c.metric}</span>
          <div className="case-odds">
            <b className="was">{c.was}%</b>
            <span className="case-to" aria-label="стало">
              <Arrow />
            </span>
            <b className="now">{c.now}%</b>
          </div>
          <div className="case-bar" aria-hidden>
            <i style={{ width: `${c.was}%` }} />
            <i style={{ width: `${c.now - c.was}%` }} />
          </div>
          <p className="case-story">{c.story}</p>
          <div className="case-stats">
            {c.stats.map(([v, t]) => (
              <div key={t}>
                <b>{v}</b>
                <span>{t}</span>
              </div>
            ))}
          </div>
          <div className="case-foot">
            <span>Пример разбора</span>
            <span className="case-open" aria-hidden>
              <Arrow />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

// Живой пример разбора: красная ручка проходит по переписке, когда блок появляется на экране
function Showcase() {
  const r = EXAMPLE_REVIEWS["primer-salon"];
  const notes = new Map(r.notes.map((n) => [n.i, n]));
  const raw = (20 * (r.price ?? 0) * (r.good - r.chance)) / 100;
  const loss = Math.round(raw / 1000) * 1000;
  const msgs = r.messages.slice(0, 4);

  return (
    <Reveal className="showcase">
      <div className="window window-wide">
        <div className="window-bar" aria-hidden>
          <i />
          <i />
          <i />
          <span>Разбор переписки · Салон красоты</span>
        </div>
        <div className="sc-body">
          <aside className="sc-side">
            <div className="sc-grade">
              <span className="grade-num">{r.grade}</span>
              <PenCircle className="grade-circle" />
            </div>
            <span className="pill pill-red">Клиент ушёл</span>
            <p className="sc-headline">{r.headline}</p>
            <div className="sc-money">
              <span className="label-mono">Уходит в месяц</span>
              <b>~{rub.format(loss)} ₽</b>
              <span className="sub">при 20 заявках и чеке {rub.format(r.price ?? 0)} ₽</span>
            </div>
          </aside>
          <div className="paper sc-paper">
            {msgs.map((m, i) => {
              const note = notes.get(i);
              return (
                <div className={`t-row ${m.from}`} key={i} style={{ "--i": i } as React.CSSProperties}>
                  <div className={`bubble ${m.from} ${note?.type === "error" ? "err" : ""}`}>
                    <span className="u">{m.text}</span>
                    {m.time && <span className="time">{m.time}</span>}
                  </div>
                  {note?.type === "error" && (
                    <div className="note">
                      <p className="note-text">{note.note}</p>
                      {note.better && (
                        <div className="better">
                          <b>Как можно было ответить</b>
                          <p>{note.better}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="paper-fade" />
          </div>
        </div>
      </div>
      <Link href="/r/primer-salon" className="text-link">
        Открыть разбор целиком
        <Arrow />
      </Link>
    </Reveal>
  );
}

function Features() {
  return (
    <div className="bento">
      <article className="card">
        <div className="frag frag-grade" aria-hidden>
          <div className="mini-grade">
            <span>2</span>
            <PenCircle className="grade-circle" />
          </div>
          <p>Клиента потеряли на первом ответе: 37 минут и голая цена</p>
        </div>
        <h3>Оценка и главный вывод</h3>
        <p>От 1 до 5 и одна строка о том, где клиент остыл.</p>
      </article>

      <article className="card">
        <div className="frag frag-better" aria-hidden>
          <div className="bubble manager err">
            <span className="u">Здравствуйте, от 6500</span>
          </div>
          <div className="better">
            <div className="better-top">
              <b>Как ответить</b>
              <span className="copy-mini">Скопировать</span>
            </div>
            <p>Марина, какой у вас сейчас цвет и к какой дате?</p>
          </div>
        </div>
        <h3>Готовые ответы</h3>
        <p>Под каждой ошибкой ответ, который менеджер мог отправить.</p>
      </article>

      <article className="card">
        <div className="frag frag-money" aria-hidden>
          <b>~59 000 ₽</b>
          <span>в месяц уходит к конкурентам</span>
          <div className="frag-inputs">
            <span>
              <i>Заявок</i>20
            </span>
            <span>
              <i>Средний чек</i>6 500 ₽
            </span>
          </div>
        </div>
        <h3>Потери в рублях</h3>
        <p>Сумма за месяц, если так отвечают на все заявки. Цифры меняются под ваш бизнес.</p>
      </article>

      <article className="card">
        <div className="frag frag-stages" aria-hidden>
          {[
            ["Скорость ответа", 1],
            ["Вопросы о задаче", 1],
            ["Ценность до цены", 2],
            ["Работа с сомнениями", 1],
            ["Следующий шаг", 1],
          ].map(([t, v]) => (
            <div className="stage-row" key={t}>
              <span>{t}</span>
              <Segs value={Number(v)} />
            </div>
          ))}
        </div>
        <h3>Разбор по этапам</h3>
        <p>Пять этапов продажи: где менеджер силён, а где проседает.</p>
      </article>

      <article className="card">
        <div className="frag frag-comeback" aria-hidden>
          <span className="fl-label ok">Отправьте клиенту сейчас</span>
          <div className="bubble manager">Марина, добрый день! Могу придержать для вас субботу в 12:00. Удобно?</div>
        </div>
        <h3>Сообщение, чтобы вернуть клиента</h3>
        <p>Готовый текст, который можно отправить ушедшему клиенту сегодня.</p>
      </article>

      <article className="card">
        <div className="frag frag-rules" aria-hidden>
          <ol>
            <li>Отвечайте в течение 5 минут</li>
            <li>Перед ценой задайте 1-2 вопроса</li>
            <li>Заканчивайте предложением записи</li>
          </ol>
        </div>
        <h3>Памятка менеджеру</h3>
        <p>Три правила по этой переписке. Менеджер прочитает их за минуту.</p>
      </article>
    </div>
  );
}
