"use client";
import { useEffect } from "react";
import { sendEvent } from "@/lib/track-client";

export function Track({ name, refId }: { name: string; refId?: string }) {
  useEffect(() => {
    sendEvent(name, refId);
  }, [name, refId]);
  return null;
}
