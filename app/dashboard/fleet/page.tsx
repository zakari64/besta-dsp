import { MapPin, Wrench, Route, BarChart3, Construction } from 'lucide-react';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Live Vehicle Tracking',
    description: 'Real-time GPS positions for every van in the fleet, updated every 30 seconds.',
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Wrench,
    title: 'Maintenance Schedule',
    description: 'Proactive service reminders based on odometer milestones and time intervals.',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Route,
    title: 'Route History',
    description: 'Full trip playback and distance breakdown per vehicle per day.',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
  {
    icon: BarChart3,
    title: 'Charging Analytics',
    description: 'SoC trends, charge cycles, and energy consumption per vehicle over time.',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
  },
];

export default function FleetStatusPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Fleet Status</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Advanced tracking and analytics for your vehicles
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400">
          <Construction className="size-3" />
          Coming soon
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, description, color, bg }) => (
          <div
            key={title}
            className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-md"
          >
            <div className={`mb-4 inline-flex size-10 items-center justify-center rounded-xl ${bg}`}>
              <Icon className={`size-5 ${color}`} />
            </div>
            <h3 className="font-semibold text-foreground">{title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
