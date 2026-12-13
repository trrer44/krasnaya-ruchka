"use client";
import { useState } from "react";
import { sendEvent } from "@/lib/track-client";

export function CopyButton({
  text,
  label,
  event,
  refId,
  className = "btn btn-ghost btn-s",
}: {
  text: string;
  label: string;
  event: string;
  refId?: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          sendEvent(event, refId);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {}
      }}
    >
      {done ? "Скопировано" : label}
    </button>
  );
}
