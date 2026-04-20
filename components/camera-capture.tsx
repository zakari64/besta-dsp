'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw } from 'lucide-react';

interface Props {
  onCapture: (dataUrl: string) => void;
  hint?: string;
  fullHeight?: boolean;
}

type CameraState = 'idle' | 'active' | 'captured' | 'error';

// ── Stream acquisition ────────────────────────────────────────────────────────

async function getStream(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
  } catch {
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
}

// ── Safe play ────────────────────────────────────────────────────────────────

function safePlay(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    if (!video.paused) { resolve(); return; }
    const onPlay = () => { video.removeEventListener('playing', onPlay); resolve(); };
    video.addEventListener('playing', onPlay);
    const result = video.play();
    if (result instanceof Promise) result.catch(() => resolve());
  });
}

// ── Canvas mirror (black-screen fallback) ────────────────────────────────────

function startCanvasMirror(video: HTMLVideoElement, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  let rafId: number;
  const paint = () => {
    if (video.readyState >= 2 && ctx) {
      canvas.width = video.videoWidth || canvas.offsetWidth;
      canvas.height = video.videoHeight || canvas.offsetHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }
    rafId = requestAnimationFrame(paint);
  };
  rafId = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(rafId);
}

// ── Component ────────────────────────────────────────────────────────────────

export function CameraCapture({ onCapture, hint, fullHeight = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelMirrorRef = useRef<(() => void) | null>(null);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState<CameraState>('idle');
  const [useCanvasFallback, setUseCanvasFallback] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stopStream = useCallback(() => {
    if (watchdogRef.current) { clearTimeout(watchdogRef.current); watchdogRef.current = null; }
    cancelMirrorRef.current?.();
    cancelMirrorRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) { video.srcObject = null; video.load(); }
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setErrorMsg('');
    setUseCanvasFallback(false);

    let stream: MediaStream;
    try {
      stream = await getStream();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Camera access denied');
      setState('error');
      return;
    }

    streamRef.current = stream;
    const video = videoRef.current!;
    video.srcObject = stream;

    watchdogRef.current = setTimeout(() => {
      if ((video.videoWidth ?? 0) === 0 && canvasRef.current) {
        setUseCanvasFallback(true);
        cancelMirrorRef.current = startCanvasMirror(video, canvasRef.current);
      }
    }, 2000);

    video.onloadedmetadata = () => {
      if (watchdogRef.current && (video.videoWidth ?? 0) > 0) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      void safePlay(video);
    };

    setState('active');
  }, [stopStream]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (useCanvasFallback) {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      setCapturedUrl(dataUrl);
      setState('captured');
      stopStream();
      onCapture(dataUrl);
      return;
    }

    if (!video) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedUrl(dataUrl);
    setState('captured');
    stopStream();
    onCapture(dataUrl);
  }, [onCapture, stopStream, useCanvasFallback]);

  const retake = useCallback(() => {
    setCapturedUrl(null);
    setUseCanvasFallback(false);
    setState('idle');
  }, []);

  useEffect(() => () => stopStream(), [stopStream]);

  // ── Full-height variant (Step 2 wizard) ───────────────────────────────────

  if (fullHeight) {
    return (
      <div className="w-full">
        {/* Idle: big orange tap target */}
        {state === 'idle' && (
          <button
            type="button"
            onClick={startCamera}
            className="flex h-[52dvh] w-full flex-col items-center justify-center gap-5 rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600 text-black shadow-2xl shadow-orange-500/20 active:scale-[0.98] transition-transform duration-100"
            style={{ minHeight: '220px', WebkitTapHighlightColor: 'transparent' }}
          >
            <Camera className="size-16" />
            <span className="text-2xl font-black tracking-wide">OPEN CAMERA</span>
            <span className="text-sm font-medium opacity-60">Hold steady · point at dashboard</span>
          </button>
        )}

        {/* Viewfinder — video always in DOM so videoRef is never null on iOS */}
        {/* No overflow-hidden on container; border-radius applied to video itself */}
        <div
          className={`relative w-full rounded-3xl bg-black${state === 'active' ? ' h-[52dvh]' : ' hidden'}`}
          style={state === 'active' ? { minHeight: '220px' } : undefined}
        >
          <video
            ref={videoRef}
            className={`absolute inset-0 h-full w-full rounded-3xl object-cover${useCanvasFallback ? ' invisible' : ''}`}
            playsInline
            muted
            autoPlay
            {...({ 'webkit-playsinline': '' } as Record<string, string>)}
          />
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 h-full w-full rounded-3xl object-cover${useCanvasFallback ? '' : ' hidden'}`}
          />
          {/* iOS-style shutter button overlay */}
          <div className="absolute bottom-5 left-0 right-0 flex justify-center">
            <button
              type="button"
              onClick={capturePhoto}
              className="flex size-[72px] items-center justify-center rounded-full border-4 border-white bg-transparent active:scale-90 transition-transform duration-100"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <div className="size-14 rounded-full bg-white" />
            </button>
          </div>
        </div>

        {/* Captured preview */}
        {state === 'captured' && capturedUrl && (
          <div className="relative w-full overflow-hidden rounded-3xl" style={{ height: '52dvh', minHeight: '220px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capturedUrl} alt="Dashboard photo" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={retake}
              className="absolute right-3 top-3 rounded-full bg-black/60 p-2.5 active:scale-90 transition-transform"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <RotateCcw className="size-5 text-white" />
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="space-y-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
            <p className="text-sm text-red-400">{errorMsg}</p>
            <button
              type="button"
              onClick={startCamera}
              className="text-sm font-semibold text-orange-400 underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── Standard variant ──────────────────────────────────────────────────────

  return (
    <div className="space-y-3">
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      {state === 'idle' && (
        <button
          type="button"
          onClick={startCamera}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-8 text-sm text-muted-foreground transition-colors hover:bg-muted"
        >
          <Camera className="size-7" />
          <span>Tap to open camera</span>
        </button>
      )}

      {/* Viewfinder — video always in DOM */}
      <div className={state === 'active' ? 'space-y-3' : 'hidden'}>
        <div className="relative min-h-[240px] w-full rounded-xl bg-black" style={{ aspectRatio: '16/9' }}>
          <video
            ref={videoRef}
            className={`h-full w-full rounded-xl object-cover ${useCanvasFallback ? 'invisible absolute inset-0' : ''}`}
            playsInline
            muted
            autoPlay
            {...({ 'webkit-playsinline': '' } as Record<string, string>)}
          />
          <canvas
            ref={canvasRef}
            className={`h-full w-full rounded-xl object-cover ${useCanvasFallback ? '' : 'hidden'}`}
          />
        </div>
        <Button onClick={capturePhoto} className="w-full" size="lg">
          <Camera className="mr-2 size-5" />
          Capture photo
        </Button>
      </div>

      {state === 'captured' && capturedUrl && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capturedUrl} alt="Captured dashboard" className="w-full object-cover" />
          </div>
          <Button variant="outline" size="sm" onClick={retake}>
            <RotateCcw className="mr-1.5 size-4" />
            Retake
          </Button>
        </div>
      )}

      {state === 'error' && (
        <div className="space-y-2">
          <p className="text-sm text-destructive">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={startCamera}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
