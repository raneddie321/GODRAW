"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play } from "lucide-react";

import { cn } from "@/lib/utils";
import { useSignedUrl } from "./signed-url";

export const MAX_VOICE_SECONDS = 300;

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];

export function voiceSupported() {
  return typeof window !== "undefined" && "MediaRecorder" in window && Boolean(navigator.mediaDevices?.getUserMedia);
}

export function formatClock(total: number) {
  const s = Math.max(0, Math.floor(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Records a voice message with MediaRecorder. `stop()` resolves to an audio File. */
export function useVoiceRecorder(onLimit: () => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);
  const onLimitRef = useRef(onLimit);

  useEffect(() => {
    onLimitRef.current = onLimit;
  }, [onLimit]);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    recorderRef.current = null;
    setRecording(false);
    setSeconds(0);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mimeType = MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 48_000 } : undefined);
    chunksRef.current = [];
    recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    recorder.start(250);
    recorderRef.current = recorder;
    startedAt.current = Date.now();
    setRecording(true);
    setSeconds(0);
    timerRef.current = setInterval(() => {
      const s = (Date.now() - startedAt.current) / 1000;
      setSeconds(s);
      if (s >= MAX_VOICE_SECONDS) onLimitRef.current();
    }, 200);
  }, []);

  const stop = useCallback(async (): Promise<File | null> => {
    const recorder = recorderRef.current;
    if (!recorder) return null;
    const duration = (Date.now() - startedAt.current) / 1000;
    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" }));
      recorder.stop();
    });
    cleanup();
    if (duration < 0.7 || blob.size === 0) return null;
    const type = (blob.type || "audio/webm").split(";")[0];
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    return new File([blob], `voice-message-${stamp}.${ext}`, { type });
  }, [cleanup]);

  const cancel = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    cleanup();
  }, [cleanup]);

  return { recording, seconds, start, stop, cancel };
}

const BARS = [0.35, 0.6, 0.9, 0.5, 0.75, 1, 0.65, 0.4, 0.8, 0.55, 0.95, 0.45, 0.7, 0.3, 0.85, 0.6, 0.5, 0.9, 0.4, 0.65, 0.75, 0.35, 0.55, 0.8];

/** Voice message player with a static waveform that fills as it plays. */
export function VoicePlayer({ path, url: localUrl, mine }: { path?: string; url?: string; mine: boolean }) {
  const signed = useSignedUrl(path);
  const src = localUrl ?? signed;
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const fixingDuration = useRef(false);

  const toggle = async () => {
    const a = audioRef.current;
    if (!a || !src) return;
    if (a.paused) {
      document.querySelectorAll("audio").forEach((other) => other !== a && other.pause());
      await a.play().catch(() => undefined);
    } else a.pause();
  };

  const progress = duration ? Math.min(1, current / duration) : 0;

  return (
    <div className="flex w-64 max-w-full items-center gap-3 py-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={!src}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className={cn(
          "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:opacity-50",
          mine ? "bg-white/15 text-current hover:bg-white/25" : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {!src ? <Loader2 className="size-4 animate-spin" /> : playing ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <div
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          tabIndex={0}
          className="flex h-7 cursor-pointer items-center gap-[2px]"
          onClick={(e) => {
            const a = audioRef.current;
            if (!a || !duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            a.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
          }}
        >
          {BARS.map((h, i) => (
            <span
              key={i}
              className={cn(
                "flex-1 rounded-full transition-colors",
                i / BARS.length < progress ? (mine ? "bg-current" : "bg-primary") : "bg-current/25",
              )}
              style={{ height: `${Math.round(h * 100)}%` }}
            />
          ))}
        </div>
        <div className="mt-0.5 text-[11px] tabular-nums opacity-70">
          {formatClock(playing || current ? current : duration)}
        </div>
      </div>
      {src ? (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const a = e.currentTarget;
            // Chrome reports Infinity for recorded webm until the end is reached; seek far to learn it.
            if (!Number.isFinite(a.duration)) {
              fixingDuration.current = true;
              a.currentTime = 1e7;
            } else setDuration(a.duration);
          }}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d)) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            const a = e.currentTarget;
            if (fixingDuration.current) {
              fixingDuration.current = false;
              if (Number.isFinite(a.duration)) setDuration(a.duration);
              a.currentTime = 0;
              return;
            }
            setCurrent(a.currentTime);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={(e) => {
            setPlaying(false);
            setCurrent(0);
            e.currentTarget.currentTime = 0;
          }}
        />
      ) : null}
    </div>
  );
}
