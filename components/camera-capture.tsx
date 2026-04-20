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
// Older Samsung WebView may not expose navigator.mediaDevices; fall through
// the legacy prefixed APIs before giving up.

type LegacyNav = Navigator & {
  webkitGetUserMedia?: (c: MediaStreamConstraints, ok: (s: MediaStream) => void, err: (e: Error) => void) => void;
  mozGetUserMedia?: (c: MediaStreamConstraints, ok: (s: MediaStream) => void, err: (e: Error) => void) => void;
};

function legacyGetUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
  const nav = navigator as LegacyNav;
  const fn = nav.webkitGetUserMedia ?? nav.mozGetUserMedia;
  if (!fn) return Promise.reject(new Error('getUserMedia not supported'));
  return new Promise((resolve, reject) => fn.call(navigator, constraints, resolve, reject));
}

async function getStream(audio: boolean): Promise<MediaStream> {
  const constraints: MediaStreamConstraints = {
    video: { facingMode: 'environment' },
    audio,
  };

  // Modern API
  if (navigator.mediaDevices?.getUserMedia) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      // Fall through to bare video:true as last resort
      return await navigator.mediaDevices.getUserMedia({ video: true, audio });
    }
  }

  // Legacy prefixed API (old Android WebView / Firefox)
  try {
    return await legacyGetUserMedia(constraints);
  } catch {
    return await legacyGetUserMedia({ video: true, audio });
  }
}

// ── Stream attachment with black-screen watchdog ──────────────────────────────

function attachStream(video: HTMLVideoElement, stream: MediaStream): Promise<void> {
  return new Promise((resolve, reject) => {
    video.srcObject = stream;

    const onMeta = () => {
      video.play().then(resolve).catch(resolve);
    };

    video.onloadedmetadata = onMeta;

    // Watchdog: if videoWidth is still 0 after 2 s, the stream is frozen
    const watchdog = setTimeout(() => {
      if ((video.videoWidth ?? 0) === 0) {
        reject(new Error('BLANK_STREAM'));
      }
    }, 2000);

    // Clear watchdog if metadata arrived in time with a real frame
    video.onplay = () => {
      if ((video.videoWidth ?? 0) > 0) clearTimeout(watchdog);
    };
  });
}

// ── Canvas paint loop (fallback for blank <video> on old WebView) ────────────

function startCanvasMirror(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): () => void {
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelMirrorRef = useRef<(() => void) | null>(null);

  const [state, setState] = useState<CameraState>('idle');
  const [useCanvasFallback, setUseCanvasFallback] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stopStream = useCallback(() => {
    cancelMirrorRef.current?.();
    cancelMirrorRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setErrorMsg('');
    setUseCanvasFallback(false);

    let stream: MediaStream;
    try {
      stream = await getStream(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Camera access denied');
      setState('error');
      return;
    }

    streamRef.current = stream;
    setState('active');

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video) return;

    try {
      await attachStream(video, stream);
      // Video element is live — no canvas needed
    } catch (err) {
      if (err instanceof Error && err.message === 'BLANK_STREAM' && canvas) {
        // Hard reset: re-attach stream directly and mirror to canvas
        video.srcObject = stream;
        void video.play().catch(() => null);
        setUseCanvasFallback(true);
        cancelMirrorRef.current = startCanvasMirror(video, canvas);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Stream failed');
        setState('error');
        stopStream();
      }
    }
  }, [stopStream]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (useCanvasFallback) {
      // Canvas is already painting live frames — just snapshot it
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

      {state === 'active' && (
        <div className="space-y-3">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
            {/* Hidden when canvas fallback is active */}
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${useCanvasFallback ? 'invisible absolute' : ''}`}
              playsInline
              muted
              autoPlay
              {...{ 'webkit-playsinline': 'true' }}
            />
            {/* Canvas fallback — shown only when video element is blank */}
            <canvas
              ref={canvasRef}
              className={`h-full w-full object-cover ${useCanvasFallback ? '' : 'hidden'}`}
            />
          </div>
          <Button onClick={capturePhoto} className="w-full" size="lg">
            <Camera className="mr-2 size-5" />
            Capture photo
          </Button>
        </div>
      )}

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
