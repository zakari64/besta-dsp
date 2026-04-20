import {
  getFleetStatus,
  getSocConfig,
  formatRelativeTime,
  type VehicleStatus,
} from '@/lib/fleet-data';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gauge,
  Truck,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { VanIllustration } from '@/components/van-illustration';

export const dynamic = 'force-dynamic';

// ── KPI cards ────────────────────────────────────────────────────────────────

function StatCard({
  value,
  label,
  icon: Icon,
  highlight = false,
  accent,
}: {
  value: string;
  label: string;
  icon: React.ElementType;
  highlight?: boolean;
  accent?: 'emerald' | 'amber';
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md',
        highlight
          ? 'border-amber-200 dark:border-amber-500/20'
          : accent === 'emerald'
          ? 'border-emerald-100 dark:border-emerald-500/15'
          : 'border-border'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p
            className={cn(
              'mt-1.5 text-3xl font-bold tabular-nums leading-none',
              highlight
                ? 'text-amber-500 dark:text-amber-400'
                : accent === 'emerald'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-foreground'
            )}
          >
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            highlight
              ? 'bg-amber-500/10'
              : accent === 'emerald'
              ? 'bg-emerald-500/10'
              : 'bg-muted'
          )}
        >
          <Icon
            className={cn(
              'size-5',
              highlight
                ? 'text-amber-500'
                : accent === 'emerald'
                ? 'text-emerald-500'
                : 'text-muted-foreground'
            )}
          />
        </div>
      </div>
    </div>
  );
}

// ── Vehicle card ─────────────────────────────────────────────────────────────

function StatusBadge({ soc }: { soc: number | null }) {
  const cfg = getSocConfig(soc);
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ${cfg.badge}`}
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
        'group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm',
        'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg',
        isCritical
          ? 'border-red-200 shadow-red-100/60 dark:border-red-500/25 dark:shadow-none animate-pulse-ring'
          : 'border-border hover:border-primary/20 hover:shadow-foreground/5'
      )}
    >
      {/* SoC color accent bar at top */}
      <div className={`absolute inset-x-0 top-0 h-[3px] ${cfg.band}`} />

      {/* eSprinter illustration */}
      <VanIllustration className={`-mx-1 mt-1 w-full ${cfg.text}`} />

      {/* VIN + badge */}
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Vehicle ID
          </p>
          <p className="mt-0.5 truncate font-mono text-sm font-semibold text-foreground" title={vin}>
            {vin.length > 17 ? `${vin.slice(0, 8)}…${vin.slice(-6)}` : vin}
          </p>
        </div>
        <StatusBadge soc={socVal} />
      </div>

      {/* SoC — large number + thick progress bar */}
      <div className="mt-4 space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">Battery SoC</span>
          <span className={cn('text-2xl font-bold tabular-nums leading-none', cfg.text)}>
            {socVal !== null ? `${socVal}%` : '—'}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted/60">
          <div
            className={cn('h-full rounded-full transition-all duration-700 ease-out', cfg.bar)}
            style={{ width: `${socVal ?? 0}%` }}
          />
        </div>
      </div>

      {/* Metrics row */}
      <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3.5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Gauge className="size-3.5 shrink-0" />
          {odometerVal !== null ? `${odometerVal.toLocaleString()} km` : '—'}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5 shrink-0" />
          {formatRelativeTime(lastCheckedAt)}
        </span>
      </div>
    </div>
  );
}

// ── Alert banner ──────────────────────────────────────────────────────────────

function VanChip({ vehicle, color }: { vehicle: VehicleStatus; color: 'red' | 'amber' }) {
  const styles =
    color === 'red'
      ? 'bg-red-500/15 text-red-600 ring-red-300 dark:text-red-300 dark:ring-red-500/30'
      : 'bg-amber-500/15 text-amber-600 ring-amber-300 dark:text-amber-300 dark:ring-amber-500/30';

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
          ? 'border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/[0.05]'
          : 'border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/[0.05]'
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
            hasCritical ? 'bg-red-100 dark:bg-red-500/10' : 'bg-amber-100 dark:bg-amber-500/10'
          )}
        >
          <AlertTriangle
            className={cn(
              'size-4 animate-pulse',
              hasCritical ? 'text-red-500' : 'text-amber-500'
            )}
          />
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p
              className={cn(
                'text-sm font-bold',
                hasCritical
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-amber-700 dark:text-amber-300'
              )}
            >
              {vehicles.length} van{vehicles.length > 1 ? 's' : ''} need attention
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Charge before the morning route
            </p>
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

// ── Empty / Error ─────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-20 text-center">
      <Truck className="mx-auto size-10 text-muted-foreground/30" />
      <p className="mt-4 text-sm font-medium text-muted-foreground">No vehicles found</p>
      <p className="mt-1 text-xs text-muted-foreground/60">
        Check-ins from drivers will appear here automatically
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-500/20 dark:bg-red-500/[0.06]">
      <p className="text-sm font-semibold text-red-600 dark:text-red-400">
        Could not load fleet data
      </p>
      <p className="mt-1 font-mono text-xs text-red-500/70 dark:text-red-400/60">{message}</p>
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

  return (
    <div className="space-y-6 p-6">
      {/* Page title */}
      <div>
        <h2 className="text-xl font-bold text-foreground">Fleet Command</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Real-time status for all vehicles in the fleet
        </p>
      </div>

      {/* Alert banner */}
      {!fetchError && lowSocVehicles.length > 0 && (
        <AlertBanner vehicles={lowSocVehicles} />
      )}

      {/* KPI stats */}
      {!fetchError && fleet.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            value={String(fleet.length)}
            label="Total vans"
            icon={Truck}
          />
          <StatCard
            value={String(readyCount)}
            label="Ready · SoC ≥ 50%"
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            value={String(lowSocVehicles.length)}
            label="Need attention"
            icon={AlertTriangle}
            highlight={lowSocVehicles.length > 0}
          />
          <StatCard
            value={avgSoc !== null ? `${avgSoc}%` : '—'}
            label="Fleet avg SoC"
            icon={Zap}
            accent={avgSoc !== null && avgSoc >= 50 ? 'emerald' : avgSoc !== null ? 'amber' : undefined}
          />
        </div>
      )}

      {/* Fleet grid */}
      {fetchError ? (
        <ErrorState message={fetchError} />
      ) : fleet.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              All vehicles
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {fleet.length}
              </span>
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fleet.map((vehicle) => (
              <VehicleCard key={vehicle.vin} vehicle={vehicle} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
