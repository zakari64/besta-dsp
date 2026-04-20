import {
  getFleetStatus,
  getSocConfig,
  formatRelativeTime,
  type VehicleStatus,
} from '@/lib/fleet-data';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { AlertTriangle, BatteryCharging, Gauge, Truck } from 'lucide-react';

// Always fetch fresh data — this is a live operations view
export const dynamic = 'force-dynamic';

// ── Sub-components ────────────────────────────────────────────────────────────

function SocBar({ soc }: { soc: number | null }) {
  const cfg = getSocConfig(soc);
  const pct = soc ?? 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Battery SoC</span>
        <span className={`text-sm font-semibold tabular-nums ${cfg.text}`}>
          {soc !== null ? `${soc}%` : '—'}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">
        <div
          className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`}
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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ${cfg.badge}`}
    >
      {cfg.label}
    </span>
  );
}

function VehicleCard({ vehicle }: { vehicle: VehicleStatus }) {
  const { vin, socVal, odometerVal, lastCheckedAt } = vehicle;
  const cfg = getSocConfig(socVal);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Color band — 3 px SoC indicator at top of card */}
      <div className={`h-[3px] w-full ${cfg.band}`} />

      <CardHeader className="border-b border-border pb-3 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <span
            className="truncate font-mono text-xs font-medium text-foreground"
            title={vin}
          >
            {vin.length > 17 ? `${vin.slice(0, 8)}…${vin.slice(-6)}` : vin}
          </span>
          <StatusBadge soc={socVal} />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 py-3.5">
        <SocBar soc={socVal} />

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Gauge className="size-3.5" />
              Odometer
            </span>
            <span className="tabular-nums text-foreground">
              {odometerVal !== null
                ? `${odometerVal.toLocaleString()} km`
                : '—'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <BatteryCharging className="size-3.5" />
              Last check-in
            </span>
            <span className="text-muted-foreground">
              {formatRelativeTime(lastCheckedAt)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AlertBanner({ vehicles }: { vehicles: VehicleStatus[] }) {
  // Separate critical (<20%) from just low (20–49%)
  const critical = vehicles.filter((v) => v.socVal !== null && v.socVal < 20);
  const low = vehicles.filter((v) => v.socVal !== null && v.socVal >= 20 && v.socVal < 50);
  const hasCritical = critical.length > 0;

  const borderColor = hasCritical ? 'border-red-500/40' : 'border-amber-500/40';
  const bgColor = hasCritical ? 'bg-red-500/10' : 'bg-amber-500/10';
  const iconColor = hasCritical ? 'text-red-400' : 'text-amber-400';
  const titleColor = hasCritical ? 'text-red-300' : 'text-amber-300';

  return (
    <div className={`rounded-xl border ${borderColor} ${bgColor} p-4`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className={`mt-0.5 size-4 shrink-0 ${iconColor}`} />

        <div className="min-w-0 flex-1 space-y-3">
          <p className={`text-sm font-semibold ${titleColor}`}>
            {vehicles.length} van{vehicles.length > 1 ? 's' : ''} need attention
            before the morning route
          </p>

          <div className="flex flex-wrap gap-2">
            {critical.map((v) => (
              <VanChip key={v.vin} vehicle={v} color="red" />
            ))}
            {low.map((v) => (
              <VanChip key={v.vin} vehicle={v} color="amber" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function VanChip({
  vehicle,
  color,
}: {
  vehicle: VehicleStatus;
  color: 'red' | 'amber';
}) {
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
      <span className="font-semibold tabular-nums">
        {vehicle.socVal ?? '?'}%
      </span>
    </span>
  );
}

function StatCard({
  value,
  label,
  highlight = false,
}: {
  value: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl bg-card px-4 py-3.5 ring-1 ring-foreground/10">
      <p
        className={`text-2xl font-bold tabular-nums leading-none ${highlight ? 'text-red-400' : 'text-foreground'}`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-20 text-center">
      <Truck className="mx-auto size-10 text-muted-foreground/40" />
      <p className="mt-4 text-sm font-medium text-muted-foreground">
        No vehicles found
      </p>
      <p className="mt-1 text-xs text-muted-foreground/60">
        Check-ins from drivers will appear here automatically
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
      <p className="text-sm font-semibold text-red-400">
        Could not load fleet data
      </p>
      <p className="mt-1 font-mono text-xs text-red-400/70">{message}</p>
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

  // Derived stats
  const socVehicles = fleet.filter((v) => v.socVal !== null);
  const avgSoc =
    socVehicles.length > 0
      ? Math.round(
          socVehicles.reduce((sum, v) => sum + v.socVal!, 0) / socVehicles.length
        )
      : null;

  const lowSocVehicles = fleet.filter(
    (v) => v.socVal !== null && v.socVal < 50
  );
  const readyCount = fleet.filter(
    (v) => v.socVal !== null && v.socVal >= 50
  ).length;

  const now = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    // `.dark` forces the dark mode CSS variable set across all shadcn components
    <div className="dark min-h-screen bg-background text-foreground">

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <Truck className="size-5 text-primary" />
            <h1 className="text-base font-semibold tracking-tight">
              Fleet Command Center
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Live · {now}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">

        {/* ── Alert banner ────────────────────────────────────────────────── */}
        {!fetchError && lowSocVehicles.length > 0 && (
          <AlertBanner vehicles={lowSocVehicles} />
        )}

        {/* ── Summary stats ───────────────────────────────────────────────── */}
        {!fetchError && fleet.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard value={String(fleet.length)} label="Total vans" />
            <StatCard value={String(readyCount)} label="Ready (SoC ≥ 50%)" />
            <StatCard
              value={String(lowSocVehicles.length)}
              label="Need attention"
              highlight={lowSocVehicles.length > 0}
            />
            <StatCard
              value={avgSoc !== null ? `${avgSoc}%` : '—'}
              label="Fleet avg SoC"
            />
          </div>
        )}

        {/* ── Fleet grid ──────────────────────────────────────────────────── */}
        {fetchError ? (
          <ErrorState message={fetchError} />
        ) : fleet.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fleet.map((vehicle) => (
              <VehicleCard key={vehicle.vin} vehicle={vehicle} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
