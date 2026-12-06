"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Notice, PasswordField } from "@/components/auth-fields";
import { buttonStyles, Screen, ScreenTitle } from "@/components/ui/screen";
import { credentialsSchema } from "@/lib/auth/actions";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const schema = credentialsSchema.pick({ password: true });

// Se llega desde el enlace del correo, ya con sesión (la crea /auth/callback).
export default function NewPassword() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ password: string }>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  const save = async ({ password }: { password: string }) => {
    setFailed(false);
    const { error } = await supabase().auth.updateUser({ password });
    if (error) setFailed(true);
    else router.replace("/");
  };

  return (
    <Screen>
      <ScreenTitle title="Nueva contraseña" subtitle="Elige una contraseña de al menos 8 caracteres." />
      <form onSubmit={handleSubmit(save)} noValidate className="flex flex-1 flex-col gap-2.5">
        <PasswordField {...register("password")} label="Nueva contraseña" autoComplete="new-password" error={errors.password?.message} />
        {failed && <Notice tone="error">No se pudo guardar. Pide un enlace nuevo e inténtalo otra vez.</Notice>}
        <button type="submit" disabled={!isSupabaseConfigured || isSubmitting} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>
          Guardar contraseña
        </button>
      </form>
    </Screen>
  );
}
