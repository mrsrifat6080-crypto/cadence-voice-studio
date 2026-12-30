import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Mic, Pause, Play } from "lucide-react";
import { STUDIO_MIC_IMAGE } from "../data/presets";
import type { SavedTake } from "../types";
import { formatTimecode, sanitizeFileName } from "../utils/scriptUtils";

interface WaveformPlayerProps {
  take: SavedTake | null;
  isGenerating: boolean;
  onDownload?: (take: SavedTake) => void;
  autoPlayKey?: string;
}

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.35] as const;

export function WaveformPlayer({
  take,
  isGenerating,
  autoPlayKey,
}: WaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [imgFailed, setImgFailed] = useState(false);

  const audioUrl = useMemo(() => {
    if (!take?.audioBase64) return "";
    try {
      const binary = atob(take.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: take.mimeType || "audio/wav" });
      return URL.createObjectURL(blob);
    } catch {
      return `data:${take.mimeType || "audio/wav"};base64,${take.audioBase64}`;
    }
  }, [take?.audioBase64, take?.mimeType]);

  useEffect(() => {
    return () => {
      if (audioUrl.startsWith("blob:")) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(take?.durationSec || 0);
  }, [take?.id, take?.durationSec]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  useEffect(() => {
    if (!autoPlayKey || !audioRef.current || !audioUrl) return;
    audioRef.current
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        // Autoplay may be blocked by browser policy; user can click Play directly.
      });
  }, [autoPlayKey, audioUrl]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (fraction: number) => {
    const el = audioRef.current;
    const total = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
    if (!el || total <= 0) return;
    const nextTime = Math.max(0, Math.min(total, fraction * total));
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleDownload = () => {
    if (!take || !audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = sanitizeFileName(take.title);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const activeDuration = duration > 0 ? duration : take?.durationSec || 0;
  const progress = activeDuration > 0 ? Math.min(1, currentTime / activeDuration) : 0;

  if (isGenerating) {
    return (
      <div className="liquid-glass rounded-[28px] p-5">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Loader2
            className="mb-3 h-7 w-7 animate-spin text-[#D93829]"
            aria-hidden="true"
          />
          <p className="font-display text-base font-semibold text-[#0F172A]">
            Recording your take...
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#475569]">
            Shaping phrasing, breathing pauses, and natural tonal dynamics.
          </p>
        </div>
      </div>
    );
  }

  if (!take) {
    return (
      <div className="liquid-glass overflow-hidden rounded-[28px] p-2">
        <div className="relative aspect-[21/9] w-full overflow-hidden rounded-[22px] bg-[#E2E8F0]">
          {!imgFailed ? (
            <img
              src={STUDIO_MIC_IMAGE}
              alt="Matte black studio condenser microphone inside a quiet recording booth"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
              <Mic className="h-10 w-10 text-[#475569]" aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/82 via-[#0F172A]/28 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 text-white">
            <p className="font-display text-base font-semibold leading-snug">
              Master Output Ready
            </p>
            <p className="mt-0.5 text-xs text-white/85">
              Generate a take to inspect the real waveform and export 24 kHz WAV.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const peaks = take.peaks.length > 0 ? take.peaks : Array.from({ length: 72 }, () => 0.25);

  return (
    <div className="liquid-glass rounded-[28px] p-5">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
          onError={() => setIsPlaying(false)}
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display truncate text-base font-semibold text-[#0F172A]">
            {take.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-[#475569]">
            {take.voiceSummary}
            <span aria-hidden="true"> · </span>
            {take.language}
            <span aria-hidden="true"> · </span>
            WAV 24 kHz
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="liquid-control inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829]"
          aria-label={`Download ${take.title} as WAV`}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download
        </button>
      </div>

      {/* Interactive Real Waveform Scrubber */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Audio playback position"
        aria-valuemin={0}
        aria-valuemax={Math.round(activeDuration)}
        aria-valuenow={Math.round(currentTime)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width > 0) {
            handleSeek((e.clientX - rect.left) / rect.width);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            handleSeek(Math.min(1, progress + 0.05));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            handleSeek(Math.max(0, progress - 0.05));
          } else if (e.key === " ") {
            e.preventDefault();
            togglePlay();
          }
        }}
        className="liquid-glass-well mt-4 flex h-16 cursor-pointer items-center gap-[2px] rounded-[18px] px-3 focus-visible:outline-2 focus-visible:outline-[#D93829]"
      >
        {peaks.map((peak, idx) => {
          const barFraction = idx / Math.max(1, peaks.length - 1);
          const isPlayed = barFraction <= progress && (currentTime > 0 || isPlaying);
          return (
            <span
              key={idx}
              className={`min-w-[2px] flex-1 rounded-full transition-colors duration-100 ${
                isPlayed ? "bg-[#D93829]" : "bg-[#0F172A]/25"
              }`}
              style={{ height: `${Math.max(10, Math.round(peak * 92))}%` }}
            />
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause voiceover" : "Play voiceover"}
            className="liquid-accent-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93829]"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
            )}
          </button>

          <div className="font-mono text-xs tabular-nums text-[#475569]">
            <span className="font-medium text-[#0F172A]">
              {formatTimecode(currentTime)}
            </span>
            <span aria-hidden="true"> / </span>
            <span>{formatTimecode(activeDuration)}</span>
          </div>
        </div>

        <div className="liquid-track flex items-center gap-0.5 rounded-full p-1">
          {SPEED_OPTIONS.map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setPlaybackRate(rate)}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                playbackRate === rate
                  ? "liquid-thumb text-[#0F172A]"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
