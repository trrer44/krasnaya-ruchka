"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EXAMPLE_CHATS } from "@/lib/example-chats";
import { sendEvent } from "@/lib/track-client";
import { Arrow } from "./Brand";

type Shot = { id: number; preview: string; parts: string[] };

const STATUS = [
  "Читаю переписку",
  "Ищу момент, где клиент остыл",
  "Пишу, как надо было ответить",
  "Считаю, сколько это стоит",
  "Ставлю оценку",
];
const MIN_CHECK_MS = 2600; // чтобы проверка не мелькала, даже когда разбор готов сразу
const MAX_FILES = 3;
const MAX_PARTS = 6;
const clock = () => Date.now();

// Сжимает скриншот до ширины 900 px. Длинный скриншот режет на части,
// иначе модель уменьшит его целиком и текст станет нечитаемым.
async function prepareShot(file: File): Promise<string[]> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 900 / bmp.width);
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const sliceH = 1600;
  const overlap = 80;
  const out: string[] = [];
  for (let y = 0; y < h; y += sliceH - overlap) {
    const ch = Math.min(sliceH, h - y);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = ch;
    c.getContext("2d")!.drawImage(bmp, 0, y / scale, bmp.width, ch / scale, 0, 0, w, ch);
    out.push(c.toDataURL("image/jpeg", 0.86));
    if (y + ch >= h) break;
  }
  bmp.close();
  return out;
}

export function Analyzer() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [phase, setPhase] = useState<"idle" | "checking">("idle");
  const [shown, setShown] = useState<{ text: string; shots: Shot[] }>({ text: "", shots: [] });
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const started = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (phase !== "checking") return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STATUS.length - 1)), 2200);
    return () => clearInterval(t);
  }, [phase]);

  function markStarted() {
    if (started.current) return;
    started.current = true;
    sendEvent("input_started");
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    markStarted();
    setError("");
    const room = MAX_FILES - shots.length;
    if (room <= 0) {
      setError("Можно добавить до трёх скриншотов.");
      return;
    }
    try {
      const added: Shot[] = [];
      for (const f of files.slice(0, room)) {
        const parts = await prepareShot(f);
        added.push({ id: Date.now() + Math.random(), preview: parts[0], parts });
      }
      setShots((s) => [...s, ...added]);
    } catch {
      setError("Не получилось открыть картинку. Попробуйте другой скриншот.");
    }
  }

  async function run(payload: { text?: string; images?: string[] }, view: { text: string; shots: Shot[] }) {
    setError("");
    setShown(view);
    setStep(0);
    setPhase("checking");
    const t0 = clock();
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error || "Не получилось разобрать переписку. Попробуйте ещё раз.");
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_CHECK_MS - (clock() - t0))));
      router.push(`/r/${data.id}`);
    } catch (e) {
      setPhase("idle");
      setError(e instanceof Error ? e.message : "Не получилось разобрать переписку.");
    }
  }

  function submit() {
    const images = shots.flatMap((s) => s.parts).slice(0, MAX_PARTS);
    if (!text.trim() && !images.length) {
      setError("Вставьте переписку или добавьте скриншоты.");
      areaRef.current?.focus();
      return;
    }
    run(images.length ? { images } : { text }, { text, shots });
  }

  function tryExample(id: string) {
    const ex = EXAMPLE_CHATS.find((e) => e.id === id)!;
    sendEvent("example_click", id);
    setText(ex.text);
    setShots([]);
    run({ text: ex.text }, { text: ex.text, shots: [] });
  }

  return (
    <div
      className={`window analyzer ${drag ? "is-drag" : ""} ${phase === "checking" ? "is-checking" : ""}`}
      onDragOver={(e) => {
        if (phase !== "idle" || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false);
      }}
      onDrop={(e) => {
        if (phase !== "idle") return;
        e.preventDefault();
        setDrag(false);
        addFiles(e.dataTransfer.files);
      }}
    >
      <div className="window-bar" aria-hidden>
        <i />
        <i />
        <i />
        <span>{phase === "checking" ? "Проверяю переписку" : "Новая проверка"}</span>
      </div>
      <div className="window-body">
      {phase === "checking" ? (
        <Checking text={shown.text} shots={shown.shots} step={step} />
      ) : (
        <>
          <div className="an-head">
            <label htmlFor="chat">Переписка с клиентом</label>
            <span>WhatsApp, Telegram, Авито, Instagram</span>
          </div>
          <textarea
            ref={areaRef}
            id="chat"
            className="an-text"
            value={text}
            spellCheck={false}
            placeholder={"Скопируйте переписку из мессенджера и вставьте сюда.\n\nМожно вставить и скриншот: Ctrl+V или перетащите файл."}
            onChange={(e) => {
              setText(e.target.value);
              markStarted();
            }}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
              if (files.length) {
                e.preventDefault();
                addFiles(files);
              }
            }}
          />

          {shots.length > 0 && (
            <div className="thumbs">
              {shots.map((s) => (
                <div className="thumb" key={s.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.preview} alt="Скриншот переписки" />
                  <button type="button" aria-label="Убрать скриншот" onClick={() => setShots((all) => all.filter((x) => x.id !== s.id))}>
                    ×
                  </button>
                </div>
              ))}
              <span className="hint">Разберём скриншоты{text.trim() ? ", текст из поля не нужен" : ""}</span>
            </div>
          )}

          <div className="an-actions">
            <button type="button" className="btn btn-primary an-go" onClick={submit}>
              Проверить переписку
              <Arrow />
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9" />
              </svg>
              Скриншоты
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="an-examples">
            <span>Нет переписки под рукой? Откройте пример:</span>
            <div className="chips">
              {EXAMPLE_CHATS.map((e) => (
                <button type="button" className="chip" key={e.id} onClick={() => tryExample(e.id)}>
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          {drag && <div className="drop-hint">Отпустите, чтобы добавить скриншоты</div>}
        </>
      )}
      </div>
    </div>
  );
}

// Пока идёт разбор: красная ручка проходит по строкам переписки.
function Checking({ text, shots, step }: { text: string; shots: Shot[]; step: number }) {
  const lines = text
    .split("\n")
    .map((l) => l.replace(/^\[[^\]]*\]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 8);

  return (
    <div className="checking" aria-live="polite" aria-busy="true">
      {shots.length ? (
        <div className="checking-shots">
          {shots.map((s) => (
            <div className="checking-shot" key={s.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.preview} alt="" />
              <i />
            </div>
          ))}
        </div>
      ) : (
        <div className="checking-paper">
          {lines.map((l, i) => (
            <p key={i} className={i % 2 ? "mark" : "ok"} style={{ "--d": `${0.3 + i * 0.42}s` } as React.CSSProperties}>
              <span>{l}</span>
            </p>
          ))}
        </div>
      )}
      <div className="checking-foot">
        <span className="spinner" aria-hidden />
        <span key={step} className="checking-status">
          {STATUS[step]}…
        </span>
        <span className="checking-step">
          {step + 1}/{STATUS.length}
        </span>
      </div>
      <div className="checking-bar" aria-hidden>
        <i />
      </div>
    </div>
  );
}
