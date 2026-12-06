"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { buttonStyles, Screen } from "@/components/ui/screen";

// Textos del diseño. Los corchetes están pendientes de datos legales reales (P-20).
const TERMS = [
  ["1. Uso de la app", "Stak te ayuda a planificar y registrar tus entrenamientos. Al crear una cuenta aceptas usarla de forma personal y conforme a estos términos."],
  ["2. Salud y seguridad", "Los planes y cargas sugeridas son orientativos y no sustituyen el consejo de un profesional de la salud. Consulta a tu médico antes de empezar un programa de ejercicio."],
  ["3. Tu cuenta", "Eres responsable de mantener seguras tus credenciales. Puedes eliminar tu cuenta en cualquier momento desde Ajustes."],
  ["4. Créditos", "Las imágenes y animaciones de los ejercicios son © Gym visual — https://gymvisual.com/. Los nombres, categorías e instrucciones provienen de un dataset de código abierto (licencia MIT)."],
  ["5. Contacto", "Escríbenos a [CORREO DE SOPORTE] para cualquier duda sobre estos términos."],
];
const PRIVACY = [
  ["Qué datos guardamos", "Tus datos de perfil (edad, altura, peso), tus entrenamientos, medidas y preferencias de la app."],
  ["Para qué los usamos", "Solo para crear tu plan, mostrar tu progreso y enviarte los recordatorios que actives. No vendemos tus datos."],
  ["Tus derechos", "Puedes exportar o eliminar todos tus datos desde Ajustes en cualquier momento."],
  ["Responsable", "[NOMBRE LEGAL DE LA EMPRESA] · [CORREO DE PRIVACIDAD]"],
];

const DOCS = [
  { value: "terminos", label: "Términos", sections: TERMS },
  { value: "privacidad", label: "Privacidad", sections: PRIVACY },
];

export default function Legal() {
  const router = useRouter();
  const [doc, setDoc] = useState("terminos");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("doc") === "privacidad") setDoc("privacidad");
  }, []);

  const close = () => (window.history.length > 1 ? router.back() : router.push("/bienvenida"));

  return (
    <Screen>
      <header className="flex items-center gap-3">
        <button type="button" onClick={close} aria-label="Volver" className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full bg-card">
          <Icon name="back" strokeWidth={2.2} />
        </button>
        <h1 className="text-2xl font-extrabold tracking-[-0.02em]">Legal</h1>
      </header>
      <Tabs.Root value={doc} onValueChange={setDoc} className="flex flex-col gap-4">
        <Tabs.List aria-label="Documento" className="grid grid-cols-2 gap-1 rounded-full bg-card p-1">
          {DOCS.map((d) => (
            <Tabs.Trigger key={d.value} value={d.value} className="h-10 cursor-pointer rounded-full text-sm font-semibold text-fg-muted data-[state=active]:bg-raised data-[state=active]:text-fg">
              {d.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <p className="text-xs text-fg-dim">Última actualización: [FECHA]</p>
        {DOCS.map((d) => (
          <Tabs.Content key={d.value} value={d.value} asChild>
            <article className="flex flex-col gap-4.5 text-sm leading-[1.55] text-fg-soft">
              {d.sections.map(([title, body]) => (
                <section key={title}>
                  <h2 className="mb-1.5 text-base font-bold text-fg">{title}</h2>
                  <p>{body}</p>
                </section>
              ))}
            </article>
          </Tabs.Content>
        ))}
      </Tabs.Root>
      <button type="button" onClick={close} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>Entendido</button>
    </Screen>
  );
}
