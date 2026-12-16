"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  onConfirm,
  onCancel
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button type="button" aria-label="Close" onClick={onCancel} className="absolute inset-0 bg-[#071c15]/55 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm rounded-[20px] border border-[rgba(28,75,59,0.14)] bg-[#fffdf7] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.32)]">
        <h2 className="text-lg font-bold text-[#193229]">{title}</h2>
        <p className="mt-2 text-sm text-[#65756c]">{message}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d7e1da] px-4 text-sm font-bold text-[#385549] transition hover:border-[#ff7000]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-sm font-black transition ${danger ? "border border-[#e8b9b3] bg-white text-[#b24f43] hover:bg-[#faeeec]" : "bg-[#ff7000] text-[#17342b] hover:bg-[#e05e00]"}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
