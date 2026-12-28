import { createClient } from "@/lib/supabase/server";

export interface MessageSource {
  source: string;
  value: number;
  cost: number;
}

export interface MessagingSummary {
  spend_total?: number;
  messages?: {
    total?: number;
    cost?: number;
    by_source?: MessageSource[];
  };
  leads?: {
    total?: number;
    cost?: number;
  };
  period_label?: string;
  since?: string;
  until?: string;
  currency?: string;
}

export interface LoadSummaryOptions {
  period?: string;
  since?: string;
  until?: string;
}

/**
 * Lee el snapshot de resumen de mensajería para un cliente desde la tabla
 * `snapshots`. NO estima ni interpola datos.
 *
 * - Por defecto busca el snapshot cuyo `period` coincide (ej: "30d").
 * - Si se pasan `since` y `until`, ese rango personalizado tiene prioridad:
 *   busca el snapshot cuyo rango exacto (data.since / data.until) coincida.
 *   Si no existe, devuelve `null` (la UI mostrará "Sin datos").
 */
export async function loadSummary(
  clientId: string,
  widgetId: string,
  { period, since, until }: LoadSummaryOptions,
): Promise<MessagingSummary | null> {
  const supabase = await createClient();

  let query = supabase
    .from("snapshots")
    .select("data")
    .eq("client_id", clientId)
    .eq("widget_id", widgetId);

  if (since && until) {
    // Rango personalizado: el snapshot debe cubrir exactamente ese rango.
    query = query.eq("data->>since", since).eq("data->>until", until);
  } else {
    query = query.eq("period", period ?? "30d");
  }

  const { data, error } = await query.maybeSingle();

  if (error || !data?.data) return null;

  return data.data as MessagingSummary;
}
