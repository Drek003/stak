"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const ITEMS: { href: string; label: string; icon: IconName; size: number; also?: string }[] = [
  { href: "/", label: "Inicio", icon: "bars", size: 22 },
  { href: "/rutinas", label: "Rutinas", icon: "dumbbell", size: 24, also: "/ejercicios" },
  { href: "/perfil", label: "Perfil", icon: "user", size: 22 },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-[max(1.875rem,env(safe-area-inset-bottom))] left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full border border-white/8 bg-[rgba(40,40,44,0.92)] p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
    >
      {ITEMS.map((item) => {
        const current = path === item.href || path === item.also;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={current ? "page" : undefined}
            className={`flex h-12 w-16 items-center justify-center rounded-full ${current ? "bg-raised text-fg" : "text-fg-dim"}`}
          >
            <Icon name={item.icon} size={item.size} />
          </Link>
        );
      })}
    </nav>
  );
}
