"use client";
import { useLayoutEffect, useRef, useState } from "react";

const rub = new Intl.NumberFormat("ru-RU");
const digits = (s: string) => Number(s.replace(/\D/g, "")) || 0;
const pretty = (s: string) => {
  const n = digits(s);
  return n ? rub.format(n) : "";
};

// Сумма один раз «набегает» от нуля при открытии разбора. Число пишем прямо в DOM:
// React его не трогает (dangerouslySetInnerHTML), поэтому анимация и правки цифр не спорят друг с другом.
function useCountUp(value: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const final = rub.format(value);
    if (played.current || !value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      played.current = true;
      el.textContent = final;
      return;
    }
    played.current = true;
    const start = performance.now();
    const dur = 1300;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 4);
      el.textContent = t < 1 ? rub.format(Math.round((value * e) / 100) * 100) : final;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return ref;
}

// Сколько денег уходит, если так отвечают на все заявки. Цифры можно поменять под свой бизнес.
export function MoneyCalc({ price, chance, good }: { price: number | null; chance: number; good: number }) {
  const [leads, setLeads] = useState("20");
  const [check, setCheck] = useState(price ? rub.format(price) : "");
  const l = digits(leads);
  const c = digits(check);
  const gap = Math.max(0, good - chance);
  const raw = (l * c * gap) / 100;
  const loss = raw >= 10000 ? Math.round(raw / 1000) * 1000 : Math.round(raw / 100) * 100;
  const sumRef = useCountUp(gap >= 5 && l && c ? loss : 0);

  if (gap < 5) {
    return (
      <div className="money">
        <p className="money-sum is-ok">Потерь почти нет</p>
        <p className="loss-note">
          После такой переписки покупают примерно {chance} клиентов из 100. Это уровень хорошего менеджера в нише.
        </p>
      </div>
    );
  }

  return (
    <div className="money">
      <p className="money-sum">
        {l && c ? (
          <>
            ~<span ref={sumRef} dangerouslySetInnerHTML={{ __html: rub.format(loss) }} /> ₽
          </>
        ) : (
          "? ₽"
        )}
      </p>
      <p className="money-per">в месяц уходит к конкурентам, если так отвечают на все заявки</p>
      <div className="money-inputs">
        <label className="field">
          <span>Заявок в месяц</span>
          <input inputMode="numeric" value={leads} onChange={(e) => setLeads(pretty(e.target.value))} />
        </label>
        <label className="field">
          <span>Средний чек, ₽</span>
          <input inputMode="numeric" value={check} placeholder="укажите" onChange={(e) => setCheck(pretty(e.target.value))} />
        </label>
      </div>
      <div className="odds" aria-hidden>
        <div className="odds-row">
          <span>Эта переписка</span>
          <i style={{ "--w": `${chance}%` } as React.CSSProperties} className="bar bar-red" />
          <b>{chance}%</b>
        </div>
        <div className="odds-row">
          <span>Хорошая</span>
          <i style={{ "--w": `${good}%` } as React.CSSProperties} className="bar bar-green" />
          <b>{good}%</b>
        </div>
      </div>
      <p className="loss-note">
        После такой переписки покупают примерно {chance} клиентов из 100, после хорошей около {good}. Разница и есть
        потери. Расчёт примерный, цифры можно поменять.
      </p>
    </div>
  );
}
