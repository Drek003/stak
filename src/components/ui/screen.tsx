import Link from "next/link";
import { Icon } from "./icon";

export function Screen({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-5 pt-[max(3.5rem,calc(env(safe-area-inset-top)+0.75rem))] pb-[max(2rem,env(safe-area-inset-bottom))] ${className}`}
    >
      {children}
    </main>
  );
}

export function BackButton({ href, onClick }: { href: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} aria-label="Volver" className="flex size-11 flex-none items-center justify-center rounded-full bg-card">
      <Icon name="back" strokeWidth={2.2} />
    </Link>
  );
}

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h1 className="text-[32px] leading-[1.15] font-extrabold tracking-[-0.02em]">{title}</h1>
      {subtitle && <p className="mt-2.5 text-[15px] leading-[1.45] text-fg-muted">{subtitle}</p>}
    </div>
  );
}

export function ProgressSteps({ current, total = 4 }: { current: number; total?: number }) {
  return (
    <div className="flex flex-1 gap-1.5" role="img" aria-label={`Paso ${current} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1 flex-1 rounded ${i < current ? "bg-fg" : "bg-track"}`} />
      ))}
    </div>
  );
}

export const buttonStyles = {
  primary:
    "flex h-14 w-full flex-none items-center justify-center rounded-full bg-fg text-[17px] font-semibold text-ink disabled:opacity-50",
  ghost:
    "flex h-12 w-full flex-none items-center justify-center rounded-full text-[15px] font-semibold text-fg-soft",
};

export const cardStyles = "border border-line bg-card";
