"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import type { MessagingSummary } from "@/lib/dashboard/messaging";

const SOURCE_COLORS: Record<string, string> = {
  Facebook: "#1877F2",
  Instagram: "#E1306C",
  WhatsApp: "#25D366",
  Otros: "#6B7280",
};

const PRESETS = [
  { value: "7d", label: "7 días" },
  { value: "30d", label: "30 días" },
  { value: "90d", label: "90 días" },
];

const ars = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

const SIN_DATOS = "Sin datos";

function money(value: number | undefined | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? ars.format(value)
    : SIN_DATOS;
}

function count(value: number | undefined | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? num.format(value)
    : SIN_DATOS;
}

function colorFor(source: string): string {
  return SOURCE_COLORS[source] ?? SOURCE_COLORS.Otros;
}

interface Props {
  clientName: string;
  summary: MessagingSummary | null;
  period: string;
  since?: string;
  until?: string;
}

export default function MessagingDashboard({
  clientName,
  summary,
  period,
  since,
  until,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const isCustom = Boolean(since && until);
  const [showCustom, setShowCustom] = useState(isCustom);
  const [fromDate, setFromDate] = useState(since ?? summary?.since ?? "");
  const [toDate, setToDate] = useState(until ?? summary?.until ?? "");
  const [rangeError, setRangeError] = useState<string | null>(null);

  const periodLabel = useMemo(() => {
    if (isCustom) return `${since} → ${until}`;
    if (summary?.period_label) return summary.period_label;
    const preset = PRESETS.find((p) => p.value === period);
    return preset ? `Últimos ${preset.label}` : period;
  }, [isCustom, since, until, summary?.period_label, period]);

  function applyPreset(value: string) {
    setShowCustom(false);
    setRangeError(null);
    router.push(`${pathname}?period=${value}`);
  }

  function applyCustom() {
    if (!fromDate || !toDate) {
      setRangeError("Completá ambas fechas.");
      return;
    }
    if (fromDate > toDate) {
      setRangeError('"Desde" debe ser anterior o igual a "Hasta".');
      return;
    }
    setRangeError(null);
    router.push(
      `${pathname}?since=${encodeURIComponent(fromDate)}&until=${encodeURIComponent(toDate)}`,
    );
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const bySource = summary?.messages?.by_source ?? [];
  const hasDonut = bySource.length > 0;
  const donutTotal = summary?.messages?.total;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-5 py-8 sm:px-8">
      {/* 1. Encabezado */}
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {clientName}
            </h1>
            <p className="mt-1 text-sm text-muted">{periodLabel}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-lg border border-line bg-panel px-4 py-2 text-sm text-muted transition hover:border-accent hover:text-white"
          >
            Salir
          </button>
        </div>

        {/* Selector de período */}
        <div className="flex flex-col gap-3">
          <div className="inline-flex w-fit flex-wrap gap-1 rounded-xl border border-line bg-panel p-1">
            {PRESETS.map((p) => {
              const active = !isCustom && !showCustom && period === p.value;
              return (
                <button
                  key={p.value}
                  onClick={() => applyPreset(p.value)}
                  className={`rounded-lg px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-accent text-white"
                      : "text-muted hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
            <button
              onClick={() => setShowCustom((v) => !v)}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                isCustom || showCustom
                  ? "bg-accent text-white"
                  : "text-muted hover:text-white"
              }`}
            >
              Personalizado
            </button>
          </div>

          {showCustom && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-panel p-4">
              <label className="flex flex-col gap-1 text-xs text-muted">
                Desde
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="rounded-lg border border-line bg-ink px-3 py-2 text-sm text-white outline-none focus:border-accent"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                Hasta
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => setToDate(e.target.value)}
                  className="rounded-lg border border-line bg-ink px-3 py-2 text-sm text-white outline-none focus:border-accent"
                />
              </label>
              <button
                onClick={applyCustom}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
              >
                Aplicar
              </button>
              {rangeError && (
                <p className="w-full text-sm text-red-400">{rangeError}</p>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Cuerpo */}
      {!summary ? (
        <div className="mt-16 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-panel/40 py-20 text-center">
          <p className="text-lg font-medium text-white">
            Sin datos para este período
          </p>
          <p className="text-sm text-muted">
            Probá con otro rango de fechas.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* 2. Tarjetas grandes */}
          <section className="grid gap-4 sm:grid-cols-2">
            <BigCard
              label="Mensajes de WhatsApp"
              value={count(summary.messages?.total)}
              sub={
                summary.messages?.cost != null
                  ? `${money(summary.messages.cost)} por mensaje`
                  : SIN_DATOS
              }
              accentColor={SOURCE_COLORS.WhatsApp}
            />
            <BigCard
              label="Clientes potenciales"
              value={count(summary.leads?.total)}
              sub={
                summary.leads?.cost != null
                  ? `${money(summary.leads.cost)} por cliente`
                  : SIN_DATOS
              }
              accentColor={SOURCE_COLORS.Instagram}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* 3. Donut por origen */}
            <section className="rounded-2xl border border-line bg-panel p-5">
              <h2 className="text-sm font-medium text-muted">
                Mensajes por origen
              </h2>
              {hasDonut ? (
                <div className="relative mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={bySource}
                        dataKey="value"
                        nameKey="source"
                        innerRadius={70}
                        outerRadius={100}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {bySource.map((s) => (
                          <Cell key={s.source} fill={colorFor(s.source)} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "#14161d",
                          border: "1px solid #23262f",
                          borderRadius: 12,
                          color: "#fff",
                        }}
                        formatter={(value: number, name: string) => [
                          count(value),
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-semibold text-white">
                      {count(donutTotal)}
                    </span>
                    <span className="text-xs text-muted">mensajes</span>
                  </div>
                </div>
              ) : (
                <p className="mt-8 text-center text-sm text-muted">
                  {SIN_DATOS}
                </p>
              )}
            </section>

            {/* 4. Barras de detalle por canal */}
            <section className="rounded-2xl border border-line bg-panel p-5">
              <h2 className="text-sm font-medium text-muted">
                Detalle por canal
              </h2>
              {hasDonut ? (
                <ul className="mt-4 space-y-4">
                  {(() => {
                    const max = Math.max(
                      ...bySource.map((s) => s.value || 0),
                      1,
                    );
                    return bySource.map((s) => (
                      <li key={s.source} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-white">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ background: colorFor(s.source) }}
                            />
                            {s.source}
                          </span>
                          <span className="text-muted">
                            {count(s.value)}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-ink">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${((s.value || 0) / max) * 100}%`,
                              background: colorFor(s.source),
                            }}
                          />
                        </div>
                        <p className="text-xs text-muted">
                          {s.cost != null
                            ? `${money(s.cost)} por mensaje`
                            : SIN_DATOS}
                        </p>
                      </li>
                    ));
                  })()}
                </ul>
              ) : (
                <p className="mt-8 text-center text-sm text-muted">
                  {SIN_DATOS}
                </p>
              )}
            </section>
          </div>

          {/* 5. Inversión total */}
          <section className="rounded-2xl border border-line bg-panel p-5">
            <h2 className="text-sm font-medium text-muted">Inversión total</h2>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
              {money(summary.spend_total)}
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

function BigCard({
  label,
  value,
  sub,
  accentColor,
}: {
  label: string;
  value: string;
  sub: string;
  accentColor: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6">
      <span
        className="absolute left-0 top-0 h-full w-1"
        style={{ background: accentColor }}
      />
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-3 text-4xl font-semibold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted">{sub}</p>
    </div>
  );
}
