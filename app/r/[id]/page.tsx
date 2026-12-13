import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewView } from "@/components/ReviewView";
import { Track } from "@/components/Track";
import { getReview } from "@/lib/db";
import { EXAMPLE_REVIEWS } from "@/lib/examples";

export const metadata: Metadata = {
  title: "Разбор переписки · Красная ручка",
  robots: { index: false },
};

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: "100svh" }} />}>
      <ReviewLoader params={params} />
    </Suspense>
  );
}

async function ReviewLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const example = EXAMPLE_REVIEWS[id];
  const review = example ?? (/^[A-Za-z0-9]{12}$/.test(id) ? getReview(id) : undefined);
  if (!review) notFound();
  return (
    <>
      <Track name="review_view" refId={id} />
      <ReviewView review={review} id={id} isExample={Boolean(example)} />
    </>
  );
}
