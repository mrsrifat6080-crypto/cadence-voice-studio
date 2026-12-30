/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from "react";
import { DeveloperSection } from "./components/DeveloperSection";
import { Header } from "./components/Header";
import { OfflineIndicator, PWAInstallBanner } from "./components/PWAInstallBanner";
import { SavedTakesView } from "./components/SavedTakesView";
import { StudioView } from "./components/StudioView";
import { VoiceLibraryView } from "./components/VoiceLibraryView";
import {
  DEFAULT_DIALOGUE_TURNS,
  DEFAULT_SINGLE_SCRIPT,
  DEFAULT_SPEAKERS,
  STYLE_RECIPES,
  VOICE_PERSONAS,
} from "./data/presets";
import type {
  SavedTake,
  ScriptMode,
  StoryCharacter,
  StudioDraft,
  StudioTab,
  StyleRecipe,
  VoiceId,
  VoicePersona,
} from "./types";
import {
  buildDeliveryStyle,
  computeWaveformPeaksFromWav,
  formatScriptFromTurns,
  parseDialogueLines,
} from "./utils/scriptUtils";
import {
  deleteSavedTake,
  listSavedTakes,
  loadStudioDraft,
  saveStudioDraft,
  saveTake,
} from "./utils/takesStore";

function createInitialDraft(): StudioDraft {
  const defaultRecipe =
    STYLE_RECIPES.find((r) => r.id === "product-film") ?? STYLE_RECIPES[0];
  const base: StudioDraft = {
    title: "Natural Rhythm Intro",
    mode: "single",
    script: DEFAULT_SINGLE_SCRIPT,
    turns: DEFAULT_DIALOGUE_TURNS,
    speakers: DEFAULT_SPEAKERS,
    selectedVoice: "Kore",
    selectedStyleId: defaultRecipe.id,
    customDirection: defaultRecipe.direction,
    expressiveness: defaultRecipe.expressiveness,
    pace: defaultRecipe.pace,
    language: "en-US",
    quality: "expressive",
  };

  const saved = loadStudioDraft();
  if (!saved) return base;

  return {
    ...base,
    ...saved,
    turns:
      Array.isArray(saved.turns) && saved.turns.length > 0
        ? saved.turns
        : base.turns,
    speakers:
      Array.isArray(saved.speakers) && saved.speakers.length > 0
        ? saved.speakers
        : base.speakers,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("studio");
  const [draft, setDraft] = useState<StudioDraft>(createInitialDraft);
  const [takes, setTakes] = useState<SavedTake[]>([]);
  const [currentTake, setCurrentTake] = useState<SavedTake | null>(null);
  const [autoPlayKey, setAutoPlayKey] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isHumanizing, setIsHumanizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [humanizeNotes, setHumanizeNotes] = useState<string[]>([]);
  const [previewingKey, setPreviewingKey] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAbortRef = useRef<AbortController | null>(null);
  const previewReqIdRef = useRef(0);

  useEffect(() => {
    listSavedTakes().then((items) => {
      setTakes(items);
      if (items.length > 0) {
        setCurrentTake((prev) => prev ?? items[0]);
      }
    });
  }, []);

  useEffect(() => {
    saveStudioDraft(draft);
  }, [draft]);

  useEffect(() => {
    return () => {
      previewAbortRef.current?.abort();
      previewAudioRef.current?.pause();
    };
  }, []);

  const stopPreview = () => {
    previewReqIdRef.current += 1;
    previewAbortRef.current?.abort();
    previewAbortRef.current = null;
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewingKey(null);
    setPlayingKey(null);
  };

  const handleUpdateDraft = (patch: Partial<StudioDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    if (patch.script !== undefined || patch.turns !== undefined) {
      setErrorMessage(null);
    }
  };

  const handleSwitchMode = (mode: ScriptMode) => {
    if (mode === draft.mode) return;
    setErrorMessage(null);
    setHumanizeNotes([]);
    if (mode === "dialogue") {
      // Keep existing dialogue turns if switching back; otherwise keep default natural conversation
      setDraft((prev) => ({
        ...prev,
        mode: "dialogue",
        title:
          prev.title === "Natural Rhythm Intro"
            ? "Two-Host Podcast Opening"
            : prev.title,
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        mode: "single",
        title:
          prev.title === "Two-Host Podcast Opening"
            ? "Natural Rhythm Intro"
            : prev.title,
      }));
    }
  };

  const handleNewScript = () => {
    stopPreview();
    setErrorMessage(null);
    setHumanizeNotes([]);
    setDraft((prev) => ({
      ...prev,
      title: prev.mode === "dialogue" ? "Untitled Dialogue" : "Untitled Voiceover",
      script: "",
      turns:
        prev.mode === "dialogue"
          ? [
              {
                id: `new-${Date.now()}`,
                speaker: prev.speakers[0]?.speaker || "Alex",
                text: "",
                style: "",
              },
            ]
          : prev.turns,
    }));
    setActiveTab("studio");
  };

  const handleGenerate = async () => {
    stopPreview();
    setErrorMessage(null);

    const activeRecipe = STYLE_RECIPES.find((r) => r.id === draft.selectedStyleId);
    const direction = buildDeliveryStyle(
      activeRecipe?.direction || "",
      draft.customDirection,
      draft.expressiveness,
      draft.pace
    );

    if (draft.mode === "single" && !draft.script.trim()) {
      setErrorMessage("Write a short script before generating audio.");
      return;
    }

    const validTurns = draft.turns.filter((t) => t.speaker.trim() && t.text.trim());
    if (draft.mode === "dialogue" && validTurns.length === 0) {
      setErrorMessage("Add at least one spoken line before generating audio.");
      return;
    }

    setIsGenerating(true);
    try {
      const payload =
        draft.mode === "single"
          ? {
              mode: "single",
              script: draft.script.trim(),
              voice: draft.selectedVoice,
              language: draft.language,
              style: direction,
              quality: draft.quality,
            }
          : {
              mode: "dialogue",
              turns: validTurns.map((t) => ({
                speaker: t.speaker,
                text: t.text,
                style: t.style || direction,
              })),
              speakers: draft.speakers,
              language: draft.language,
              style: direction,
            };

      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not generate voiceover.");
      }

      const { peaks, durationSec } = computeWaveformPeaksFromWav(
        data.audioBase64,
        84
      );
      const voiceSummary =
        draft.mode === "single"
          ? draft.selectedVoice
          : draft.speakers.map((s) => `${s.speaker} (${s.voice})`).join(" & ");

      const newTake: SavedTake = {
        id: `take-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title:
          draft.title.trim() ||
          (draft.mode === "dialogue" ? "Untitled Dialogue" : "Untitled Voiceover"),
        mode: draft.mode,
        script:
          draft.mode === "single"
            ? draft.script.trim()
            : formatScriptFromTurns(validTurns),
        turns: draft.mode === "dialogue" ? validTurns : undefined,
        speakers: draft.mode === "dialogue" ? draft.speakers : undefined,
        voice: draft.selectedVoice,
        voiceSummary,
        styleDirection: direction,
        language: draft.language,
        quality: draft.mode === "dialogue" ? "expressive" : draft.quality,
        durationSec: durationSec || data.durationEstimateSec || 0,
        peaks,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || "audio/wav",
        createdAt: new Date().toISOString(),
      };

      setCurrentTake(newTake);
      setAutoPlayKey(newTake.id);
      setTakes((prev) => [newTake, ...prev]);
      await saveTake(newTake);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating audio."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleHumanize = async () => {
    setErrorMessage(null);
    setHumanizeNotes([]);

    const sourceScript =
      draft.mode === "single"
        ? draft.script.trim()
        : formatScriptFromTurns(draft.turns);

    if (!sourceScript) {
      setErrorMessage("Write a draft script first so it can be polished.");
      return;
    }

    const activeRecipe = STYLE_RECIPES.find((r) => r.id === draft.selectedStyleId);
    setIsHumanizing(true);

    try {
      const res = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          script: sourceScript,
          mode: draft.mode,
          goal: draft.customDirection || activeRecipe?.name || "Warm natural voiceover",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not rewrite script right now.");
      }

      if (draft.mode === "single") {
        setDraft((prev) => ({
          ...prev,
          script: data.script || prev.script,
          customDirection: data.suggestedStyle || prev.customDirection,
        }));
      } else {
        const parsedTurns = parseDialogueLines(data.script || sourceScript);
        if (parsedTurns.length > 0) {
          setDraft((prev) => {
            const nextSpeakers = [...prev.speakers];
            for (const turn of parsedTurns) {
              const name = turn.speaker.trim();
              if (name && !nextSpeakers.some((s) => s.speaker === name)) {
                const fallbackVoice: VoiceId =
                  nextSpeakers.length % 2 === 0 ? "Puck" : "Kore";
                nextSpeakers.push({ speaker: name, voice: fallbackVoice });
              }
            }
            return {
              ...prev,
              turns: parsedTurns,
              speakers: nextSpeakers,
              customDirection: data.suggestedStyle || prev.customDirection,
            };
          });
        }
      }

      if (Array.isArray(data.changes)) {
        setHumanizeNotes(data.changes);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not rewrite script right now."
      );
    } finally {
      setIsHumanizing(false);
    }
  };

  const runPreviewRequest = async (
    key: string,
    payload: {
      script: string;
      voice: VoiceId;
      language: string;
      style: string;
    }
  ) => {
    stopPreview();
    const reqId = previewReqIdRef.current;
    const controller = new AbortController();
    previewAbortRef.current = controller;

    setErrorMessage(null);
    setPreviewingKey(key);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: "single",
          ...payload,
          quality: "expressive",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (reqId !== previewReqIdRef.current) return;
      if (!res.ok) {
        throw new Error(data.error || "Could not preview this voice.");
      }

      const audio = new Audio(
        `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
      );
      previewAudioRef.current = audio;
      audio.onended = () => setPlayingKey(null);
      audio.onerror = () => setPlayingKey(null);
      await audio.play();
      if (reqId === previewReqIdRef.current) {
        setPlayingKey(key);
      } else {
        audio.pause();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (reqId === previewReqIdRef.current) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not play voice sample."
        );
      }
    } finally {
      if (reqId === previewReqIdRef.current) {
        setPreviewingKey(null);
        previewAbortRef.current = null;
      }
    }
  };

  const handlePreviewVoice = async (voiceId: VoiceId) => {
    const persona = VOICE_PERSONAS.find((v) => v.id === voiceId);
    if (!persona) return;
    await runPreviewRequest(`voice-${voiceId}`, {
      script: persona.sampleLine,
      voice: persona.id,
      language: "en-US",
      style: persona.defaultStyle,
    });
  };

  const handlePreviewCharacter = async (
    character: StoryCharacter,
    lang: "bn-BD" | "en-US"
  ) => {
    await runPreviewRequest(`char-${character.id}-${lang}`, {
      script: lang === "bn-BD" ? character.banglaSample : character.englishSample,
      voice: character.baseVoice,
      language: lang,
      style: character.direction,
    });
  };

  const handleUseVoice = (persona: VoicePersona) => {
    stopPreview();
    setDraft((prev) => ({
      ...prev,
      mode: "single",
      selectedVoice: persona.id,
      customDirection: persona.defaultStyle,
    }));
    setActiveTab("studio");
  };

  const handleUseCharacter = (
    character: StoryCharacter,
    lang: "bn-BD" | "en-US"
  ) => {
    stopPreview();
    setDraft((prev) => ({
      ...prev,
      mode: "single",
      title: lang === "bn-BD" ? character.banglaName : character.name,
      selectedVoice: character.baseVoice,
      selectedStyleId: character.id,
      customDirection: character.direction,
      expressiveness: character.expressiveness,
      pace: character.pace,
      language: lang,
      script: lang === "bn-BD" ? character.banglaSample : character.englishSample,
      quality: "expressive",
    }));
    setHumanizeNotes([]);
    setActiveTab("studio");
  };

  const handleUseRecipe = (recipe: StyleRecipe) => {
    stopPreview();
    setDraft((prev) => ({
      ...prev,
      mode: "single",
      title: recipe.name,
      selectedVoice: recipe.bestVoice,
      selectedStyleId: recipe.id,
      customDirection: recipe.direction,
      expressiveness: recipe.expressiveness,
      pace: recipe.pace,
      script:
        prev.language.startsWith("bn") && recipe.banglaSampleScript
          ? recipe.banglaSampleScript
          : recipe.sampleScript,
    }));
    setHumanizeNotes([]);
    setActiveTab("studio");
  };

  const handleLoadTake = (take: SavedTake) => {
    stopPreview();
    setErrorMessage(null);
    setHumanizeNotes([]);
    setCurrentTake(take);
    setAutoPlayKey("");
    setDraft((prev) => ({
      ...prev,
      title: take.title,
      mode: take.mode,
      script: take.mode === "single" ? take.script : prev.script,
      turns: take.turns && take.turns.length > 0 ? take.turns : prev.turns,
      speakers:
        take.speakers && take.speakers.length > 0 ? take.speakers : prev.speakers,
      selectedVoice: take.voice,
      language: take.language,
      quality: take.quality,
    }));
    setActiveTab("studio");
  };

  const handleDeleteTake = async (id: string) => {
    setTakes((prev) => prev.filter((t) => t.id !== id));
    if (currentTake?.id === id) {
      setCurrentTake(null);
    }
    await deleteSavedTake(id);
  };

  return (
    <div className="relative min-h-screen text-[#0F172A]">
      {/* Fixed ambient atmospheric backdrop for Liquid Glass refraction */}
      <div className="liquid-canvas" aria-hidden="true">
        <span className="liquid-orb liquid-orb-1" />
        <span className="liquid-orb liquid-orb-2" />
        <span className="liquid-orb liquid-orb-3" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          activeTab={activeTab}
          takesCount={takes.length}
          onSelectTab={(tab) => {
            setErrorMessage(null);
            setActiveTab(tab);
          }}
          onNewScript={handleNewScript}
        />

        <PWAInstallBanner />

        <main className="flex-1">
          <div key={activeTab} className="liquid-view-enter">
            {activeTab === "studio" && (
              <StudioView
                draft={draft}
                currentTake={currentTake}
                autoPlayKey={autoPlayKey}
                isGenerating={isGenerating}
                isHumanizing={isHumanizing}
                previewingVoiceId={
                  previewingKey?.startsWith("voice-")
                    ? (previewingKey.replace("voice-", "") as VoiceId)
                    : null
                }
                errorMessage={errorMessage}
                humanizeNotes={humanizeNotes}
                onUpdateDraft={handleUpdateDraft}
                onGenerate={handleGenerate}
                onHumanize={handleHumanize}
                onPreviewVoice={handlePreviewVoice}
                onDismissError={() => setErrorMessage(null)}
                onSwitchMode={handleSwitchMode}
              />
            )}

            {activeTab === "voices" && (
              <VoiceLibraryView
                previewingKey={previewingKey}
                playingKey={playingKey}
                errorMessage={errorMessage}
                onDismissError={() => setErrorMessage(null)}
                onPreviewVoice={handlePreviewVoice}
                onPreviewCharacter={handlePreviewCharacter}
                onStopPreview={stopPreview}
                onUseVoice={handleUseVoice}
                onUseCharacter={handleUseCharacter}
                onUseRecipe={handleUseRecipe}
              />
            )}

            {activeTab === "takes" && (
              <SavedTakesView
                takes={takes}
                onLoadTake={handleLoadTake}
                onDeleteTake={handleDeleteTake}
                onStartCreating={() => setActiveTab("studio")}
              />
            )}
          </div>
        </main>

        <DeveloperSection />

        <OfflineIndicator />
      </div>
    </div>
  );
}
