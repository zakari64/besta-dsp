# Phase 1 — Chain of Custody MVP: Setup notes & files

Summary
- Initialize shadcn/ui with the default style and the Slate color theme (instructions below).
- Add Supabase utility helpers: lib/supabase/client.ts and lib/supabase/server.ts.
- Add a mobile-first DriverCheckIn UI at app/page.tsx with a "Scan VIN" button and a video-upload placeholder.
- Environment variables required are listed at the end.

Commands (run in repo root)
- Install core deps (pick your package manager):
    - npm:
        - npm install @supabase/supabase-js
        - npm install -D shadcn-ui
    - pnpm:
        - pnpm add @supabase/supabase-js
        - pnpm add -D shadcn-ui
- Initialize shadcn/ui (CLI will prompt):
    - npx shadcn-ui@latest init
    - When prompted choose the default style and select the "slate" color theme.
- Ensure Tailwind is configured for the Next.js App Router (if not already):
    - npx tailwindcss init -p
    - Add app/**/*.{js,ts,jsx,tsx} etc. to content and enable the Slate colors via Tailwind's color palette (shadcn init helps with this).

Files to add

1) lib/supabase/client.ts
```ts
// lib/supabase/client.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!supabaseUrl || !supabaseAnonKey) {
    // Fail fast in dev if env missing
    console.warn('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

2) lib/supabase/server.ts
```ts
// lib/supabase/server.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL ?? '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

if (!supabaseUrl || !supabaseServiceRoleKey) {
    console.warn('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (server-only)');
}

// Server-side supabase client (use only in server code)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
```

3) app/page.tsx (mobile-first DriverCheckIn)
```tsx
// app/page.tsx
'use client';
import React, { useRef, useState } from 'react';

export default function DriverCheckIn() {
    const [video, setVideo] = useState<File | null>(null);
    const fileRef = useRef<HTMLInputElement | null>(null);

    function onChooseVideo() {
        fileRef.current?.click();
    }

    function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        setVideo(e.target.files?.[0] ?? null);
    }

    function onScanVin() {
        // TODO: wire up a mobile scanner (camera / QR / ML) — placeholder for now
        alert('Scan VIN: placeholder (implement camera scanner)');
    }

    return (
        <main className="min-h-screen bg-slate-50 p-4">
            <div className="max-w-md mx-auto">
                <h1 className="text-2xl font-semibold mb-4 text-slate-900">Driver Check‑In</h1>

                <div className="space-y-4">
                    <button
                        onClick={onScanVin}
                        className="w-full bg-slate-800 text-white py-3 rounded-md shadow-sm"
                        aria-label="Scan VIN"
                    >
                        Scan VIN
                    </button>

                    <section className="border-2 border-dashed border-slate-200 rounded-md p-4 flex flex-col items-center">
                        <p className="text-sm text-slate-600 mb-3 text-center">
                            Upload a short vehicle video (optional)
                        </p>

                        <button
                            type="button"
                            onClick={onChooseVideo}
                            className="bg-white border border-slate-300 px-4 py-2 rounded-md text-slate-800"
                        >
                            Choose video
                        </button>

                        <input
                            ref={fileRef}
                            type="file"
                            accept="video/*"
                            capture="environment"
                            className="hidden"
                            onChange={onFileChange}
                        />

                        {video ? (
                            <p className="mt-3 text-sm text-slate-700 truncate w-full text-center">{video.name}</p>
                        ) : (
                            <p className="mt-3 text-sm text-slate-500 text-center">No video selected</p>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
```

Notes and verification
- After adding files:
    - Start dev server: npm run dev (or pnpm dev).
    - Visit / (root) — you should see the Driver Check‑In UI with the Scan VIN button and the video upload placeholder.
    - Clicking Choose video opens mobile camera / file picker (browser-dependent).
    - Scan VIN currently a placeholder; plan to integrate a camera-based barcode/ML VIN scanner (e.g., use @zxing/library or native WebCodeScanner, or a custom ML model) as the next step.

Environment variables (.env.local)
- NEXT_PUBLIC_SUPABASE_URL — Supabase project URL (public)
- NEXT_PUBLIC_SUPABASE_ANON_KEY — Supabase anon/public key (client)
- SUPABASE_URL — same as NEXT_PUBLIC_SUPABASE_URL (used by server client)
- SUPABASE_SERVICE_ROLE_KEY — Supabase Service Role key (server only, keep secret)

Optional (depending on auth technique)
- NEXTAUTH_URL, NEXTAUTH_SECRET — if using NextAuth
- DATABASE_URL — if you use additional DBs

Next suggestions
- Run npx shadcn-ui@latest init and choose Slate to scaffold components and theme.
- Wire up VIN scanner integration and a minimal upload flow to Supabase Storage (use supabaseAdmin or signed upload from client).
- Add TypeScript types for your Supabase schema if desired.

If you want, I can:
- Provide shadcn initialization flags / exact Tailwind additions (tailwind.config.js snippet)
- Implement a simple client-side camera-based VIN scanner prototype
- Add Supabase Storage upload handler and an example server upload API endpoint

Which of those should I do next?