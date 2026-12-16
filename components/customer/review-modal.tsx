"use client";

import { startTransition, useState } from "react";
import { Star } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { submitReview, updateReview } from "@/app/actions/reviews";

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";

export function ReviewModal({
  mode,
  appointmentId,
  reviewId,
  initialRating = 0,
  initialText = "",
  onClose
}: {
  mode: "create" | "edit";
  appointmentId?: string;
  reviewId?: string;
  initialRating?: number;
  initialText?: string;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function submit() {
    if (!rating || text.trim().length < 5) return;
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("rating", String(rating));
    fd.set("reviewText", text);
    if (mode === "create") fd.set("appointmentId", appointmentId ?? "");
    else fd.set("reviewId", reviewId ?? "");

    startTransition(async () => {
      const result = await (mode === "create" ? submitReview(undefined, fd) : updateReview(undefined, fd));
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone(true);
    });
  }

  return (
    <Modal open onClose={onClose} title={mode === "create" ? "Leave a review" : "Edit your review"}>
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            {mode === "create" ? "Thanks! Your review has been submitted for approval." : "Your review has been updated."}
          </p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}

          <div>
            <span className="block text-sm font-bold">Your rating</span>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
                  <Star size={30} className={n <= rating ? "fill-[#ff7000] text-[#ff7000]" : "text-[#d7e1da]"} />
                </button>
              ))}
            </div>
          </div>

          <label className="block text-sm font-bold">
            Your review
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="Tell us about your experience..."
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
            />
          </label>

          <button onClick={submit} disabled={pending || !rating || text.trim().length < 5} className={`${buttonClass} w-full`}>
            {pending ? "Submitting..." : mode === "create" ? "Submit review" : "Save changes"}
          </button>
        </div>
      )}
    </Modal>
  );
}
