import "server-only";

// Модель подключается через OpenRouter: один ключ, любая модель, лимит расходов на ключе.
// Без ключа приложение работает в демо-режиме: переписку разбирают простые правила.

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type LlmMsg = { role: "system" | "user" | "assistant"; content: string | Part[] };

export const MODEL = process.env.MODEL || "anthropic/claude-haiku-5.5";

export function isMock(): boolean {
  return !process.env.OPENROUTER_API_KEY || process.env.MOCK_LLM === "1";
}

export function userContent(text: string, images: string[] = []): Part[] {
  return [...images.map((url) => ({ type: "image_url" as const, image_url: { url } })), { type: "text", text }];
}

export async function complete(messages: LlmMsg[], maxTokens: number): Promise<string> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "Krasnaya ruchka",
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: maxTokens,
      // Задача короткая: размышления на минимуме, так быстрее и дешевле.
      reasoning: { effort: "low" },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`OpenRouter ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("OpenRouter вернул пустой ответ");
  return text;
}

// Достаёт JSON-объект из ответа модели, даже если вокруг есть лишний текст.
export function parseJson<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("В ответе модели нет JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}
