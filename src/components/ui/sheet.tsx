"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { buttonStyles } from "./screen";

/** Hoja inferior accesible (foco atrapado y cierre con Escape). */
export function Sheet({ open, onClose, title, description, children, full }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; full?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/70" />
        <Dialog.Content
          {...(!description && { "aria-describedby": undefined })}
          className={`fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-[430px] flex-col gap-3 overflow-y-auto [overflow-anchor:none] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none ${full ? "top-0 bg-bg pt-[max(3.5rem,env(safe-area-inset-top))]" : "max-h-[85dvh] rounded-t-[28px] border-t border-line bg-[#1c1c1f] pt-5"}`}
        >
          <Dialog.Title className={full ? "sr-only" : "text-center text-lg font-bold"}>{title}</Dialog.Title>
          {description && <Dialog.Description className="text-center text-sm text-fg-muted">{description}</Dialog.Description>}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmSheet({ open, onClose, title, description, confirm, onConfirm, busy }: {
  open: boolean; onClose: () => void; title: string; description: string; confirm: string; onConfirm: () => void; busy?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} description={description}>
      <button type="button" disabled={busy} onClick={onConfirm} className={`${buttonStyles.primary} cursor-pointer !bg-danger`}>{confirm}</button>
      <button type="button" onClick={onClose} className={`${buttonStyles.ghost} cursor-pointer`}>Cancelar</button>
    </Sheet>
  );
}
