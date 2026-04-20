'use client';

import { useTheme } from 'next-themes';
import { Bell, Menu, Moon, Search, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  onMenuClick: () => void;
}

export function TopNav({ onMenuClick }: Props) {
  // resolvedTheme is always 'light' or 'dark' — never undefined or 'system'
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === 'dark';

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      {/* Mobile hamburger */}
      <button
        onClick={onMenuClick}
        className="flex size-9 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-muted lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      {/* Search bar */}
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Search VIN…"
          className={cn(
            'h-9 w-full rounded-xl border border-border bg-muted/40 pl-9 pr-4 text-sm text-foreground',
            'placeholder:text-muted-foreground/60',
            'focus:border-emerald-500/40 focus:bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/15',
            'transition-all duration-200'
          )}
        />
      </div>

      {/* Right actions */}
      <div className="ml-auto flex items-center gap-1.5">
        {/* Notification bell */}
        <button className="relative flex size-9 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-muted">
          <Bell className="size-4" />
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-emerald-500" />
        </button>

        {/* Dark / Light toggle — border ensures visibility in both modes */}
        <button
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className={cn(
            'flex size-9 items-center justify-center rounded-xl border border-border',
            'bg-muted/30 text-foreground shadow-sm',
            'transition-all duration-200 hover:bg-muted',
          )}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {mounted ? (
            isDark
              ? <Sun className="size-4 text-amber-500" />
              : <Moon className="size-4 text-indigo-500" />
          ) : (
            <span className="size-4" />
          )}
        </button>
      </div>
    </header>
  );
}
