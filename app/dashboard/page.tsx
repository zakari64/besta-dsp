import {
  getFleetStatus,
  getSocConfig,
  formatRelativeTime,
  type VehicleStatus,
} from '@/lib/fleet-data';
import { AlertTriangle, BatteryCharging, Gauge, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// ── Sub-components ────────────────────────────────────────────────────────────

function SocBar({ soc }: { soc: number | null }) {
  const cfg = getSocConfig(soc);
  const pct = soc ?? 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-white/25">Battery</span>
        <span className={`text-base font-bold tabular-nums ${cfg.text}`}>
          {soc !== null ? `${soc}%` : '—'}
        </span>
      </div>
      {/* Thick 10px bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${cfg.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function StatusBadge({ soc }: { soc: number | null }) {
  const cfg = getSocConfig(soc);
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest ring-1 ${cfg.badge}`}
    >
      {cfg.label}
    </span>
  );
}

function VehicleCard({ vehicle }: { vehicle: VehicleStatus }) {
  const { vin, socVal, odometerVal, lastCheckedAt } = vehicle;
  const cfg = getSocConfig(socVal);
  const isCritical = socVal !== null && socVal < 20;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border p-4 transition-all duration-300',
        isCritical
          ? 'border-red-500/25 bg-red-500/[0.03] animate-pulse-ring'
          : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.13] hover:bg-white/[0.04]'
      )}
    >
      {/* 3px SoC color band */}
      <div className={`absolute inset-x-0 top-0 h-[3px] ${cfg.band}`} />

      {/* VIN + badge */}
      <div className="mb-4 mt-1 flex items-start justify-between gap-2">
        <span
          className="truncate font-mono text-xs font-medium text-white/60"
          title={vin}
        >
          {vin.length > 17 ? `${vin.slice(0, 8)}…${vin.slice(-6)}` : vin}
        </span>
        <StatusBadge soc={socVal} />
      </div>

      <SocBar soc={socVal} />

      {/* Metrics */}
      <div className="mt-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] text-white/25">
            <Gauge className="size-3" />
            Odometer
          </span>
          <span className="text-xs tabular-nums text-white/50">
            {odometerVal !== null ? `${odometerVal.toLocaleString()} km` : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] text-white/25">
            <BatteryCharging className="size-3" />
            Last check-in
          </span>
          <span className="text-[11px] text-white/35">{formatRelativeTime(lastCheckedAt)}</span>
        </div>
      </div>
    </div>
  );
}

function VanChip({ vehicle, color }: { vehicle: VehicleStatus; color: 'red' | 'amber' }) {
  const styles =
    color === 'red'
      ? 'bg-red-500/15 text-red-300 ring-red-500/30'
      : 'bg-amber-500/15 text-amber-300 ring-amber-500/30';

  const shortVin =
    vehicle.vin.length > 12
      ? `${vehicle.vin.slice(0, 5)}…${vehicle.vin.slice(-4)}`
      : vehicle.vin;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${styles}`}
    >
      <span className="font-mono">{shortVin}</span>
      <span className="font-bold tabular-nums">{vehicle.socVal ?? '?'}%</span>
    </span>
  );
}

function AlertBanner({ vehicles }: { vehicles: VehicleStatus[] }) {
  const critical = vehicles.filter((v) => v.socVal !== null && v.socVal < 20);
  const low = vehicles.filter((v) => v.socVal !== null && v.socVal >= 20 && v.socVal < 50);
  const hasCritical = critical.length > 0;

  return (
    <div
      className={cn(
        'rounded-2xl border p-4',
        hasCritical
          ? 'border-red-500/20 bg-red-500/[0.05]'
          : 'border-amber-500/20 bg-amber-500/[0.05]'
      )}
    >
      <div className="flex items-start gap-3">
        {/* Pulsing icon container */}
        <div
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
            hasCritical ? 'bg-red-500/10' : 'bg-amber-500/10'
          )}
        >
          <AlertTriangle
            className={cn(
              'size-4 animate-pulse',
              hasCritical ? 'text-red-400' : 'text-amber-400'
            )}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className={cn('text-sm font-bold', hasCritical ? 'text-red-300' : 'text-amber-300')}>
              {vehicles.length} van{vehicles.length > 1 ? 's' : ''} need attention
            </p>
            <p className="mt-0.5 text-xs text-white/30">Charge before the morning route</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {critical.map((v) => <VanChip key={v.vin} vehicle={v} color="red" />)}
            {low.map((v) => <VanChip key={v.vin} vehicle={v} color="amber" />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  value,
  label,
  highlight = false,
  accent,
}: {
  value: string;
  label: string;
  highlight?: boolean;
  accent?: 'emerald' | 'amber';
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border px-4 py-3.5',
        highlight
          ? 'border-amber-500/20 bg-amber-500/[0.04]'
          : accent === 'emerald'
          ? 'border-emerald-500/15 bg-emerald-500/[0.03]'
          : 'border-white/[0.07] bg-white/[0.02]'
      )}
    >
      <p
        className={cn(
          'text-2xl font-bold tabular-nums leading-none',
          highlight ? 'text-amber-400' : accent === 'emerald' ? 'text-emerald-400' : 'text-white'
        )}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[10px] uppercase tracking-widest text-white/30">{label}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.02] py-20 text-center">
      <Truck className="mx-auto size-10 text-white/15" />
      <p className="mt-4 text-sm font-medium text-white/40">No vehicles found</p>
      <p className="mt-1 text-xs text-white/20">
        Check-ins from drivers will appear here automatically
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6 text-center">
      <p className="text-sm font-semibold text-red-400">Could not load fleet data</p>
      <p className="mt-1 font-mono text-xs text-red-400/60">{message}</p>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  let fleet: VehicleStatus[] = [];
  let fetchError: string | null = null;

  try {
    fleet = await getFleetStatus();
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Unknown error';
  }

  const socVehicles = fleet.filter((v) => v.socVal !== null);
  const avgSoc =
    socVehicles.length > 0
      ? Math.round(socVehicles.reduce((sum, v) => sum + v.socVal!, 0) / socVehicles.length)
      : null;

  const lowSocVehicles = fleet.filter((v) => v.socVal !== null && v.socVal < 50);
  const readyCount = fleet.filter((v) => v.socVal !== null && v.socVal >= 50).length;

  const now = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
              <Truck className="size-4 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">
                Fleet Command Center
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-white/30">
                BESTA DSP Operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/30">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            LIVE · {now}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">

        {/* ── Alert banner ────────────────────────────────────────────────── */}
        {!fetchError && lowSocVehicles.length > 0 && (
          <AlertBanner vehicles={lowSocVehicles} />
        )}

        {/* ── Stats ───────────────────────────────────────────────────────── */}
        {!fetchError && fleet.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard value={String(fleet.length)} label="Total vans" />
            <StatCard
              value={String(readyCount)}
              label="Ready · SoC ≥ 50%"
              accent="emerald"
            />
            <StatCard
              value={String(lowSocVehicles.length)}
              label="Need attention"
              highlight={lowSocVehicles.length > 0}
            />
            <StatCard
              value={avgSoc !== null ? `${avgSoc}%` : '—'}
              label="Fleet avg SoC"
              accent={avgSoc !== null && avgSoc >= 50 ? 'emerald' : avgSoc !== null ? 'amber' : undefined}
            />
          </div>
        )}

        {/* ── Fleet grid ──────────────────────────────────────────────────── */}
        {fetchError ? (
          <ErrorState message={fetchError} />
        ) : fleet.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fleet.map((vehicle) => (
              <VehicleCard key={vehicle.vin} vehicle={vehicle} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
