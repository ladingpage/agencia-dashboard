import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Lleva al primer cliente accesible (RLS filtra según membership).
  const { data: client } = await supabase
    .from("clients")
    .select("slug")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!client) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-muted">
        No hay dashboards disponibles para tu cuenta.
      </main>
    );
  }

  redirect(`/dashboard/${client.slug}`);
}
