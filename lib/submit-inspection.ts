import { supabase } from '@/lib/supabase/client';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SubmitParams {
  vin: string | null;
  odometer: number | null;
  soc: number | null;
  videoBlob: Blob;
}

export interface SubmitResult {
  inspectionId: string;
  videoPath: string;
  videoUrl: string;
}

export type SubmitPhase = 'uploading' | 'saving';

// ── Helpers ───────────────────────────────────────────────────────────────────

function videoExtension(blob: Blob): string {
  if (blob.type.includes('mp4')) return 'mp4';
  return 'webm';
}

function buildVideoPath(vin: string | null, blob: Blob): string {
  const safeVin = (vin ?? 'UNKNOWN').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const dateStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const ext = videoExtension(blob);
  return `${safeVin}/${dateStr}/${Date.now()}.${ext}`;
}

// Exponential backoff: 1.5 s → 3 s → 6 s
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 1500 * Math.pow(2, i)));
      }
    }
  }
  throw lastErr;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Upload the walkaround video then insert the inspection record.
 * `onPhase` is called before each network operation so the UI can show
 * precise progress messages even without byte-level progress events.
 */
export async function submitInspection(
  params: SubmitParams,
  onPhase: (phase: SubmitPhase) => void
): Promise<SubmitResult> {
  const videoPath = buildVideoPath(params.vin, params.videoBlob);

  // ── Phase 1: upload video ─────────────────────────────────────────────────
  onPhase('uploading');

  await withRetry(async () => {
    const { error } = await supabase.storage
      .from('inspection_videos')
      .upload(videoPath, params.videoBlob, {
        contentType: params.videoBlob.type || 'video/webm',
        // upsert:true makes retries safe — path is timestamp-unique per session
        upsert: true,
      });
    if (error) throw new Error(`Storage: ${error.message}`);
  });

  const { data: urlData } = supabase.storage
    .from('inspection_videos')
    .getPublicUrl(videoPath);

  const videoUrl = urlData.publicUrl;

  // ── Phase 2: insert DB record ─────────────────────────────────────────────
  onPhase('saving');

  // Resolve vehicle_id from VIN. VIN may be null while scanner is still a
  // placeholder; in that case vehicle_id is left null (requires nullable FK).
  let vehicleId: string | null = null;
  if (params.vin) {
    const { data: vehicle, error: vehicleErr } = await supabase
      .from('vehicles')
      .select('id')
      .eq('vin', params.vin)
      .maybeSingle();

    if (vehicleErr) throw new Error(`Vehicle lookup: ${vehicleErr.message}`);
    if (!vehicle) {
      throw new Error(
        `VIN "${params.vin}" is not registered — add it to the vehicles table first`
      );
    }
    vehicleId = (vehicle as { id: string }).id;
  }

  const dbRow = await withRetry(async () => {
    const { data, error } = await supabase
      .from('inspections')
      .insert({
        vehicle_id: vehicleId,
        odometer_val: params.odometer,
        soc_val: params.soc,
        video_url: videoUrl,
        type: 'Check-in',
      })
      .select('id')
      .single();

    if (error) throw new Error(`Database: ${error.message}`);
    return data as { id: string };
  });

  return {
    inspectionId: dbRow.id,
    videoPath,
    videoUrl,
  };
}
