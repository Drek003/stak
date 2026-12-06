"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { EmailField, Notice, PasswordField, ProviderButtons } from "@/components/auth-fields";
import { BackButton, buttonStyles, Screen, ScreenTitle } from "@/components/ui/screen";
import { callbackUrl, credentialsSchema, emailSchema, type Credentials } from "@/lib/auth/actions";
import { signInErrorMessage } from "@/lib/auth/errors";
import { useOnboarding } from "@/lib/store/onboarding";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function Login() {
  const router = useRouter();
  const acceptLegal = useOnboarding((s) => s.acceptLegal);
  const [notice, setNotice] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const { register, handleSubmit, getValues, setError, formState: { errors, isSubmitting } } =
    useForm<Credentials>({ resolver: zodResolver(credentialsSchema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "enlace") {
      setNotice({ text: "El enlace no es válido o ya caducó. Pide uno nuevo.", tone: "error" });
    }
  }, []);

  const signIn = async (values: Credentials) => {
    setNotice(null);
    const { error } = await supabase().auth.signInWithPassword(values);
    // El mensaje no revela si el correo existe (CA-M1-02): "sin confirmar" solo llega con la contraseña correcta.
    if (error) setNotice({ text: signInErrorMessage(error.code), tone: "error" });
    else {
      router.replace("/");
      router.refresh();
    }
  };

  const reset = async () => {
    setNotice(null);
    const email = emailSchema.safeParse(getValues("email"));
    if (!email.success) {
      setError("email", { message: "Escribe tu correo para enviarte el enlace." }, { shouldFocus: true });
      return;
    }
    const { error } = await supabase().auth.resetPasswordForEmail(email.data, { redirectTo: callbackUrl("/nueva-contrasena") });
    setNotice(error
      ? { text: "No se pudo enviar el correo. Inténtalo en unos minutos.", tone: "error" }
      : { text: "Si hay una cuenta con ese correo, recibirás un enlace para crear una nueva contraseña.", tone: "info" });
  };

  return (
    <Screen>
      <BackButton href="/bienvenida" />
      <div className="mt-2">
        <ScreenTitle title="Bienvenido de vuelta" subtitle="Inicia sesión para seguir con tu plan." />
      </div>
      {!isSupabaseConfigured && (
        <Notice>El inicio de sesión aún no está activo: falta conectar Supabase. Puedes probar la app con «Crear una».</Notice>
      )}
      <ProviderButtons onError={(text) => setNotice({ text, tone: "error" })} />
      <form onSubmit={handleSubmit(signIn)} noValidate className="flex flex-1 flex-col gap-2.5">
        <EmailField {...register("email")} error={errors.email?.message} />
        <PasswordField {...register("password")} autoComplete="current-password" error={errors.password?.message} />
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
        <button type="button" onClick={reset} disabled={!isSupabaseConfigured} className="h-11 cursor-pointer self-end text-sm font-semibold text-fg-soft underline disabled:opacity-40">
          ¿Olvidaste tu contraseña?
        </button>
        <button type="submit" disabled={!isSupabaseConfigured || isSubmitting} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>
          {isSubmitting ? "Entrando…" : "Iniciar sesión"}
        </button>
      </form>
      <Link href="/onboarding/datos" onClick={acceptLegal} className="py-2 text-center text-sm text-fg-muted">
        ¿No tienes cuenta? <span className="font-semibold text-fg">Crear una</span>
      </Link>
    </Screen>
  );
}
