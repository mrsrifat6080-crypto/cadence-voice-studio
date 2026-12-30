export interface DialogueTurn {
  id: string;
  speaker: string;
  text: string;
  style?: string;
}

export const VOCAL_CUES = [
  { id: "breath", label: "Breath", token: "<breath>", hint: "Natural inhale pause" },
  { id: "laugh", label: "Laugh", token: "<laugh>", hint: "Subtle natural chuckle" },
  { id: "sigh", label: "Sigh", token: "<sigh>", hint: "Reflective exhale" },
  { id: "gasp", label: "Gasp", token: "<gasp>", hint: "Brief surprised intake" },
  { id: "pause", label: "Pause", token: "...", hint: "Beat of silence" },
] as const;

export const DIALOGUE_BACKCHANNELS = [
  { id: "yeah", label: "|yeah|", token: "|yeah|", hint: "Light listener agreement" },
  { id: "mhm", label: "|mhm|", token: "|mhm|", hint: "Warm active listening" },
] as const;

let turnSeq = 1;
export function nextTurnId(): string {
  turnSeq += 1;
  return `turn-${turnSeq}-${Date.now().toString(36)}`;
}

export function parseDialogueLines(rawScript: string): DialogueTurn[] {
  const lines = rawScript.split(/\r?\n/);
  const turns: DialogueTurn[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const match = trimmed.match(/^([\p{L}][\p{L}\p{M}\p{N} _'-]{0,28}):\s*(.+)$/u);
    if (match) {
      turns.push({
        id: nextTurnId(),
        speaker: match[1].trim(),
        text: match[2].trim(),
        style: "",
      });
    } else if (turns.length > 0) {
      turns[turns.length - 1].text = `${turns[turns.length - 1].text} ${trimmed}`.trim();
    } else {
      turns.push({
        id: nextTurnId(),
        speaker: "Alex",
        text: trimmed,
        style: "",
      });
    }
  }

  return turns;
}

export function formatScriptFromTurns(turns: DialogueTurn[]): string {
  return turns
    .filter((t) => t.speaker.trim() && t.text.trim())
    .map((t) => `${t.speaker.trim()}: ${t.text.trim()}`)
    .join("\n\n");
}

export function insertCueAtCursor(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  cue: string
): { value: string; cursor: number } {
  const start = Math.max(0, Math.min(selectionStart, text.length));
  const end = Math.max(start, Math.min(selectionEnd, text.length));
  const before = text.slice(0, start);
  const after = text.slice(end);

  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before) && cue !== "...";
  const needsTrailingSpace = after.length > 0 && !/^\s/.test(after);

  const inserted = `${needsLeadingSpace ? " " : ""}${cue}${needsTrailingSpace ? " " : ""}`;
  return {
    value: before + inserted + after,
    cursor: before.length + inserted.length,
  };
}

export function countSpokenWords(text: string): number {
  const stripped = text
    .replace(/<[^>]+>/g, " ")
    .replace(/\|[^|]+\|/g, " ")
    .replace(/[.…—–\-।]+/g, " ")
    .trim();
  if (!stripped) return 0;
  return stripped.split(/\s+/).filter(Boolean).length;
}

export function estimateSpeechDurationSec(text: string, paceLevel = 50): number {
  const words = countSpokenWords(text);
  if (words === 0) return 0;

  // Map pace 0..100 -> ~115..185 words per minute
  const clampedPace = Math.max(0, Math.min(100, paceLevel));
  const wpm = 115 + (clampedPace / 100) * 70;
  const breathCount = (text.match(/<(breath|sigh|laugh|gasp)>/gi) || []).length;
  const pauseCount = (text.match(/\.\.\.|—/g) || []).length;

  const baseSeconds = (words / wpm) * 60;
  const cuePauseSeconds = breathCount * 0.55 + pauseCount * 0.35;
  return Math.max(1, Math.round(baseSeconds + cuePauseSeconds));
}

export function formatTimecode(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function buildDeliveryStyle(
  presetStyle: string,
  customDirection: string,
  expressiveness: number,
  pace: number
): string {
  const parts: string[] = [];

  if (customDirection.trim()) {
    parts.push(customDirection.trim().replace(/\.+$/, ""));
  } else if (presetStyle.trim()) {
    parts.push(presetStyle.trim().replace(/\.+$/, ""));
  }

  if (expressiveness >= 75) {
    parts.push("highly expressive, dynamic pitch variation, vivid emotion");
  } else if (expressiveness >= 45) {
    parts.push("natural human warmth, organic inflection, conversational micro-pauses");
  } else {
    parts.push("restrained, grounded, calm intimate delivery");
  }

  if (pace <= 30) {
    parts.push("unhurried, deliberate slower pace with breathing room");
  } else if (pace >= 70) {
    parts.push("brisk, energetic forward momentum without rushing syllables");
  } else {
    parts.push("measured everyday speaking pace");
  }

  parts.push("avoid monotone or robotic cadence");

  return parts.join(". ").replace(/\s+/g, " ").trim() + ".";
}

export function sanitizeFileName(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "cadence-voiceover"}.wav`;
}

/**
 * Decodes a 16-bit PCM WAV base64 string into normalized amplitude peaks [0.08..1]
 * suitable for rendering an interactive waveform scrubber.
 */
export function computeWaveformPeaksFromWav(
  base64: string,
  barCount = 96
): { peaks: number[]; durationSec: number } {
  const count = Math.max(8, Math.min(256, Math.floor(barCount)));
  if (!base64) {
    return { peaks: Array.from({ length: count }, () => 0.12), durationSec: 0 };
  }

  let binary = "";
  try {
    binary =
      typeof atob === "function"
        ? atob(base64)
        : Buffer.from(base64, "base64").toString("binary");
  } catch {
    return { peaks: Array.from({ length: count }, () => 0.12), durationSec: 0 };
  }

  const len = binary.length;
  if (len < 44) {
    return { peaks: Array.from({ length: count }, () => 0.12), durationSec: 0 };
  }

  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);

  // Locate sample rate and 'data' chunk safely
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataSize = len - 44;

  const isRiff =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46;

  if (isRiff) {
    let offset = 12;
    while (offset + 8 <= len) {
      const id =
        String.fromCharCode(
          bytes[offset],
          bytes[offset + 1],
          bytes[offset + 2],
          bytes[offset + 3]
        );
      const chunkSize = view.getUint32(offset + 4, true);
      if (id === "fmt " && offset + 24 <= len) {
        channels = Math.max(1, view.getUint16(offset + 10, true));
        sampleRate = Math.max(8000, view.getUint32(offset + 12, true));
        bitsPerSample = view.getUint16(offset + 22, true) || 16;
      } else if (id === "data") {
        dataOffset = offset + 8;
        dataSize = Math.min(chunkSize, len - dataOffset);
        break;
      }
      const nextOffset = offset + 8 + chunkSize + (chunkSize % 2);
      if (nextOffset <= offset || nextOffset > len) break;
      offset = nextOffset;
    }
  }

  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const frameSize = bytesPerSample * channels;
  const totalFrames = Math.floor(dataSize / frameSize);
  const durationSec = totalFrames / sampleRate;

  if (totalFrames <= 0 || bitsPerSample !== 16) {
    return { peaks: Array.from({ length: count }, () => 0.12), durationSec };
  }

  const framesPerBar = Math.max(1, Math.floor(totalFrames / count));
  const rawPeaks: number[] = [];
  let maxPeak = 0.001;

  for (let b = 0; b < count; b += 1) {
    const startFrame = b * framesPerBar;
    const endFrame = Math.min(totalFrames, startFrame + framesPerBar);
    const step = Math.max(1, Math.floor((endFrame - startFrame) / 64));
    let sumSq = 0;
    let samples = 0;

    for (let f = startFrame; f < endFrame; f += step) {
      const bytePos = dataOffset + f * frameSize;
      if (bytePos + 2 <= len) {
        const sample = view.getInt16(bytePos, true) / 32768;
        sumSq += sample * sample;
        samples += 1;
      }
    }

    const rms = samples > 0 ? Math.sqrt(sumSq / samples) : 0;
    rawPeaks.push(rms);
    if (rms > maxPeak) maxPeak = rms;
  }

  const normalized = rawPeaks.map((p) => {
    const ratio = p / maxPeak;
    return Number(Math.max(0.08, Math.min(1, Math.pow(ratio, 0.78))).toFixed(3));
  });

  return { peaks: normalized, durationSec };
}
