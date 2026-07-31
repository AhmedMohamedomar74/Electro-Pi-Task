"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export default function Modal({ title, onClose, children, footer }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-[448px] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-xl">
        <header className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h3 className="text-lg font-semibold text-on-surface">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-outline transition-colors hover:bg-surface-low hover:text-on-surface"
            aria-label="Close"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-6">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-3 border-t border-outline-variant bg-surface-low/50 px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
