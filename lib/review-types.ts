// Типы разбора. Файл без серверного кода, его можно подключать и в браузере.

export type Verdict = "lost" | "won" | "open";

export type ChatMsg = { from: "client" | "manager"; text: string; time?: string };

// Пометка красной ручкой к сообщению менеджера. i: номер сообщения в messages, с нуля.
export type Note = { i: number; type: "error" | "good"; note: string; better?: string };

// Пять этапов продажи в переписке, оценка 1-5. null: этапа не было или его не видно (например, нет времени).
export const STAGES = [
  ["speed", "Скорость ответа"],
  ["needs", "Вопросы о задаче клиента"],
  ["value", "Ценность до цены"],
  ["objections", "Работа с сомнениями"],
  ["close", "Следующий шаг"],
] as const;
export type StageKey = (typeof STAGES)[number][0];
export type Stages = Partial<Record<StageKey, number | null>>;

export type Review = {
  verdict: Verdict;
  grade: number; // 1-5, как в школе
  headline: string; // главный вывод одной строкой
  summary: string;
  niche: string;
  price: number | null; // чек сделки, если понятен из переписки
  chance: number; // шанс покупки после этой переписки, %
  good: number; // шанс покупки после хорошей переписки, %
  messages: ChatMsg[];
  notes: Note[];
  rules: string[]; // памятка для менеджера
  stages?: Stages; // оценка по этапам продажи
  comeback?: string; // сообщение, которое можно отправить клиенту сейчас, чтобы его вернуть
  demo?: boolean; // собран без ИИ, по простым правилам
  createdAt?: number;
};
