'use client';

import { useCallback, useState } from 'react';
import { CameraCapture } from '@/components/camera-capture';
import { VideoRecorder } from '@/components/video-recorder';
import { extractDashboardData, type DashboardReading } from '@/lib/ocr';
import { submitInspection, type SubmitResult } from '@/lib/submit-inspection';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Gauge,
  Loader2,
  QrCode,
  RefreshCcw,
  Truck,
  Zap,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3;
type SubmitPhase = 'idle' | 'uploading' | 'saving' | 'success' | 'error';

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

// ── Step progress dots ────────────────────────────────────────────────────────

function StepDots({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-2">
      {([1, 2, 3] as Step[]).map((s) => (
        <div
          key={s}
          className={[
            'rounded-full transition-all duration-300',
            s === current
              ? 'h-2 w-7 bg-emerald-400'
              : s < current
              ? 'size-2 bg-emerald-400/50'
              : 'size-2 bg-white/20',
          ].join(' ')}
        />
      ))}
    </div>
  );
}

// ── Sync overlay ──────────────────────────────────────────────────────────────

function SyncOverlay({ phase }: { phase: 'uploading' | 'saving' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-black/95 backdrop-blur">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-emerald-500/10 ring-1 ring-emerald-500/30">
        <Loader2 className="size-9 animate-spin text-emerald-400" />
      </div>
      <div className="text-center">
        <p className="text-xl font-black text-white">
          {phase === 'uploading' ? 'Uploading video…' : 'Saving record…'}
        </p>
        <p className="mt-1 text-sm text-white/40">Syncing to depot</p>
      </div>
    </div>
  );
}

// ── Success screen ────────────────────────────────────────────────────────────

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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0a0a0a] p-6">
      <div className="w-full max-w-xs space-y-8 text-center">
        <div className="mx-auto flex size-28 items-center justify-center rounded-full bg-emerald-500/10 ring-2 ring-emerald-500/30 shadow-[0_0_60px_rgba(16,185,129,0.2)]">
          <Truck className="size-12 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white">Bonne route !</h1>
          <p className="mt-2 text-base text-white/40">Inspection synced to depot</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-zinc-900 p-5 text-left">
          <dl className="space-y-3">
            {state.vin && <SummaryRow label="VIN" value={state.vin} />}
            {state.odometer !== null && (
              <SummaryRow label="Odometer" value={`${state.odometer.toLocaleString()} km`} />
            )}
            {state.soc !== null && <SummaryRow label="Battery" value={`${state.soc}%`} />}
            <SummaryRow label="Record" value={result.inspectionId.slice(0, 8) + '…'} />
          </dl>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex w-full items-center justify-center gap-2 rounded-3xl border border-white/10 bg-white/[0.05] py-5 text-base font-bold text-white active:scale-[0.98] transition-transform duration-100"
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <RefreshCcw className="size-5" />
          New Check-In
        </button>
      </div>
    </main>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-xs text-white/40">{label}</dt>
      <dd className="font-mono text-xs font-semibold text-white">{value}</dd>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DriverCheckIn() {
  const [step, setStep] = useState<Step>(1);
  const [state, setState] = useState<CheckInState>(INITIAL_STATE);
  const [ocrPending, setOcrPending] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [editOdometer, setEditOdometer] = useState('');
  const [editSoc, setEditSoc] = useState('');
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const onDashPhotoCapture = useCallback(async (dataUrl: string) => {
    setState((s) => ({ ...s, dashPhotoUrl: dataUrl }));
    setOcrPending(true);
    setOcrError('');
    setStep(3); // advance immediately; step 3 shows spinner while OCR runs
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
        (phase) => setSubmitPhase(phase),
      );
      setSubmitResult(result);
      setSubmitPhase('success');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Upload failed — check your connection and retry',
      );
      setSubmitPhase('error');
    }
  }

  function resetAll() {
    setState(INITIAL_STATE);
    setStep(1);
    setSubmitPhase('idle');
    setSubmitError('');
    setSubmitResult(null);
    setEditOdometer('');
    setEditSoc('');
    setOcrPending(false);
    setOcrError('');
  }

  // ── Derived ──────────────────────────────────────────────────────────────────

  const isSyncing = submitPhase === 'uploading' || submitPhase === 'saving';
  const videoDone = state.videoBlob !== null;

  // Live SoC value for the progress bar (reads from editable string, not committed state)
  const liveSoc = parseInt(editSoc, 10);
  const validSoc = !isNaN(liveSoc) && liveSoc >= 0 && liveSoc <= 100 ? liveSoc : null;

  if (submitPhase === 'success' && submitResult) {
    return <SuccessScreen state={state} result={submitResult} onReset={resetAll} />;
  }

  return (
    <>
      {isSyncing && <SyncOverlay phase={submitPhase as 'uploading' | 'saving'} />}

      <main className="flex min-h-dvh flex-col bg-[#0a0a0a]">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header className="flex items-center justify-between px-5 pb-4 pt-10">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-500/25">
              <Truck className="size-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-base font-black tracking-tight text-white">BESTA Fleet</p>
              <p className="text-[10px] uppercase tracking-widest text-white/30">Pre-departure check-in</p>
            </div>
          </div>
          <StepDots current={step} />
        </header>

        {/* ── Step content ─────────────────────────────────────────────────── */}
        <div className="flex flex-1 flex-col px-5 pb-10 pt-2">

          {/* ── Step 1: VIN scan ────────────────────────────────────────────── */}
          {step === 1 && (
            <div className="flex flex-1 flex-col gap-6">
              <div>
                <p className="text-3xl font-black leading-tight text-white">
                  Identify<br />your van
                </p>
                <p className="mt-2 text-sm text-white/40">
                  Scan the VIN barcode on the door jamb or continue to the next step
                </p>
              </div>

              {/* Big orange scan button */}
              <button
                type="button"
                onClick={() => alert('VIN scanner — coming in next sprint')}
                className="flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600 py-12 text-black shadow-2xl shadow-orange-500/20 active:scale-[0.98] transition-transform duration-100"
                style={{ minHeight: '220px', WebkitTapHighlightColor: 'transparent' }}
              >
                <QrCode className="size-16" />
                <span className="text-2xl font-black tracking-wide">SCAN VIN BARCODE</span>
                <span className="text-sm font-medium opacity-60">Point at the barcode sticker</span>
              </button>

              {/* Continue button */}
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex w-full items-center justify-center gap-2 rounded-3xl border border-white/10 bg-zinc-900 py-5 text-lg font-bold text-white active:scale-[0.98] transition-transform duration-100"
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                Continue
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}

          {/* ── Step 2: Dashboard photo ──────────────────────────────────────── */}
          {step === 2 && (
            <div className="flex flex-1 flex-col gap-5">
              <div>
                <p className="text-3xl font-black leading-tight text-white">
                  Dashboard<br />photo
                </p>
                <p className="mt-2 text-sm text-white/40">
                  Point at the instrument cluster — hold steady before the shutter
                </p>
              </div>

              <CameraCapture fullHeight onCapture={onDashPhotoCapture} />
            </div>
          )}

          {/* ── Step 3: Confirm readings + video ────────────────────────────── */}
          {step === 3 && (
            <div className="flex flex-1 flex-col gap-5">
              <div>
                <p className="text-3xl font-black leading-tight text-white">
                  Confirm<br />readings
                </p>
                <p className="mt-2 text-sm text-white/40">
                  {ocrPending
                    ? 'Reading dashboard…'
                    : 'OCR auto-filled — verify then record your walkaround'}
                </p>
              </div>

              {/* Odometer */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/30">
                  <Gauge className="size-3.5" />
                  Odometer (km)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={editOdometer}
                    onChange={(e) => setEditOdometer(e.target.value)}
                    onBlur={commitOcrEdits}
                    placeholder="e.g. 12 345"
                    className="h-16 w-full rounded-2xl border border-white/10 bg-zinc-900 px-4 text-2xl font-bold text-white placeholder:text-white/15 focus:border-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-colors"
                  />
                  {ocrPending && (
                    <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 size-6 animate-spin text-emerald-400" />
                  )}
                </div>
              </div>

              {/* Battery SoC */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/30">
                  <Zap className="size-3.5" />
                  Battery SoC (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={editSoc}
                    onChange={(e) => setEditSoc(e.target.value)}
                    onBlur={commitOcrEdits}
                    placeholder="e.g. 85"
                    className="h-16 w-full rounded-2xl border border-white/10 bg-zinc-900 px-4 text-2xl font-bold text-white placeholder:text-white/15 focus:border-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-colors"
                  />
                  {ocrPending && (
                    <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 size-6 animate-spin text-emerald-400" />
                  )}
                </div>
                {/* Live SoC progress bar */}
                {validSoc !== null && (
                  <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={[
                        'h-full rounded-full transition-all duration-700',
                        validSoc >= 50
                          ? 'bg-emerald-400'
                          : validSoc >= 20
                          ? 'bg-amber-400'
                          : 'bg-red-400',
                      ].join(' ')}
                      style={{ width: `${validSoc}%` }}
                    />
                  </div>
                )}
              </div>

              {ocrError && (
                <p className="text-sm text-red-400">
                  {ocrError} — enter values manually above
                </p>
              )}

              {/* 360° video */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-widest text-white/30">
                  360° walkaround video
                </p>
                <VideoRecorder onRecorded={onVideoRecorded} />
                {state.videoDurationMs !== null && (
                  <p className="text-xs text-white/30">
                    Recorded {(state.videoDurationMs / 1000).toFixed(1)} s
                  </p>
                )}
              </div>

              {submitPhase === 'error' && (
                <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
                  <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-400" />
                  <p className="text-sm text-red-300">{submitError}</p>
                </div>
              )}

              {/* Confirm & Drive */}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!videoDone || isSyncing}
                className="mt-auto flex w-full items-center justify-center gap-3 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 py-6 text-xl font-black text-black shadow-2xl shadow-emerald-500/30 active:scale-[0.98] transition-transform duration-100 disabled:opacity-40 disabled:active:scale-100"
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {isSyncing ? (
                  <>
                    <Loader2 className="size-6 animate-spin" />
                    Syncing…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-6" />
                    CONFIRM &amp; DRIVE
                  </>
                )}
              </button>
            </div>
          )}

        </div>
      </main>
    </>
  );
}
