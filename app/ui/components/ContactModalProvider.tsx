"use client";

import React, { createContext, useCallback, useContext, useId, useRef, useState } from "react";
import ContactForm, { type ContactVehicleContext } from "./ContactForm";
import { useDialogLightDismiss } from "../primitives/hooks";
import { useLocale } from "@/app/lib/i18n";

interface ContactModalContextValue {
  openContactModal: (vehicleContext?: ContactVehicleContext | null) => void;
  closeContactModal: () => void;
}

const ContactModalContext = createContext<ContactModalContextValue>({
  openContactModal: () => {},
  closeContactModal: () => {},
});

export function useContactModal() {
  return useContext(ContactModalContext);
}

/**
 * Global on-demand Feedback & Spec Report modal using a native top-layer <dialog>.
 * Follows modern-web-guidance `dialog`: native showModal(), no redundant
 * role="dialog"/aria-modal, level-1 dialog heading, closedby="any" + Safari fallback,
 * and dialog.returnValue reset on close.
 */
export function ContactModalProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [vehicleContext, setVehicleContext] = useState<ContactVehicleContext | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  useDialogLightDismiss(dialogRef);

  const openContactModal = useCallback((ctx?: ContactVehicleContext | null) => {
    setVehicleContext(ctx ?? null);
    setSessionKey((k) => k + 1);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const closeContactModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const handleClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
  }, []);

  return (
    <ContactModalContext.Provider value={{ openContactModal, closeContactModal }}>
      {children}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        className="tow-guide-dialog w-full"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="bg-surface border border-edge-strong rounded-2xl shadow-lg overflow-hidden flex flex-col max-h-[90dvh]">
          <div className="px-5 py-4 bg-surface-deep border-b border-edge flex items-start justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-[0.14em] font-bold text-accent block">
                {t("contact.modalBadge")}
              </span>
              <h1 id={titleId} className="text-lg sm:text-xl font-extrabold text-ink mt-0.5">
                {t("contact.title")}
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t("contact.subtitle")}</p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label={t("contact.close")}
                className="w-8 h-8 rounded-full bg-surface-raised hover:opacity-90 border border-edge-strong text-ink flex items-center justify-center font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                ✕
              </button>
            </form>
          </div>

          <div className="p-5 overflow-y-auto">
            <ContactForm
              key={sessionKey}
              inModal
              initialVehicleContext={vehicleContext}
              onClearVehicleContext={() => setVehicleContext(null)}
              onSuccess={closeContactModal}
            />
          </div>
        </div>
      </dialog>
    </ContactModalContext.Provider>
  );
}
