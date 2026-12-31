import type { DialogueTurn } from "./utils/scriptUtils";

export type VoiceId =
  | "Kore"
  | "Puck"
  | "Charon"
  | "Fenrir"
  | "Zephyr"
  | "Aoede"
  | "Leda"
  | "Orus"
  | "Sulafat"
  | "Alnilam";
export type StudioTab = "studio" | "voices" | "takes";
export type ScriptMode = "single" | "dialogue";
export type QualityMode = "expressive" | "fast";

export interface VoicePersona {
  id: VoiceId;
  name: string;
  register: string;
  character: string;
  bestFor: string;
  portraitUrl: string;
  sampleLine: string;
  defaultStyle: string;
}

export interface StyleRecipe {
  id: string;
  name: string;
  summary: string;
  bestVoice: VoiceId;
  direction: string;
  expressiveness: number;
  pace: number;
  sampleScript: string;
  banglaSampleScript?: string;
  mood?: "storytelling" | "mystery" | "explainer" | "conversational" | "narration";
}

export interface StoryCharacter {
  id: string;
  name: string;
  banglaName: string;
  vibe: string;
  baseVoice: VoiceId;
  portraitUrl: string;
  description: string;
  direction: string;
  expressiveness: number;
  pace: number;
  defaultLanguage: string;
  englishSample: string;
  banglaSample: string;
  category: "mystery" | "storytelling" | "explainer";
}

export interface SpeakerAssignment {
  speaker: string;
  voice: VoiceId;
}

export interface SavedTake {
  id: string;
  title: string;
  mode: ScriptMode;
  script: string;
  turns?: DialogueTurn[];
  speakers?: SpeakerAssignment[];
  voice: VoiceId;
  voiceSummary: string;
  styleDirection: string;
  language: string;
  quality: QualityMode;
  durationSec: number;
  peaks: number[];
  audioBase64: string;
  mimeType: string;
  createdAt: string;
}

export interface StudioDraft {
  title: string;
  mode: ScriptMode;
  script: string;
  turns: DialogueTurn[];
  speakers: SpeakerAssignment[];
  selectedVoice: VoiceId;
  selectedStyleId: string;
  customDirection: string;
  expressiveness: number;
  pace: number;
  language: string;
  quality: QualityMode;
}
