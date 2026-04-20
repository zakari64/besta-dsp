'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw } from 'lucide-react';

interface Props {
  onCapture: (dataUrl: string) => void;
  hint?: string;
}

type CameraState = 'idle' | 'active' | 'captured' | 'error';

// ── Stream acquisition ────────────────────────────────────────────────────────

async function getStream(): Promise<MediaStream> {
  // No ideal/exact constraints — iOS and Android both handle plain facingMode
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
  } catch {
    // Last resort: any camera
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
}

// ── Safe play ────────────────────────────────────────────────────────────────
// iOS play() returns a Promise that rejects if the element isn't ready.
// We resolve on both fulfillment and rejection — the stream is still usable.

function safePlay(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    // Already playing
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

export function CameraCapture({ onCapture, hint }: Props) {
  // videoRef is always mounted so it's never null when we need it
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
    // Stop every track explicitly — iOS holds camera hardware until all tracks are stopped
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) { video.srcObject = null; video.load(); }
  }, []);

  // Called directly from the button's onClick — must stay synchronous up to getUserMedia
  // so iOS considers it a user-gesture-initiated call
  const startCamera = useCallback(async () => {
    stopStream();
    setErrorMsg('');
    setUseCanvasFallback(false);

    let stream: MediaStream;
    try {
      stream = await getStream(); // getUserMedia IS the first await — gesture chain intact
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Camera access denied');
      setState('error');
      return;
    }

    streamRef.current = stream;

    const video = videoRef.current!; // always in DOM — never null
    // Assign srcObject before any state change so iOS has the stream before render
    video.srcObject = stream;

    // Watchdog: if videoWidth stays 0 for 2 s, fall back to canvas mirror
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

  return (
    <div className="space-y-3">
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      {/* Idle tap target */}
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

      {/* Viewfinder — video element always in DOM so ref is never null on iOS */}
      <div className={state === 'active' ? 'space-y-3' : 'hidden'}>
        {/* min-h ensures container never collapses to 0; no overflow:hidden that clips iOS video */}
        <div className="relative min-h-[240px] w-full rounded-xl bg-black" style={{ aspectRatio: '16/9' }}>
          <video
            ref={videoRef}
            className={`h-full w-full rounded-xl object-cover ${useCanvasFallback ? 'invisible absolute inset-0' : ''}`}
            playsInline
            muted
            autoPlay
            // webkit-playsinline must be a real DOM attribute for iOS Safari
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
