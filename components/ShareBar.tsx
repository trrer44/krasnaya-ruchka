"use client";
import { useState } from "react";
import { sendEvent } from "@/lib/track-client";

const SHARE_TEXT =
  "Вставляешь переписку с клиентом, и через 15 секунд видно, где менеджер потерял продажу и сколько это стоит. Бесплатно, попробуй";

export function ShareBar({ refId }: { refId?: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.origin + "/";

  return (
    <div className="share-row">
      <a
        className="btn btn-tg"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          sendEvent("share_click", refId);
          const link = `https://t.me/share/url?url=${encodeURIComponent(url())}&text=${encodeURIComponent(SHARE_TEXT)}`;
          window.open(link, "_blank", "noopener");
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="12" fill="#229ED9" />
          <path
            d="M5.5 11.8l11.6-4.5c.54-.2 1 .13.83.95l-1.98 9.3c-.14.66-.54.82-1.1.51l-3.03-2.23-1.46 1.4c-.16.16-.3.3-.61.3l.22-3.08 5.6-5.06c.24-.22-.05-.34-.38-.12l-6.92 4.36-2.98-.93c-.65-.2-.66-.65.14-.96z"
            fill="#fff"
          />
        </svg>
        Отправить в Telegram
      </a>
      <button
        type="button"
        className="btn btn-ghost"
        aria-label="Скопировать ссылку на сервис"
        onClick={async () => {
          sendEvent("share_click", refId);
          const link = url();
          if (navigator.share) {
            try {
              await navigator.share({ title: "Красная ручка", text: SHARE_TEXT, url: link });
              return;
            } catch {}
          }
          try {
            await navigator.clipboard.writeText(`${SHARE_TEXT}\n${link}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {}
        }}
      >
        {copied ? "Скопировано" : "Ссылка"}
      </button>
    </div>
  );
}

export function CtaLink({ href, children, refId }: { href: string; children: React.ReactNode; refId?: string }) {
  return (
    <a className="btn btn-primary btn-block" href={href} target="_blank" rel="noopener" onClick={() => sendEvent("cta_click", refId)}>
      {children}
    </a>
  );
}
