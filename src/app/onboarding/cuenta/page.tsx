"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { EmailField, Notice, PasswordField, ProviderButtons } from "@/components/auth-fields";
import { BackButton, buttonStyles, ProgressSteps, Screen, ScreenTitle } from "@/components/ui/screen";
import { callbackUrl, credentialsSchema, type Credentials } from "@/lib/auth/actions";
import { signUpErrorMessage } from "@/lib/auth/errors";
import { useStep } from "@/lib/store/use-step";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// Pantalla que el diseño no tiene; se añade según la propuesta de P-01.
export default function Account() {
  useStep("/onboarding/cuenta");
  const router = useRouter();
  const [notice, setNotice] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<Credentials>({ resolver: zodResolver(credentialsSchema), defaultValues: { email: "", password: "" } });

  // Sin Supabase no hay cuentas; con sesión ya iniciada el paso sobra.
  useEffect(() => {
    if (!isSupabaseConfigured) router.replace("/onboarding/plan");
    else void supabase().auth.getUser().then(({ data }) => data.user && router.replace("/onboarding/plan"));
  }, [router]);

  const signUp = async (values: Credentials) => {
    setNotice(null);
    const { data, error } = await supabase().auth.signUp({
      ...values,
      options: { emailRedirectTo: callbackUrl("/onboarding/plan") },
    });
    if (error) setNotice({ text: signUpErrorMessage(error.code), tone: "error" });
    else if (data.session) router.push("/onboarding/plan");
    else setNotice({ text: "Revisa tu correo y abre el enlace para confirmar tu cuenta. Tus respuestas quedan guardadas.", tone: "info" });
  };

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <BackButton href="/onboarding/experiencia" />
        <ProgressSteps current={3} />
      </div>
      <ScreenTitle title="Crea tu cuenta" subtitle="Para guardar tu plan y tu progreso." />
      <ProviderButtons next="/onboarding/plan" onError={(text) => setNotice({ text, tone: "error" })} />
      <form onSubmit={handleSubmit(signUp)} noValidate className="flex flex-1 flex-col gap-2.5">
        <EmailField {...register("email")} error={errors.email?.message} />
        <PasswordField {...register("password")} autoComplete="new-password" error={errors.password?.message} />
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
        <button type="submit" disabled={isSubmitting} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>
          {isSubmitting ? "Creando…" : "Crear cuenta"}
        </button>
        <p className="text-center text-xs leading-[1.4] text-fg-dim">
          Al continuar aceptas los <Link href="/legal" className="text-fg-soft underline">Términos</Link> y la{" "}
          <Link href="/legal?doc=privacidad" className="text-fg-soft underline">Política de privacidad</Link>.
        </p>
      </form>
    </Screen>
  );
}
