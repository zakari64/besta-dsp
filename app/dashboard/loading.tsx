import { Truck } from 'lucide-react';

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
              <Truck className="size-4 text-emerald-400" />
            </div>
            <div>
              <div className="h-3.5 w-36 animate-pulse rounded-md bg-white/10" />
              <div className="mt-1 h-2.5 w-28 animate-pulse rounded-md bg-white/5" />
            </div>
          </div>
          <div className="h-3 w-20 animate-pulse rounded-md bg-white/5" />
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {/* Skeleton stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[72px] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>

        {/* Skeleton vehicle cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
      </div>
    </div>
  );
}
