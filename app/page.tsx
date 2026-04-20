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

function SectionHeader({
  step,
  title,
  done,
}: {
  step: number;
  title: string;
  done: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
          done
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
        }`}
      >
        {done ? <CheckCircle2 className="size-4" /> : step}
      </div>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

// Full-screen overlay shown during both upload phases
function SyncOverlay({ phase }: { phase: 'uploading' | 'saving' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background/90 backdrop-blur-sm">
      <Loader2 className="size-10 animate-spin text-primary" />
      <div className="text-center">
        <p className="text-base font-semibold text-foreground">
          {phase === 'uploading' ? 'Uploading video…' : 'Saving record…'}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">Syncing to depot</p>
      </div>
    </div>
  );
}

// Full-screen success view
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
      <div className="w-full max-w-xs space-y-6 text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10">
          <Truck className="size-9 text-primary" />
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Bonne route&nbsp;!
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Inspection saved to depot
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 text-left">
          <dl className="space-y-2">
            {state.vin && (
              <Row label="VIN" value={state.vin} mono />
            )}
            {state.odometer !== null && (
              <Row label="Odometer" value={`${state.odometer.toLocaleString()} km`} />
            )}
            {state.soc !== null && (
              <Row label="Battery SoC" value={`${state.soc}%`} />
            )}
            <Row
              label="Record ID"
              value={result.inspectionId.slice(0, 8) + '…'}
              mono
            />
          </dl>
        </div>

        <Button className="w-full" size="lg" onClick={onReset}>
          <RefreshCcw className="mr-2 size-4" />
          New Check‑In
        </Button>
      </div>
    </main>
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={`text-right text-xs font-medium text-foreground ${mono ? 'font-mono' : ''}`}
      >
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

  // Editable OCR fields — driver can correct mis-reads before upload
  const [editOdometer, setEditOdometer] = useState('');
  const [editSoc, setEditSoc] = useState('');

  // Submit state machine
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function onScanVin() {
    // TODO: integrate @zxing/browser or native BarcodeDetector API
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
        {
          vin: state.vin,
          odometer: state.odometer,
          soc: state.soc,
          videoBlob: state.videoBlob,
        },
        (phase) => setSubmitPhase(phase)
      );
      setSubmitResult(result);
      setSubmitPhase('success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Upload failed — check your connection and try again';
      setSubmitError(msg);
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

  // ── Render ───────────────────────────────────────────────────────────────────

  // Success screen replaces the entire page
  if (submitPhase === 'success' && submitResult) {
    return (
      <SuccessScreen state={state} result={submitResult} onReset={resetAll} />
    );
  }

  return (
    <>
      {/* Sync overlay blocks interaction during upload */}
      {isSyncing && <SyncOverlay phase={submitPhase as 'uploading' | 'saving'} />}

      <main className="min-h-screen bg-background p-4 pb-12">
        <div className="mx-auto max-w-md space-y-5">

          {/* Header */}
          <div className="space-y-0.5 pt-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Driver Check‑In
            </h1>
            <p className="text-sm text-muted-foreground">
              Chain of custody — pre-departure
            </p>
          </div>

          {/* ── Step 1: VIN ──────────────────────────────────────────────── */}
          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <SectionHeader step={1} title="Vehicle VIN" done={vinDone} />
            <Button onClick={onScanVin} className="w-full" variant="outline">
              <QrCode className="mr-2 size-4" />
              Scan VIN barcode
            </Button>
            {state.vin && (
              <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs text-foreground">
                {state.vin}
              </p>
            )}
          </section>

          {/* ── Step 2: Dashboard + OCR ───────────────────────────────────── */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-4">
            <SectionHeader step={2} title="Dashboard photo" done={dashDone} />

            <CameraCapture
              onCapture={onDashPhotoCapture}
              hint="Point at the odometer and battery % — hold steady for 2 s before capturing."
            />

            {ocrPending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Reading dashboard…
              </div>
            )}

            {ocrError && (
              <p className="text-sm text-destructive">{ocrError}</p>
            )}

            {!ocrPending && state.dashPhotoUrl && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Odometer (km)
                    </span>
                    <input
                      type="number"
                      value={editOdometer}
                      onChange={(e) => setEditOdometer(e.target.value)}
                      onBlur={commitOcrEdits}
                      placeholder="e.g. 12345"
                      className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">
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
                      className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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

          {/* ── Step 3: Walkaround video ──────────────────────────────────── */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-4">
            <SectionHeader step={3} title="360° walkaround video" done={videoDone} />
            <p className="text-xs text-muted-foreground">
              Walk around all four sides — auto-stops after 30 s.
            </p>
            <VideoRecorder onRecorded={onVideoRecorded} />
            {state.videoDurationMs && (
              <p className="text-xs text-muted-foreground">
                Recorded {(state.videoDurationMs / 1000).toFixed(1)} s
              </p>
            )}
          </section>

          {/* ── Summary + submit ──────────────────────────────────────────── */}
          {readyToSubmit && (
            <section className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-primary">Ready to submit</p>

              <dl className="space-y-1.5">
                {state.vin && <Row label="VIN" value={state.vin} mono />}
                {state.odometer !== null && (
                  <Row
                    label="Odometer"
                    value={`${state.odometer.toLocaleString()} km`}
                  />
                )}
                {state.soc !== null && (
                  <Row label="Battery SoC" value={`${state.soc}%`} />
                )}
                {state.videoBlob && (
                  <Row
                    label="Video"
                    value={`${(state.videoBlob.size / 1024 / 1024).toFixed(1)} MB`}
                  />
                )}
              </dl>

              {/* Error banner */}
              {submitPhase === 'error' && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <p className="text-xs text-destructive">{submitError}</p>
                </div>
              )}

              <Button
                className="w-full"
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
