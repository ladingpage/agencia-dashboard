import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadSummary } from "@/lib/dashboard/messaging";
import MessagingDashboard from "@/components/MessagingDashboard";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { slug: string };
  searchParams: { period?: string; since?: string; until?: string };
}

interface DashboardConfig {
  type?: string;
  widget?: string;
}

export default async function DashboardPage({
  params,
  searchParams,
}: PageProps) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 1. Cliente por slug.
  const { data: client } = await supabase
    .from("clients")
    .select("id, name, slug")
    .eq("slug", params.slug)
    .maybeSingle();

  if (!client) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-muted">
        Cliente no encontrado.
      </main>
    );
  }

  // 2. Su primer dashboard.
  const { data: dashboard } = await supabase
    .from("dashboards")
    .select("config, position")
    .eq("client_id", client.id)
    .order("position", { ascending: true })
    .limit(1)
    .maybeSingle();

  const config = (dashboard?.config ?? {}) as DashboardConfig;

  // 3. Dashboard de resumen de mensajería.
  if (config.type === "messaging_summary" && config.widget) {
    const period = searchParams.period ?? "30d";
    const since = searchParams.since;
    const until = searchParams.until;

    const summary = await loadSummary(client.id, config.widget, {
      period,
      since,
      until,
    });

    return (
      <MessagingDashboard
        clientName={client.name}
        summary={summary}
        period={period}
        since={since}
        until={until}
      />
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-muted">
      Este dashboard todavía no está configurado.
    </main>
  );
}
