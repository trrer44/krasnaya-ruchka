import "server-only";
import { complete, isMock, parseJson, userContent } from "./llm";
import { guessClient, parseChat, splitChat, type RawMsg } from "./parse-chat";
import { STAGES, type ChatMsg, type Note, type Review, type Stages, type Verdict } from "./review-types";
import { replyTimes } from "./timing";

// Телефоны, почты и номера карт убираем до того, как переписка уйдёт в модель и в базу.
export function maskPersonal(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[скрыто]")
    .replace(/\+?\d(?:[\s\-()]*\d){9,}/g, "[скрыто]");
}

const RULES = `Правила:
- Пометки ставь только к сообщениям менеджера, не больше одной на сообщение. В короткой переписке от 1 до 5 пометок, в длинной до 8. Отмечай и ошибки, и удачные ходы. Самую дорогую ошибку отметь обязательно.
- better пиши живым языком мессенджера от лица менеджера, с конкретикой из этой переписки. Заканчивай вопросом или предложением следующего шага.
- Если видно время, учитывай скорость ответа: в мессенджере клиент ждёт ответа 5-10 минут.
- [скрыто] значит, что мы сами скрыли телефон или почту перед проверкой. Это не ошибка менеджера, не упоминай это.
- Пиши по-русски, без канцелярита и общих слов. Не используй длинное тире «—». Если нужно тире, ставь короткое «–».
- Если isChat false, остальные поля не заполняй.`;

const FIELDS = `  "verdict": "lost", если клиент ушёл или пропал, "won", если договорились о покупке или записи, "open", если разговор не закончен и клиент ждёт,
  "grade": оценка менеджеру от 1 до 5, как в школе,
  "headline": "главный вывод до 70 символов, например: Клиента потеряли на первом ответе: цена без вопросов",
  "summary": "1-2 предложения: что произошло и в какой момент клиент остыл",
  "niche": "ниша бизнеса, 1-3 слова со строчной буквы",
  "price": сумма сделки в рублях числом, если она есть в переписке или её можно понять, иначе null,
  "chance": шанс покупки после такой переписки, 0-100,
  "good": шанс покупки, если бы менеджер отвечал хорошо, 0-100,`;

const TAIL_FIELDS = `  "rules": ["ровно 3 правила для этого менеджера, каждое до 100 символов, в повелительном наклонении на «вы»: «Отвечайте…», «Спросите…»"],
  "stages": {"speed": скорость ответов 1-5 или null, если время не видно, "needs": выяснил ли менеджер задачу клиента 1-5, "value": объяснил ли ценность до цены или вместе с ней 1-5, "objections": работа с сомнениями клиента 1-5 или null, если сомнений не было, "close": довёл ли до конкретного следующего шага 1-5},
  "comeback": "для lost и open: одно сообщение, которое менеджер может отправить клиенту прямо сейчас, чтобы вернуть его, до 300 символов, с конкретикой из переписки и вопросом в конце; для won пустая строка"`;

const INTRO = `Ты опытный руководитель отдела продаж. Тебе присылают переписку менеджера с клиентом. Проверь её, как учитель проверяет тетрадь красной ручкой: коротко, по делу, с опорой на конкретные слова из переписки.`;

// Текст, который удалось разбить на сообщения: модель получает их с номерами и возвращает только пометки.
// Переписку целиком она не переписывает, поэтому длинная проверяется так же быстро, как короткая.
const SYSTEM_NUMBERED = `${INTRO}

Переписка уже разбита на сообщения. Каждое начинается с номера #N, дальше время, если оно есть, и имя того, кто пишет.

Верни только JSON без текста вокруг:
{
  "isChat": true, или false, если это не переписка продавца с клиентом,
  "managers": ["имя, под которым пишет менеджер или компания, точно как в переписке; если менеджеров несколько, перечисли всех"],
${FIELDS}
  "notes": [{"i": номер сообщения менеджера, число после #, "type": "error" или "good", "note": "пометка на полях до 45 символов, разговорно", "better": "только для error: готовое сообщение, которое менеджер мог отправить вместо своего, до 260 символов"}],
${TAIL_FIELDS}
}

Клиент тот, кто спрашивает о товаре или услуге, менеджер тот, кто продаёт.
${RULES}`;

// Скриншоты и текст без понятной разметки: модель сама переписывает сообщения
const SYSTEM_FREE = `${INTRO} Переписка может прийти текстом или скриншотами мессенджера.

Верни только JSON без текста вокруг:
{
  "isChat": true, или false, если это не переписка продавца с клиентом,
  "messages": [{"from": "client" или "manager", "text": "текст сообщения", "time": "12:04", только если время видно}],
${FIELDS}
  "notes": [{"i": номер сообщения менеджера в массиве messages, считая с 0, "type": "error" или "good", "note": "пометка на полях до 45 символов, разговорно", "better": "только для error: готовое сообщение, которое менеджер мог отправить вместо своего, до 260 символов"}],
${TAIL_FIELDS}
}

- messages: перепиши всю переписку по порядку, без имён и дат внутри текста. Клиент тот, кто спрашивает о товаре или услуге. Телефоны, почты и номера карт замени на [скрыто].
${RULES}`;

type Raw = Partial<Omit<Review, "messages" | "notes" | "stages">> & {
  stages?: Record<string, unknown>;
  managers?: unknown[];
  isChat?: boolean;
  messages?: Partial<ChatMsg>[];
  notes?: Partial<Note>[];
};

export class NotChatError extends Error {}

export async function analyze(input: { text?: string; images?: string[] }): Promise<Review> {
  if (isMock()) return mockReview(input.text || "");

  if (!input.images?.length && input.text) {
    const parts = splitChat(input.text);
    const names = new Set(parts.map((p) => p.name).filter(Boolean));
    const named = parts.filter((p) => p.name).length;
    if (parts.length >= 2 && names.size >= 2 && named >= parts.length * 0.8) return analyzeNumbered(parts);
  }
  return analyzeFree(input);
}

async function ask(messages: { role: "system" | "user"; content: ReturnType<typeof userContent> | string }[], maxTokens: number): Promise<Raw> {
  let raw: Raw;
  try {
    raw = parseJson<Raw>(await complete(messages, maxTokens));
  } catch {
    raw = parseJson<Raw>(
      await complete([...messages, { role: "user", content: "Верни строго валидный JSON по схеме, без текста вокруг." }], maxTokens),
    );
  }
  if (raw.isChat === false) throw new NotChatError();
  return raw;
}

async function analyzeNumbered(parts: RawMsg[]): Promise<Review> {
  const lines = parts.map((p, i) => `#${i} ${p.time ? `[${p.time}] ` : ""}${p.name ?? "?"}: ${p.text}`).join("\n");
  const raw = await ask(
    [
      { role: "system", content: SYSTEM_NUMBERED },
      { role: "user", content: `Переписка:\n${lines}` },
    ],
    4000,
  );

  // Роли берём из ответа модели. Если она назвала имена, которых нет в переписке, решаем по простому правилу.
  const managers = new Set((raw.managers || []).map((x) => String(x).trim().toLowerCase()));
  const known = parts.some((p) => p.name && managers.has(p.name.toLowerCase()));
  const client = known ? null : guessClient(parts);
  raw.messages = parts.map((p) => ({
    from: known ? (p.name && managers.has(p.name.toLowerCase()) ? "manager" : "client") : p.name === client ? "client" : "manager",
    text: p.text,
    ...(p.time ? { time: p.time } : {}),
  }));
  return normalize(raw);
}

async function analyzeFree(input: { text?: string; images?: string[] }): Promise<Review> {
  const q = input.images?.length ? "Переписка на скриншотах, по порядку. Проверь её." : `Переписка:\n${input.text}`;
  return normalize(
    await ask(
      [
        { role: "system", content: SYSTEM_FREE },
        { role: "user", content: input.images?.length ? userContent(q, input.images) : q },
      ],
      16000,
    ),
  );
}

function normalize(raw: Raw): Review {
  const messages: ChatMsg[] = (raw.messages || [])
    .filter((m) => m && typeof m.text === "string" && m.text.trim())
    .map((m) => ({
      from: m.from === "manager" ? "manager" : "client",
      text: maskPersonal(String(m.text).trim()),
      ...(m.time && /^\d{1,2}:\d{2}$/.test(String(m.time)) ? { time: String(m.time) } : {}),
    }));
  if (messages.length < 2 || !messages.some((m) => m.from === "manager")) throw new NotChatError();

  const seen = new Set<number>();
  const notes: Note[] = (raw.notes || [])
    .filter((n) => Number.isInteger(n.i) && messages[n.i!]?.from === "manager" && !seen.has(n.i!) && seen.add(n.i!))
    .map((n) => ({
      i: n.i!,
      type: n.type === "good" ? "good" : "error",
      note: tidy(String(n.note || "")).slice(0, 80),
      ...(n.type !== "good" && n.better ? { better: tidy(String(n.better)).slice(0, 400) } : {}),
    }));

  const verdict: Verdict = raw.verdict === "won" || raw.verdict === "open" ? raw.verdict : "lost";
  const chance = clamp(Math.round(Number(raw.chance) || 0), 0, 100);
  const price = Number(raw.price);
  return {
    verdict,
    grade: clamp(Math.round(Number(raw.grade) || 3), 1, 5),
    headline: tidy(String(raw.headline || "Разбор переписки")).slice(0, 120),
    summary: tidy(String(raw.summary || "")).slice(0, 400),
    niche: String(raw.niche || "").slice(0, 40),
    price: Number.isFinite(price) && price > 0 ? Math.round(price) : null,
    chance,
    good: Math.max(chance, clamp(Math.round(Number(raw.good) || 0), 0, 100)),
    messages,
    notes,
    rules: (raw.rules || []).map((x) => tidy(String(x)).replace(/\.$/, "")).filter(Boolean).slice(0, 3),
    stages: { ...normStages(raw.stages), ...speedFromTimes(messages) },
    ...(verdict !== "won" && raw.comeback ? { comeback: tidy(maskPersonal(String(raw.comeback))).slice(0, 400) } : {}),
  };
}

// Скорость считаем сами по времени сообщений: так точнее, чем на глаз модели
function speedFromTimes(messages: ChatMsg[]): Stages {
  const { first, longest } = replyTimes(messages);
  if (first == null || longest == null) return {};
  const worst = Math.max(first, longest);
  return { speed: worst <= 5 ? 5 : worst <= 10 ? 4 : worst <= 30 ? 3 : worst <= 60 ? 2 : 1 };
}

function normStages(raw: Record<string, unknown> | undefined): Stages {
  const out: Stages = {};
  for (const [key] of STAGES) {
    const v = Number(raw?.[key]);
    out[key] = raw?.[key] == null || !Number.isFinite(v) || v <= 0 ? null : clamp(Math.round(v), 1, 5);
  }
  return out;
}

// Длинные тире модель иногда всё равно ставит. Меняем их на короткие.
function tidy(s: string): string {
  return s.replace(/—/g, "–").trim();
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}

// Демо-режим без ключа: простые правила. Показывает весь путь, но без настоящего анализа.
function mockReview(text: string): Review {
  const messages = parseChat(maskPersonal(text));
  if (messages.length < 2 || !messages.some((m) => m.from === "manager")) throw new NotChatError();

  const lastClient = [...messages].reverse().find((m) => m.from === "client")?.text.toLowerCase() || "";
  const verdict: Verdict = /запис|давайте|беру|оформ|оплач|договорились/.test(lastClient)
    ? "won"
    : /подума|спасибо|дорог|не надо|ясно|понятно/.test(lastClient)
      ? "lost"
      : "open";

  const manager = messages.map((m, i) => ({ ...m, i })).filter((m) => m.from === "manager");
  const asked = manager.filter((m) => m.text.includes("?")).length;
  const grade = clamp(2 + asked + (verdict === "won" ? 1 : 0), 1, 5);
  const priceMatch = text.replace(/\s(?=\d{3}\b)/g, "").match(/(\d{3,7})\s*(?:₽|р\b|руб)/i) || text.match(/от\s*(\d{3,7})/i);

  const notes: Note[] = manager.slice(0, 4).map((m) =>
    m.text.includes("?")
      ? { i: m.i, type: "good", note: "Вопрос клиенту. Так держать" }
      : {
          i: m.i,
          type: "error",
          note: "Нет вопроса, разговор затухает",
          better: "Подскажите, что для вас важнее всего и к какому сроку нужно? Подберу вариант и сразу назову точную цену. Удобно созвониться сегодня?",
        },
  );

  const chance = verdict === "won" ? 60 : clamp(8 + asked * 8, 5, 40);
  const t = replyTimes(messages);
  const speed = t.first == null ? null : t.first <= 10 ? 5 : t.first <= 30 ? 3 : 1;
  const doubts = messages.some((m) => m.from === "client" && /дорог|подума|не уверен|сомнева/i.test(m.text));
  return {
    verdict,
    grade,
    headline:
      verdict === "won"
        ? "Клиент согласился. Ниже то, что можно сделать ещё лучше"
        : asked
          ? "Вопросы были, но до следующего шага клиента не довели"
          : "Менеджер отвечал, но ни разу не спросил, что нужно клиенту",
    summary:
      verdict === "won"
        ? "Клиент дошёл до покупки. Посмотрите пометки: на каких сообщениях можно было сэкономить клиенту время."
        : "Клиенту ответили, но не узнали, что ему важно, и не предложили конкретный следующий шаг.",
    niche: "",
    price: priceMatch ? Number(priceMatch[1]) : null,
    chance,
    good: Math.max(chance, 50),
    messages,
    notes,
    rules: [
      "Перед ценой задайте 1-2 вопроса о задаче клиента",
      "На «дорого» объясняйте, что входит в цену именно для этого клиента",
      "Заканчивайте каждое сообщение конкретным шагом: время, запись, звонок",
    ],
    stages: {
      speed,
      needs: clamp(1 + asked, 1, 5),
      value: 2,
      objections: doubts ? 2 : null,
      close: verdict === "won" ? 4 : 2,
    },
    ...(verdict !== "won"
      ? {
          comeback:
            "Здравствуйте! Вернусь к вашему вопросу: подскажите, что для вас важнее всего и к какому сроку нужно? Подберу вариант под вас и назову точную цену. Удобно сегодня?",
        }
      : {}),
    demo: true,
  };
}
