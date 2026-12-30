import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Download,
  Pause,
  Play,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import type { SavedTake } from "../types";
import { formatTimecode, sanitizeFileName } from "../utils/scriptUtils";

function createAudioBlobUrl(base64: string, mimeType: string): string {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([bytes], { type: mimeType || "audio/wav" }));
  } catch {
    return `data:${mimeType || "audio/wav"};base64,${base64}`;
  }
}

interface SavedTakesViewProps {
  takes: SavedTake[];
  onLoadTake: (take: SavedTake) => void;
  onDeleteTake: (id: string) => void;
  onStartCreating: () => void;
}

export function SavedTakesView({
  takes,
  onLoadTake,
  onDeleteTake,
  onStartCreating,
}: SavedTakesViewProps) {
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "single" | "dialogue">("all");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (activeBlobUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    setPlayingId(null);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  const filteredTakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return takes.filter((take) => {
      if (modeFilter !== "all" && take.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        take.title.toLowerCase().includes(q) ||
        take.script.toLowerCase().includes(q) ||
        take.voiceSummary.toLowerCase().includes(q)
      );
    });
  }, [takes, query, modeFilter]);

  const togglePlay = (take: SavedTake) => {
    if (playingId === take.id && audioRef.current) {
      stopPlayback();
      return;
    }

    stopPlayback();

    const src = createAudioBlobUrl(take.audioBase64, take.mimeType || "audio/wav");
    activeBlobUrlRef.current = src;
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.onended = () => stopPlayback();
    audio.onerror = () => stopPlayback();
    audio
      .play()
      .then(() => setPlayingId(take.id))
      .catch(() => stopPlayback());
  };

  const handleDownload = (take: SavedTake) => {
    const url = createAudioBlobUrl(take.audioBase64, take.mimeType || "audio/wav");
    const a = document.createElement("a");
    a.href = url;
    a.download = sanitizeFileName(take.title);
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (url.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/60 pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-[30px]">
            Saved Takes
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Your generated WAV voiceovers are saved locally in this browser for instant replay, download, or revision.
          </p>
        </div>

        {takes.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
                aria-hidden="true"
              />
              <label htmlFor="search-takes" className="sr-only">
                Search saved takes
              </label>
              <input
                id="search-takes"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or script..."
                className="liquid-control w-56 rounded-full py-2 pl-10 pr-4 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-2 focus:outline-[#0F172A]/25"
              />
            </div>

            <div className="liquid-track inline-flex items-center gap-1 rounded-full p-1">
              {(["all", "single", "dialogue"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-all ${
                    modeFilter === mode
                      ? "liquid-thumb text-[#0F172A]"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {mode === "all" ? "All" : mode === "single" ? "Single" : "Dialogue"}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {takes.length === 0 ? (
        <div className="liquid-glass flex flex-col items-center justify-center rounded-[28px] px-6 py-20 text-center">
          <div className="liquid-glass-well mb-4 flex h-12 w-12 items-center justify-center rounded-full text-[#475569]">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            No voiceovers saved yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#475569]">
            Generate your first take in the studio and it will appear here with its waveform, script, and downloadable WAV file.
          </p>
          <button
            type="button"
            onClick={onStartCreating}
            className="liquid-accent-btn mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#D93829]"
          >
            Create First Voiceover
          </button>
        </div>
      ) : filteredTakes.length === 0 ? (
        <div className="liquid-glass rounded-[28px] px-6 py-14 text-center">
          <p className="text-sm text-[#475569]">
            No takes match your current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setModeFilter("all");
            }}
            className="mt-3 text-xs font-semibold text-[#D93829] hover:text-[#BE2F21]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="liquid-glass divide-y divide-white/55 overflow-hidden rounded-[28px]">
          {filteredTakes.map((take) => {
            const isPlaying = playingId === take.id;
            return (
              <div
                key={take.id}
                className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-white/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                  <button
                    type="button"
                    onClick={() => togglePlay(take)}
                    aria-label={
                      isPlaying ? `Pause ${take.title}` : `Play ${take.title}`
                    }
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                      isPlaying
                        ? "liquid-accent-btn"
                        : "liquid-dark-btn"
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <h2 className="font-display truncate text-base font-semibold text-[#0F172A]">
                      {take.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      {take.voiceSummary}
                      <span aria-hidden="true"> · </span>
                      {take.mode === "dialogue" ? "Two speakers" : "Single voice"}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {formatTimecode(take.durationSec)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatDate(take.createdAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 pl-[54px] sm:pl-0">
                  <button
                    type="button"
                    onClick={() => onLoadTake(take)}
                    className="liquid-control inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#0F172A]"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(take)}
                    aria-label={`Download ${take.title}`}
                    className="liquid-control inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#0F172A]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    WAV
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (playingId === take.id) {
                        stopPlayback();
                      }
                      onDeleteTake(take.id);
                    }}
                    aria-label={`Delete ${take.title}`}
                    className="rounded-full p-2 text-[#475569] transition-colors hover:bg-red-50/80 hover:text-[#D93829]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
