export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-6">
      {/* Title skeleton */}
      <div className="space-y-1.5">
        <div className="h-6 w-40 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-64 animate-pulse rounded-lg bg-muted/60" />
      </div>

      {/* KPI skeleton */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-[88px] animate-pulse rounded-2xl border border-border bg-card shadow-sm" />
        ))}
      </div>

      {/* Fleet grid skeleton */}
      <div className="h-4 w-24 animate-pulse rounded-lg bg-muted" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-48 animate-pulse rounded-2xl border border-border bg-card shadow-sm" />
        ))}
      </div>
    </div>
  );
}
