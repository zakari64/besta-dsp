import { supabaseAdmin } from '@/lib/supabase/server';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface VehicleStatus {
  vin: string;
  socVal: number | null;
  odometerVal: number | null;
  lastCheckedAt: string | null;
}

export type SocTier = 'good' | 'warn' | 'critical' | 'unknown';

// Static class strings — must be literal so Tailwind doesn't purge them
export const SOC_CONFIG = {
  good: {
    tier: 'good' as SocTier,
    label: 'READY',
    bar: 'bg-emerald-500',
    band: 'bg-emerald-500',
    text: 'text-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    alert: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  },
  warn: {
    tier: 'warn' as SocTier,
    label: 'CHECK',
    bar: 'bg-amber-500',
    band: 'bg-amber-500',
    text: 'text-amber-400',
    badge: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    alert: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  },
  critical: {
    tier: 'critical' as SocTier,
    label: 'CRITICAL',
    bar: 'bg-red-500',
    band: 'bg-red-500',
    text: 'text-red-400',
    badge: 'bg-red-500/15 text-red-400 ring-red-500/30',
    alert: 'border-red-500/30 bg-red-500/10 text-red-400',
  },
  unknown: {
    tier: 'unknown' as SocTier,
    label: 'NO DATA',
    bar: 'bg-slate-600',
    band: 'bg-slate-700',
    text: 'text-slate-500',
    badge: 'bg-slate-700 text-slate-500 ring-slate-700',
    alert: 'border-slate-700 bg-slate-800 text-slate-400',
  },
} as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getSocTier(soc: number | null): SocTier {
  if (soc === null) return 'unknown';
  if (soc > 80) return 'good';
  if (soc >= 20) return 'warn';
  return 'critical';
}

export function getSocConfig(soc: number | null) {
  return SOC_CONFIG[getSocTier(soc)];
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Never';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Data fetching ─────────────────────────────────────────────────────────────

export async function getFleetStatus(): Promise<VehicleStatus[]> {
  // vehicles is the canonical fleet roster — fetch both id (FK) and vin (display)
  const { data: vehicles, error: vehiclesErr } = await supabaseAdmin
    .from('vehicles')
    .select('id, vin')
    .order('vin');

  if (vehiclesErr) throw new Error(`Fleet data unavailable: ${vehiclesErr.message}`);
  if (!vehicles?.length) return [];

  const vehicleIds = vehicles.map((v) => v.id as string);

  // Fetch inspections joined via vehicle_id, newest first
  const { data: inspections, error: inspErr } = await supabaseAdmin
    .from('inspections')
    .select('vehicle_id, soc_val, odometer_val, timestamp')
    .in('vehicle_id', vehicleIds)
    .order('timestamp', { ascending: false });

  if (inspErr) throw new Error(`Inspection data unavailable: ${inspErr.message}`);

  // First occurrence per vehicle_id = the most recent inspection
  const latestByVehicleId = new Map<
    string,
    { soc_val: number | null; odometer_val: number | null; timestamp: string }
  >();
  for (const row of inspections ?? []) {
    if (row.vehicle_id && !latestByVehicleId.has(row.vehicle_id)) {
      latestByVehicleId.set(row.vehicle_id, {
        soc_val: row.soc_val ?? null,
        odometer_val: row.odometer_val ?? null,
        timestamp: row.timestamp,
      });
    }
  }

  // LEFT JOIN: every vehicle appears, inspection data may be null
  return vehicles.map((v) => {
    const i = latestByVehicleId.get(v.id as string);
    return {
      vin: v.vin as string,
      socVal: i?.soc_val ?? null,
      odometerVal: i?.odometer_val ?? null,
      lastCheckedAt: i?.timestamp ?? null,
    };
  });
}
