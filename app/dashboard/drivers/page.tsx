import { UserPlus, Construction } from 'lucide-react';

const MOCK_DRIVERS = [
  { initials: 'KM', name: 'Karim Mansouri',   id: 'DRV-001', van: 'VAN-A12', status: 'On route',   statusColor: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  { initials: 'SB', name: 'Sofia Benali',     id: 'DRV-002', van: 'VAN-B07', status: 'Checked in', statusColor: 'text-blue-600 dark:text-blue-400',   dot: 'bg-blue-500' },
  { initials: 'RA', name: 'Rachid Aouad',     id: 'DRV-003', van: 'VAN-C03', status: 'Off duty',   statusColor: 'text-muted-foreground',               dot: 'bg-muted-foreground' },
  { initials: 'LN', name: 'Leila Ndiaye',     id: 'DRV-004', van: 'VAN-D15', status: 'On route',   statusColor: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  { initials: 'YO', name: 'Youssef Ouhbi',    id: 'DRV-005', van: 'VAN-E09', status: 'Charging',   statusColor: 'text-amber-600 dark:text-amber-400',  dot: 'bg-amber-500' },
  { initials: 'MB', name: 'Malika Boussaid',  id: 'DRV-006', van: 'VAN-F22', status: 'Off duty',   statusColor: 'text-muted-foreground',               dot: 'bg-muted-foreground' },
];

export default function DriversPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Drivers</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage driver assignments and track activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400">
            <Construction className="size-3" />
            Coming soon
          </span>
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted">
            <UserPlus className="size-4 text-emerald-500" />
            Add driver
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {MOCK_DRIVERS.length} drivers
          </p>
        </div>
        <div className="divide-y divide-border">
          {MOCK_DRIVERS.map((d) => (
            <div
              key={d.id}
              className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/30"
            >
              {/* Avatar */}
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-bold text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                {d.initials}
              </div>

              {/* Name + ID */}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{d.name}</p>
                <p className="text-xs text-muted-foreground">{d.id}</p>
              </div>

              {/* Assigned van */}
              <div className="hidden sm:block">
                <p className="text-xs text-muted-foreground">Assigned van</p>
                <p className="font-mono text-xs font-semibold text-foreground">{d.van}</p>
              </div>

              {/* Status */}
              <div className="flex items-center gap-1.5">
                <span className={`size-1.5 rounded-full ${d.dot}`} />
                <span className={`text-xs font-medium ${d.statusColor}`}>{d.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
