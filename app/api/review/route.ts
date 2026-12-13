import { NextResponse } from "next/server";
import { countToday, findCached, hashIp, saveReview, sha, track } from "@/lib/db";
import { exampleByText } from "@/lib/example-chats";
import { clientIp, fail } from "@/lib/http";
import { isMock } from "@/lib/llm";
import { normalizeChat } from "@/lib/parse-chat";
import { NotChatError, analyze, maskPersonal } from "@/lib/review";

const PER_IP = Number(process.env.REVIEWS_PER_IP_PER_DAY || 10);
const PER_DAY = Number(process.env.REVIEWS_PER_DAY_TOTAL || 300);
const MAX_TEXT = 60_000;
const MAX_IMAGES = 6;
const MAX_IMAGE_CHARS = 2_000_000; // около 1,5 МБ картинки в base64

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: unknown; images?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const images = Array.isArray(body?.images) ? body.images.filter((x): x is string => typeof x === "string") : [];

  if (!text && !images.length) return fail(400, "Вставьте переписку или добавьте скриншоты.");
  if (text.length > MAX_TEXT) {
    return fail(400, "Переписка длиннее 60 000 символов. Оставьте последние несколько дней разговора.");
  }
  if (!images.length && text.length < 30) return fail(400, "Слишком коротко. Вставьте переписку целиком, хотя бы пару сообщений.");
  if (images.length > MAX_IMAGES) return fail(400, "Слишком много скриншотов. Хватит трёх.");
  if (images.some((s) => !/^data:image\/(jpeg|png|webp);base64,/.test(s) || s.length > MAX_IMAGE_CHARS)) {
    return fail(400, "Скриншот не подошёл. Нужна картинка JPG, PNG или WebP.");
  }

  // Примеры разобраны заранее: открываются сразу и не тратят токены.
  if (!images.length) {
    const ex = exampleByText(text);
    if (ex) return NextResponse.json({ id: ex.id });
  }

  if (images.length && isMock()) {
    return fail(400, "Скриншоты читает ИИ, а он пока не подключён. Вставьте переписку текстом.");
  }

  const masked = maskPersonal(normalizeChat(text));
  const inputHash = sha(images.length ? images.join("|") : masked);
  const cached = findCached(inputHash);
  if (cached) return NextResponse.json({ id: cached });

  const ipHash = hashIp(clientIp(req));
  if (countToday(ipHash) >= PER_IP) return fail(429, "На сегодня лимит разборов исчерпан. Возвращайтесь завтра.");
  if (countToday() >= PER_DAY) return fail(429, "Сегодня сервисом пользуется слишком много людей. Попробуйте завтра.");

  try {
    const review = await analyze(images.length ? { images } : { text: masked });
    const id = saveReview(review, inputHash, images.length ? "image" : "text", ipHash);
    track("review_created", id);
    return NextResponse.json({ id });
  } catch (e) {
    if (e instanceof NotChatError) {
      return fail(422, "Не похоже на переписку с клиентом. Вставьте диалог менеджера и клиента целиком.");
    }
    console.error("review failed", e);
    return fail(502, "ИИ сейчас не ответил. Попробуйте ещё раз через минуту.");
  }
}
