import { Truck } from 'lucide-react';

export default function DashboardLoading() {
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <Truck className="size-5 text-primary" />
            <h1 className="text-base font-semibold tracking-tight">
              Fleet Command Center
            </h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Skeleton stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card ring-1 ring-foreground/10" />
          ))}
        </div>

        {/* Skeleton cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-card ring-1 ring-foreground/10" />
          ))}
        </div>
      </div>
    </div>
  );
}
