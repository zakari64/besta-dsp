'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw } from 'lucide-react';

interface Props {
  onCapture: (dataUrl: string) => void;
  hint?: string;
}

type CameraState = 'idle' | 'active' | 'captured' | 'error';

async function getRearStream(width: number, height: number): Promise<MediaStream> {
  // Try exact rear-facing first (Android); fall back for iOS/desktop
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { exact: 'environment' }, width: { ideal: width }, height: { ideal: height } },
      audio: false,
    });
  } catch {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: width }, height: { ideal: height } },
      audio: false,
    });
  }
}

function attachStream(video: HTMLVideoElement, stream: MediaStream): Promise<void> {
  return new Promise((resolve) => {
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play().then(resolve).catch(resolve);
    };
  });
}

export function CameraCapture({ onCapture, hint }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>('idle');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setErrorMsg('');
    try {
      const stream = await getRearStream(1920, 1080);
      streamRef.current = stream;
      if (videoRef.current) await attachStream(videoRef.current, stream);
      setState('active');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Camera access denied');
      setState('error');
    }
  }, [stopStream]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedUrl(dataUrl);
    setState('captured');
    stopStream();
    onCapture(dataUrl);
  }, [onCapture, stopStream]);

  const retake = useCallback(() => {
    setCapturedUrl(null);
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
          {/* aspect-video prevents the container collapsing before metadata loads */}
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              playsInline
              muted
              autoPlay
              // iOS Safari requires this as a DOM attribute
              {...{ 'webkit-playsinline': 'true' }}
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

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
