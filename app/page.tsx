'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CameraCapture } from '@/components/camera-capture';
import { VideoRecorder } from '@/components/video-recorder';
import { extractDashboardData, type DashboardReading } from '@/lib/ocr';
import { submitInspection, type SubmitResult } from '@/lib/submit-inspection';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCcw,
  Truck,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface CheckInState {
  vin: string | null;
  dashPhotoUrl: string | null;
  odometer: number | null;
  soc: number | null;
  ocrConfidence: number | null;
  videoBlob: Blob | null;
  videoDurationMs: number | null;
}

const INITIAL_STATE: CheckInState = {
  vin: null,
  dashPhotoUrl: null,
  odometer: null,
  soc: null,
  ocrConfidence: null,
  videoBlob: null,
  videoDurationMs: null,
};

type SubmitPhase = 'idle' | 'uploading' | 'saving' | 'success' | 'error';

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeader({ step, title, done }: { step: number; title: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
          done
            ? 'bg-emerald-500 text-black shadow-[0_0_14px_rgb(16_185_129/0.4)]'
            : 'border border-white/10 bg-white/[0.04] text-white/30'
        }`}
      >
        {done ? <CheckCircle2 className="size-4" /> : step}
      </div>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

function SyncOverlay({ phase }: { phase: 'uploading' | 'saving' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-background/95 backdrop-blur-md">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/30">
        <Loader2 className="size-7 animate-spin text-emerald-400" />
      </div>
      <div className="text-center">
        <p className="text-base font-semibold text-foreground">
          {phase === 'uploading' ? 'Uploading video…' : 'Saving record…'}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Syncing to depot</p>
      </div>
    </div>
  );
}

function SuccessScreen({
  state,
  result,
  onReset,
}: {
  state: CheckInState;
  result: SubmitResult;
  onReset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-xs space-y-8 text-center animate-slide-up">
        {/* Emerald icon with glow */}
        <div className="mx-auto flex size-24 items-center justify-center rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/20 shadow-[0_0_48px_rgb(16_185_129/0.15)]">
          <Truck className="size-10 text-emerald-400" />
        </div>

        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Bonne route&nbsp;!</h1>
          <p className="mt-2 text-sm text-muted-foreground">Inspection synced to depot</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 text-left">
          <dl className="space-y-2.5">
            {state.vin && <Row label="VIN" value={state.vin} mono />}
            {state.odometer !== null && (
              <Row label="Odometer" value={`${state.odometer.toLocaleString()} km`} />
            )}
            {state.soc !== null && <Row label="Battery SoC" value={`${state.soc}%`} />}
            <Row label="Record ID" value={result.inspectionId.slice(0, 8) + '…'} mono />
          </dl>
        </div>

        <Button
          onClick={onReset}
          variant="outline"
          className="w-full h-12 border-white/10 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
          size="lg"
        >
          <RefreshCcw className="mr-2 size-4" />
          New Check‑In
        </Button>
      </div>
    </main>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`text-right text-xs font-medium text-foreground ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DriverCheckIn() {
  const [state, setState] = useState<CheckInState>(INITIAL_STATE);
  const [ocrPending, setOcrPending] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [editOdometer, setEditOdometer] = useState('');
  const [editSoc, setEditSoc] = useState('');
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function onScanVin() {
    alert('Scan VIN — camera scanner coming next sprint');
  }

  const onDashPhotoCapture = useCallback(async (dataUrl: string) => {
    setState((s) => ({ ...s, dashPhotoUrl: dataUrl }));
    setOcrPending(true);
    setOcrError('');
    try {
      const reading: DashboardReading = await extractDashboardData(dataUrl);
      setState((s) => ({
        ...s,
        odometer: reading.odometer,
        soc: reading.soc,
        ocrConfidence: reading.confidence,
      }));
      setEditOdometer(reading.odometer?.toString() ?? '');
      setEditSoc(reading.soc?.toString() ?? '');
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'OCR failed');
    } finally {
      setOcrPending(false);
    }
  }, []);

  const onVideoRecorded = useCallback((blob: Blob, durationMs: number) => {
    setState((s) => ({ ...s, videoBlob: blob, videoDurationMs: durationMs }));
  }, []);

  function commitOcrEdits() {
    const km = parseFloat(editOdometer);
    const pct = parseInt(editSoc, 10);
    setState((s) => ({
      ...s,
      odometer: isNaN(km) ? null : km,
      soc: isNaN(pct) || pct < 0 || pct > 100 ? null : pct,
    }));
  }

  async function handleSubmit() {
    if (!state.videoBlob) return;
    setSubmitError('');
    setSubmitPhase('uploading');
    try {
      const result = await submitInspection(
        { vin: state.vin, odometer: state.odometer, soc: state.soc, videoBlob: state.videoBlob },
        (phase) => setSubmitPhase(phase)
      );
      setSubmitResult(result);
      setSubmitPhase('success');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Upload failed — check your connection and try again'
      );
      setSubmitPhase('error');
    }
  }

  function resetAll() {
    setState(INITIAL_STATE);
    setSubmitPhase('idle');
    setSubmitError('');
    setSubmitResult(null);
    setEditOdometer('');
    setEditSoc('');
    setOcrPending(false);
    setOcrError('');
  }

  // ── Derived ──────────────────────────────────────────────────────────────────

  const vinDone = state.vin !== null;
  const dashDone = state.odometer !== null || state.soc !== null;
  const videoDone = state.videoBlob !== null;
  const readyToSubmit = dashDone && videoDone;
  const isSyncing = submitPhase === 'uploading' || submitPhase === 'saving';

  if (submitPhase === 'success' && submitResult) {
    return <SuccessScreen state={state} result={submitResult} onReset={resetAll} />;
  }

  return (
    <>
      {isSyncing && <SyncOverlay phase={submitPhase as 'uploading' | 'saving'} />}

      <main className="min-h-screen bg-background p-4 pb-16">
        <div className="mx-auto max-w-md space-y-4">

          {/* ── Header ──────────────────────────────────────────────────────── */}
          <header className="flex items-center gap-3 pb-2 pt-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
              <Truck className="size-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-foreground">BESTA Fleet</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Chain of Custody · Pre-departure
              </p>
            </div>
          </header>

          {/* ── Step 1: VIN ─────────────────────────────────────────────────── */}
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5 animate-fade-in">
            <SectionHeader step={1} title="Vehicle VIN" done={vinDone} />
            <Button
              onClick={onScanVin}
              className="h-11 w-full border-emerald-500/25 bg-emerald-500/[0.06] text-emerald-400 hover:bg-emerald-500/[0.12] hover:border-emerald-500/40"
              variant="outline"
            >
              <QrCode className="mr-2 size-4" />
              Scan VIN barcode
            </Button>
            {state.vin && (
              <p className="rounded-xl border border-border bg-muted/40 px-3 py-2 font-mono text-xs text-foreground">
                {state.vin}
              </p>
            )}
          </section>

          {/* ── Step 2: Dashboard photo + OCR ───────────────────────────────── */}
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5 animate-fade-in">
            <SectionHeader step={2} title="Dashboard photo" done={dashDone} />

            <CameraCapture
              onCapture={onDashPhotoCapture}
              hint="Point at the odometer and battery % — hold steady before capturing."
            />

            {ocrPending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-emerald-500" />
                Reading dashboard…
              </div>
            )}

            {ocrError && <p className="text-sm text-destructive">{ocrError}</p>}

            {!ocrPending && state.dashPhotoUrl && (
              <div className="space-y-3 animate-slide-up">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Odometer (km)
                    </span>
                    <input
                      type="number"
                      value={editOdometer}
                      onChange={(e) => setEditOdometer(e.target.value)}
                      onBlur={commitOcrEdits}
                      placeholder="e.g. 12345"
                      className="h-10 w-full rounded-xl border border-border bg-white/[0.04] px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-colors"
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Battery SoC (%)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editSoc}
                      onChange={(e) => setEditSoc(e.target.value)}
                      onBlur={commitOcrEdits}
                      placeholder="e.g. 85"
                      className="h-10 w-full rounded-xl border border-border bg-white/[0.04] px-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-colors"
                    />
                  </label>
                </div>
                {state.ocrConfidence !== null && (
                  <p className="text-xs text-muted-foreground">
                    OCR confidence: {state.ocrConfidence}% — verify values above
                  </p>
                )}
              </div>
            )}
          </section>

          {/* ── Step 3: 360° video ──────────────────────────────────────────── */}
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5 animate-fade-in">
            <SectionHeader step={3} title="360° walkaround video" done={videoDone} />
            <p className="text-xs text-muted-foreground">
              Walk all four sides — auto-stops after 30 s.
            </p>
            <VideoRecorder onRecorded={onVideoRecorded} />
            {state.videoDurationMs && (
              <p className="text-xs text-muted-foreground">
                Recorded {(state.videoDurationMs / 1000).toFixed(1)} s
              </p>
            )}
          </section>

          {/* ── Summary + submit ─────────────────────────────────────────────── */}
          {readyToSubmit && (
            <section className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-5 animate-slide-up">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Ready to sync
              </p>

              <dl className="space-y-2">
                {state.vin && <Row label="VIN" value={state.vin} mono />}
                {state.odometer !== null && (
                  <Row label="Odometer" value={`${state.odometer.toLocaleString()} km`} />
                )}
                {state.soc !== null && <Row label="Battery SoC" value={`${state.soc}%`} />}
                {state.videoBlob && (
                  <Row
                    label="Video"
                    value={`${(state.videoBlob.size / 1024 / 1024).toFixed(1)} MB`}
                  />
                )}
              </dl>

              {submitPhase === 'error' && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <p className="text-xs text-destructive">{submitError}</p>
                </div>
              )}

              <Button
                className="h-12 w-full rounded-xl bg-emerald-500 text-sm font-semibold text-black shadow-[0_0_24px_rgb(16_185_129/0.25)] transition-all hover:bg-emerald-400 hover:shadow-[0_0_32px_rgb(16_185_129/0.35)] active:bg-emerald-600 disabled:opacity-50"
                size="lg"
                onClick={handleSubmit}
                disabled={isSyncing}
              >
                {submitPhase === 'error' ? (
                  <>
                    <RefreshCcw className="mr-2 size-4" />
                    Retry upload
                  </>
                ) : (
                  'Save & sync to depot'
                )}
              </Button>
            </section>
          )}

        </div>
      </main>
    </>
  );
}
