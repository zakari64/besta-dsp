import { User, Bell, Plug, Shield, ChevronRight } from 'lucide-react';

const SECTIONS = [
  {
    icon: User,
    title: 'Account',
    description: 'Manage your organisation name, timezone, and contact details.',
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    items: ['Organisation profile', 'Timezone & locale', 'Billing & plan'],
  },
  {
    icon: Bell,
    title: 'Notifications',
    description: 'Configure alerts for low SoC, missed check-ins, and maintenance reminders.',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
    items: ['Low battery alerts (< 20%)', 'Missed check-in alerts', 'Maintenance reminders', 'Weekly fleet report'],
  },
  {
    icon: Plug,
    title: 'Integrations',
    description: 'Connect to Amazon Relay, telematics providers, and charging networks.',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
    items: ['Amazon Relay', 'Fleetio telematics', 'ChargePoint / IONITY', 'Webhook endpoints'],
  },
  {
    icon: Shield,
    title: 'Security',
    description: 'Two-factor authentication, session management, and audit log.',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
    items: ['Two-factor authentication', 'Active sessions', 'Audit log', 'Data export (GDPR)'],
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Settings</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Configure your fleet workspace
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {SECTIONS.map(({ icon: Icon, title, description, color, bg, items }) => (
          <div
            key={title}
            className="rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:shadow-md overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-start gap-4 p-5">
              <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`size-5 ${color}`} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
              </div>
            </div>

            {/* Settings list */}
            <div className="border-t border-border">
              {items.map((item) => (
                <button
                  key={item}
                  className="flex w-full items-center justify-between px-5 py-3 text-sm text-foreground transition-colors hover:bg-muted/40"
                >
                  <span>{item}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
