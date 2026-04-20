'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Circle, Square, Video } from 'lucide-react';

const DURATION_SECS = 30;

function getSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
}

// ── Stream acquisition (mirrors camera-capture logic) ────────────────────────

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

async function getStream(): Promise<MediaStream> {
  const constraints: MediaStreamConstraints = {
    video: { facingMode: 'environment' },
    audio: true,
  };

  if (navigator.mediaDevices?.getUserMedia) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    }
  }

  try {
    return await legacyGetUserMedia(constraints);
  } catch {
    return await legacyGetUserMedia({ video: true, audio: true });
  }
}

// ── Attach with black-screen watchdog ────────────────────────────────────────

function attachStream(video: HTMLVideoElement, stream: MediaStream): Promise<void> {
  return new Promise((resolve, reject) => {
    video.srcObject = stream;

    video.onloadedmetadata = () => {
      video.play().then(resolve).catch(resolve);
    };

    const watchdog = setTimeout(() => {
      if ((video.videoWidth ?? 0) === 0) reject(new Error('BLANK_STREAM'));
    }, 2000);

    video.onplay = () => {
      if ((video.videoWidth ?? 0) > 0) clearTimeout(watchdog);
    };
  });
}

// ── Canvas mirror (fallback for blank <video> on old WebView) ────────────────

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

interface Props {
  onRecorded: (blob: Blob, durationMs: number) => void;
}

type RecorderState = 'idle' | 'recording' | 'done' | 'error';

export function VideoRecorder({ onRecorded }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const cancelMirrorRef = useRef<(() => void) | null>(null);

  const [recState, setRecState] = useState<RecorderState>('idle');
  const [useCanvasFallback, setUseCanvasFallback] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DURATION_SECS);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stopStream = useCallback(() => {
    cancelMirrorRef.current?.();
    cancelMirrorRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finalize = useCallback((chunks: BlobPart[], mimeType: string) => {
    const blob = new Blob(chunks, { type: mimeType });
    const durationMs = Date.now() - startTimeRef.current;
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    setRecState('done');
    onRecorded(blob, durationMs);
  }, [onRecorded]);

  const stopRecording = useCallback(() => {
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    stopStream();
  }, [clearTimer, stopStream]);

  const startRecording = useCallback(async () => {
    stopStream();
    setErrorMsg('');
    setUseCanvasFallback(false);
    chunksRef.current = [];

    let stream: MediaStream;
    try {
      stream = await getStream();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Camera/mic access denied');
      setRecState('error');
      return;
    }

    streamRef.current = stream;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video) {
      try {
        await attachStream(video, stream);
      } catch (err) {
        if (err instanceof Error && err.message === 'BLANK_STREAM' && canvas) {
          video.srcObject = stream;
          void video.play().catch(() => null);
          setUseCanvasFallback(true);
          cancelMirrorRef.current = startCanvasMirror(video, canvas);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Stream failed');
          setRecState('error');
          stopStream();
          return;
        }
      }
    }

    const mimeType = getSupportedMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      finalize(chunksRef.current, recorder.mimeType);
      stopStream();
    };

    recorder.start(250);
    startTimeRef.current = Date.now();
    setSecondsLeft(DURATION_SECS);
    setRecState('recording');

    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearTimer();
          recorder.stop();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, [clearTimer, finalize, stopStream]);

  const reset = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSecondsLeft(DURATION_SECS);
    setUseCanvasFallback(false);
    setRecState('idle');
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      clearTimer();
      stopStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [clearTimer, stopStream, previewUrl]);

  const progressPct = ((DURATION_SECS - secondsLeft) / DURATION_SECS) * 100;

  return (
    <div className="space-y-3">
      {recState === 'idle' && (
        <button
          type="button"
          onClick={startRecording}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-8 text-sm text-muted-foreground transition-colors hover:bg-muted"
        >
          <Video className="size-7" />
          <span>Start 30-second walkaround</span>
        </button>
      )}

      {recState === 'recording' && (
        <div className="space-y-3">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${useCanvasFallback ? 'invisible absolute' : ''}`}
              playsInline
              muted
              autoPlay
              {...{ 'webkit-playsinline': 'true' }}
            />
            <canvas
              ref={canvasRef}
              className={`h-full w-full object-cover ${useCanvasFallback ? '' : 'hidden'}`}
            />
            <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1">
              <Circle className="size-2.5 fill-red-500 text-red-500" />
              <span className="text-xs font-semibold text-white">REC</span>
            </div>
            <div className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
              {secondsLeft}s
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-destructive transition-all duration-1000"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <Button variant="outline" size="sm" onClick={stopRecording} className="w-full">
            <Square className="mr-1.5 size-4 fill-current" />
            Stop early
          </Button>
        </div>
      )}

      {recState === 'done' && previewUrl && (
        <div className="space-y-3">
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <video
              ref={previewRef}
              src={previewUrl}
              className="h-full w-full object-cover"
              controls
              playsInline
              {...{ 'webkit-playsinline': 'true' }}
            />
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Walkaround saved</p>
            <Button variant="outline" size="sm" onClick={reset}>
              Re-record
            </Button>
          </div>
        </div>
      )}

      {recState === 'error' && (
        <div className="space-y-2">
          <p className="text-sm text-destructive">{errorMsg}</p>
          <Button variant="outline" size="sm" onClick={startRecording}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
