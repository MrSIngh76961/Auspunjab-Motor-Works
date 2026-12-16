"use client";

import { startTransition, useActionState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitContactMessage } from "@/app/actions/contact";

const fieldClass =
  "w-full rounded-[12px] border border-[rgba(201,148,35,0.2)] bg-white/50 px-4 py-3 text-[var(--charcoal)] transition duration-300 placeholder:text-black/40 hover:border-[var(--gold)]/45 hover:bg-white/75 focus:border-[var(--gold)] focus:ring-1 focus:ring-[var(--gold)]/50 focus:outline-none";

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContactMessage, undefined);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (state?.success) {
    return (
      <div className="rounded-[16px] border border-[rgba(47,138,85,0.3)] bg-[#eafaf0] p-6 text-center">
        <p className="font-bold text-[#2f8a55]">Thanks — your message has been sent.</p>
        <p className="mt-2 text-sm text-[#2f8a55]/80">We typically respond within 2 hours during business hours.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {state?.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Your Name *</label>
          <input type="text" name="name" placeholder="Full Name" required className={fieldClass} />
        </div>
        <div>
          <label className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Phone Number *</label>
          <input type="tel" name="phone" placeholder="Contact Number" required className={fieldClass} />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Email Address *</label>
        <input type="email" name="email" placeholder="your@email.com" required className={fieldClass} />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Subject *</label>
        <select name="subject" required className={fieldClass} defaultValue="">
          <option value="" disabled>
            Select Subject
          </option>
          <option value="Booking Inquiry">Booking Inquiry</option>
          <option value="Service Question">Service Question</option>
          <option value="Feedback">Feedback</option>
          <option value="General Inquiry">General Inquiry</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[var(--charcoal)]">Message *</label>
        <textarea name="message" placeholder="Tell us how we can help..." required rows={5} className={`resize-none ${fieldClass}`} />
      </div>

      <Button type="submit" disabled={pending} className="w-full gap-2 py-3 text-base">
        {pending ? "Sending..." : "Send Message"} <MessageSquare size={18} />
      </Button>

      <p className="text-xs text-black/50">We typically respond within 2 hours during business hours.</p>
    </form>
  );
}
