import { useRef, useState, type CSSProperties } from "react";
import {
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  STYLE_RECIPES,
  VOICE_PERSONAS,
} from "../data/presets";
import type {
  SavedTake,
  ScriptMode,
  SpeakerAssignment,
  StudioDraft,
  VoiceId,
} from "../types";
import {
  buildDeliveryStyle,
  countSpokenWords,
  DIALOGUE_BACKCHANNELS,
  estimateSpeechDurationSec,
  formatTimecode,
  insertCueAtCursor,
  nextTurnId,
  VOCAL_CUES,
  type DialogueTurn,
} from "../utils/scriptUtils";
import { ErrorBanner } from "./ErrorBanner";
import { GlassSelect } from "./GlassSelect";
import { WaveformPlayer } from "./WaveformPlayer";

interface StudioViewProps {
  draft: StudioDraft;
  currentTake: SavedTake | null;
  autoPlayKey: string;
  isGenerating: boolean;
  isHumanizing: boolean;
  previewingVoiceId: VoiceId | null;
  errorMessage: string | null;
  humanizeNotes: string[];
  onUpdateDraft: (patch: Partial<StudioDraft>) => void;
  onGenerate: () => void;
  onHumanize: () => void;
  onPreviewVoice: (voiceId: VoiceId) => void;
  onDismissError: () => void;
  onSwitchMode: (mode: ScriptMode) => void;
}

export function StudioView({
  draft,
  currentTake,
  autoPlayKey,
  isGenerating,
  isHumanizing,
  previewingVoiceId,
  errorMessage,
  humanizeNotes,
  onUpdateDraft,
  onGenerate,
  onHumanize,
  onPreviewVoice,
  onDismissError,
  onSwitchMode,
}: StudioViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [focusedTurnId, setFocusedTurnId] = useState<string | null>(null);
  const turnRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const activeRecipe = STYLE_RECIPES.find((r) => r.id === draft.selectedStyleId);
  const defaultExpressiveness = activeRecipe?.expressiveness ?? 52;
  const defaultPace = activeRecipe?.pace ?? 46;
  const isExpressivenessModified = draft.expressiveness !== defaultExpressiveness;
  const isPaceModified = draft.pace !== defaultPace;

  const styleOptions = STYLE_RECIPES.map((recipe) => ({
    value: recipe.id,
    label: recipe.name,
    description: recipe.summary,
  }));

  const languageOptions = LANGUAGE_OPTIONS.map((lang) => ({
    value: lang.code,
    label: lang.label,
  }));

  const voiceOptions = VOICE_PERSONAS.map((v) => ({
    value: v.id,
    label: `${v.name} — ${v.register.split("·")[0].trim()}`,
    description: v.bestFor,
  }));

  const qualityOptions: Array<{
    value: "expressive" | "fast";
    label: string;
    description: string;
  }> = [
    {
      value: "expressive",
      label: "Expressive (Most Natural)",
      description: "Richer emotion, breath cues, and organic pacing",
    },
    {
      value: "fast",
      label: "Fast Draft",
      description: "Quicker turnaround for testing scripts",
    },
  ];

  const speakerOptions = draft.speakers.map((s) => ({
    value: s.speaker,
    label: s.speaker || "Speaker",
  }));

  const combinedText =
    draft.mode === "single"
      ? draft.script
      : draft.turns.map((t) => t.text).join(" ");
  const wordCount = countSpokenWords(combinedText);
  const estimatedSec = estimateSpeechDurationSec(combinedText, draft.pace);

  const liveDirectionPreview = buildDeliveryStyle(
    activeRecipe?.direction || "",
    draft.customDirection,
    draft.expressiveness,
    draft.pace
  );

  const expressivenessPct = ((draft.expressiveness - 10) / (100 - 10)) * 100;
  const pacePct = ((draft.pace - 10) / (95 - 10)) * 100;

  const handleInsertCue = (token: string) => {
    if (draft.mode === "single") {
      const el = textareaRef.current;
      const start = el ? el.selectionStart : draft.script.length;
      const end = el ? el.selectionEnd : draft.script.length;
      const { value, cursor } = insertCueAtCursor(draft.script, start, end, token);
      onUpdateDraft({ script: value });
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(cursor, cursor);
        }
      });
      return;
    }

    const targetId = focusedTurnId || draft.turns[draft.turns.length - 1]?.id;
    if (!targetId) return;
    const targetEl = turnRefs.current[targetId];
    let nextCursor: number | null = null;
    const nextTurns = draft.turns.map((turn) => {
      if (turn.id !== targetId) return turn;
      const start = targetEl ? targetEl.selectionStart : turn.text.length;
      const end = targetEl ? targetEl.selectionEnd : turn.text.length;
      const { value, cursor } = insertCueAtCursor(turn.text, start, end, token);
      nextCursor = cursor;
      return { ...turn, text: value };
    });
    onUpdateDraft({ turns: nextTurns });
    if (nextCursor !== null) {
      const savedCursor = nextCursor;
      requestAnimationFrame(() => {
        const el = turnRefs.current[targetId];
        if (el) {
          el.focus();
          el.setSelectionRange(savedCursor, savedCursor);
        }
      });
    }
  };

  const handleUpdateTurn = (id: string, patch: Partial<DialogueTurn>) => {
    const nextTurns = draft.turns.map((t) => (t.id === id ? { ...t, ...patch } : t));
    onUpdateDraft({ turns: nextTurns });
  };

  const handleAddTurn = () => {
    const lastSpeaker = draft.turns[draft.turns.length - 1]?.speaker;
    const nextSpeakerObj =
      draft.speakers.find((s) => s.speaker !== lastSpeaker) || draft.speakers[0];
    const nextTurn: DialogueTurn = {
      id: nextTurnId(),
      speaker: nextSpeakerObj?.speaker || "Alex",
      text: "",
      style: "",
    };
    onUpdateDraft({ turns: [...draft.turns, nextTurn] });
    setFocusedTurnId(nextTurn.id);
  };

  const handleRemoveTurn = (id: string) => {
    if (draft.turns.length <= 1) return;
    onUpdateDraft({ turns: draft.turns.filter((t) => t.id !== id) });
  };

  const handleUpdateSpeakerVoice = (index: number, voice: VoiceId) => {
    const nextSpeakers: SpeakerAssignment[] = draft.speakers.map((s, i) =>
      i === index ? { ...s, voice } : s
    );
    onUpdateDraft({ speakers: nextSpeakers });
  };

  const handleRenameSpeaker = (index: number, newName: string) => {
    const oldName = draft.speakers[index]?.speaker ?? "";
    const clean = newName.slice(0, 24);
    const nextSpeakers = draft.speakers.map((s, i) =>
      i === index ? { ...s, speaker: clean } : s
    );
    const nextTurns =
      oldName && oldName !== clean
        ? draft.turns.map((t) =>
            t.speaker === oldName ? { ...t, speaker: clean } : t
          )
        : draft.turns;
    onUpdateDraft({ speakers: nextSpeakers, turns: nextTurns });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/60 pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-[30px]">
            Voiceover Studio
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Direct pacing, breath cues, and natural emotion—so your script sounds recorded, not read by software.
          </p>
        </div>

        {/* Interactive glass mode switch */}
        <div
          role="tablist"
          aria-label="Script mode"
          className="liquid-track inline-flex w-fit items-center gap-1 rounded-full p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={draft.mode === "single"}
            onClick={() => onSwitchMode("single")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[#D93829] ${
              draft.mode === "single"
                ? "liquid-thumb text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Single Voice
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={draft.mode === "dialogue"}
            onClick={() => onSwitchMode("dialogue")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[#D93829] ${
              draft.mode === "dialogue"
                ? "liquid-thumb text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Two Speakers
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6">
          <ErrorBanner message={errorMessage} onDismiss={onDismissError} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: Script Desk */}
        <section
          aria-label="Script editor"
          className="liquid-glass flex flex-col overflow-hidden rounded-[28px] lg:col-span-7 xl:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/55 px-5 py-3.5">
            <label htmlFor="take-title" className="sr-only">
              Take title
            </label>
            <input
              id="take-title"
              type="text"
              value={draft.title}
              onChange={(e) => onUpdateDraft({ title: e.target.value })}
              placeholder="Untitled voiceover take"
              className="font-display min-w-[180px] flex-1 bg-transparent text-base font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
            />

            <button
              type="button"
              onClick={onHumanize}
              disabled={isHumanizing || isGenerating || wordCount === 0}
              className="liquid-control inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#D93829]"
            >
              {isHumanizing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D93829]" aria-hidden="true" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
              )}
              {isHumanizing ? "Rewriting..." : "Make It Sound Human"}
            </button>
          </div>

          {/* Cue Insertion Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/50 bg-white/25 px-5 py-2.5">
            <span className="text-xs font-medium text-[#475569]">
              Insert vocal cue
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {VOCAL_CUES.map((cue) => (
                <button
                  key={cue.id}
                  type="button"
                  title={cue.hint}
                  onClick={() => handleInsertCue(cue.token)}
                  className="liquid-control whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829]"
                >
                  {cue.label}
                </button>
              ))}
              {draft.mode === "dialogue" &&
                DIALOGUE_BACKCHANNELS.map((cue) => (
                  <button
                    key={cue.id}
                    type="button"
                    title={cue.hint}
                    onClick={() => handleInsertCue(cue.token)}
                    className="liquid-control whitespace-nowrap rounded-full px-3 py-1 font-mono text-xs text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829]"
                  >
                    {cue.label}
                  </button>
                ))}
            </div>
          </div>

          {humanizeNotes.length > 0 && (
            <div className="border-b border-white/50 bg-sky-50/45 px-5 py-3 text-xs text-[#334155]">
              <span className="font-semibold text-[#0F172A]">
                Script polished for speech:
              </span>{" "}
              {humanizeNotes.join(" · ")}
            </div>
          )}

          {/* Editor Area */}
          {draft.mode === "single" ? (
            <div key="single-editor" className="liquid-mode-enter flex flex-1 flex-col p-5">
              <label htmlFor="single-script-editor" className="sr-only">
                Voiceover script
              </label>
              <textarea
                id="single-script-editor"
                ref={textareaRef}
                value={draft.script}
                onChange={(e) => onUpdateDraft({ script: e.target.value })}
                rows={12}
                placeholder="Write how you'd naturally say it out loud. Use <breath>, <laugh>, or ... for natural pauses."
                className="w-full flex-1 resize-y bg-transparent text-[15px] leading-[1.8] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none lg:min-h-[320px]"
              />
            </div>
          ) : (
            <div key="dialogue-editor" className="liquid-mode-enter p-5">
              {/* Speaker Cast Row */}
              <div className="mb-5 grid grid-cols-1 gap-3 border-b border-white/55 pb-5 sm:grid-cols-2">
                {draft.speakers.map((speaker, idx) => (
                  <div
                    key={idx}
                    className="liquid-glass-well flex items-center gap-2.5 rounded-[18px] p-2.5"
                  >
                    <label htmlFor={`speaker-name-${idx}`} className="sr-only">
                      Speaker {idx + 1} name
                    </label>
                    <input
                      id={`speaker-name-${idx}`}
                      type="text"
                      maxLength={24}
                      value={speaker.speaker}
                      onChange={(e) => handleRenameSpeaker(idx, e.target.value)}
                      className="liquid-control w-24 rounded-[12px] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:outline-2 focus:outline-[#0F172A]/30"
                    />
                    <label htmlFor={`speaker-voice-${idx}`} className="sr-only">
                      Voice for {speaker.speaker}
                    </label>
                    <GlassSelect
                      id={`speaker-voice-${idx}`}
                      value={speaker.voice}
                      options={voiceOptions}
                      onChange={(nextVoice) =>
                        handleUpdateSpeakerVoice(idx, nextVoice)
                      }
                      sheetTitle={`Voice for ${speaker.speaker || `Speaker ${idx + 1}`}`}
                      ariaLabel={`Voice for ${speaker.speaker}`}
                      triggerClassName="flex-1 rounded-[12px] px-2.5 py-1.5 text-xs font-medium min-w-0"
                    />
                  </div>
                ))}
              </div>

              {/* Dialogue Turns */}
              <div className="divide-y divide-[#0F172A]/8">
                {draft.turns.map((turn, index) => (
                  <div key={turn.id} className="py-4 first:pt-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <label
                          htmlFor={`turn-speaker-${turn.id}`}
                          className="sr-only"
                        >
                          Line {index + 1} speaker
                        </label>
                        <GlassSelect
                          id={`turn-speaker-${turn.id}`}
                          value={turn.speaker}
                          options={speakerOptions}
                          onChange={(nextSpeaker) =>
                            handleUpdateTurn(turn.id, { speaker: nextSpeaker })
                          }
                          sheetTitle={`Speaker for line ${index + 1}`}
                          ariaLabel={`Line ${index + 1} speaker`}
                          compact
                          triggerClassName="shrink-0 max-w-[140px]"
                        />
                        <label
                          htmlFor={`turn-style-${turn.id}`}
                          className="sr-only"
                        >
                          Delivery note for line {index + 1}
                        </label>
                        <input
                          id={`turn-style-${turn.id}`}
                          type="text"
                          value={turn.style || ""}
                          onChange={(e) =>
                            handleUpdateTurn(turn.id, { style: e.target.value })
                          }
                          placeholder="Tone note (e.g. amused, softer)"
                          className="min-w-0 flex-1 bg-transparent text-xs text-[#475569] placeholder:text-[#64748B] focus:text-[#0F172A] focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveTurn(turn.id)}
                        disabled={draft.turns.length <= 1}
                        aria-label={`Remove line ${index + 1}`}
                        className="rounded-full p-1.5 text-[#475569] transition-colors hover:bg-white/60 hover:text-[#D93829] disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <label htmlFor={`turn-text-${turn.id}`} className="sr-only">
                      Dialogue text for {turn.speaker}
                    </label>
                    <textarea
                      id={`turn-text-${turn.id}`}
                      ref={(el) => {
                        turnRefs.current[turn.id] = el;
                      }}
                      onFocus={() => setFocusedTurnId(turn.id)}
                      value={turn.text}
                      onChange={(e) =>
                        handleUpdateTurn(turn.id, { text: e.target.value })
                      }
                      rows={2}
                      placeholder="Write their line... try |yeah| or <laugh> for natural overlap."
                      className="w-full resize-y bg-transparent text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddTurn}
                className="liquid-control mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Speaker Line
              </button>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/55 bg-white/25 px-5 py-4">
            <div className="flex items-center gap-3 text-xs text-[#475569]">
              <span className="font-mono tabular-nums">
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                ~{formatTimecode(estimatedSec)} est.
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline">
                {draft.mode === "single"
                  ? draft.quality === "expressive"
                    ? "Expressive Studio"
                    : "Fast Draft"
                  : "Multi-speaker Studio"}
              </span>
            </div>

            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating || wordCount === 0}
              className="liquid-accent-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93829]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating...
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Generate Voiceover
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Column: Master Player & Voice Direction Inspector */}
        <aside
          aria-label="Output player and voice direction"
          className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4"
        >
          <WaveformPlayer
            take={currentTake}
            isGenerating={isGenerating}
            autoPlayKey={autoPlayKey}
          />

          <div className="liquid-glass divide-y divide-white/55 overflow-hidden rounded-[28px]">
            {/* Voice Selection (Single mode) */}
            {draft.mode === "single" && (
              <div className="p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                    Voice Persona
                  </h2>
                  <button
                    type="button"
                    onClick={() => onPreviewVoice(draft.selectedVoice)}
                    disabled={previewingVoiceId !== null || isGenerating}
                    className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#D93829] hover:text-[#BE2F21] disabled:opacity-50"
                  >
                    {previewingVoiceId === draft.selectedVoice ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    )}
                    Preview {draft.selectedVoice}
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {VOICE_PERSONAS.map((persona) => {
                    const selected = draft.selectedVoice === persona.id;
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() =>
                          onUpdateDraft({ selectedVoice: persona.id })
                        }
                        aria-pressed={selected}
                        title={`${persona.name} — ${persona.register}`}
                        className={`flex min-w-0 flex-col items-center gap-1 rounded-[16px] p-1 text-center transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[#D93829] sm:p-1.5 ${
                          selected
                            ? "liquid-dark-btn scale-[1.02] text-white"
                            : "text-[#475569] hover:-translate-y-0.5 hover:bg-white/55 hover:text-[#0F172A]"
                        }`}
                      >
                        <img
                          src={persona.portraitUrl}
                          alt={persona.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-[11px] object-cover object-top sm:h-10 sm:w-10 sm:rounded-[12px]"
                        />
                        <span className="max-w-full truncate text-[10.5px] font-medium sm:text-[11px]">
                          {persona.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Delivery Style Recipe */}
            <div className="p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="style-recipe-select"
                  className="font-display text-sm font-semibold text-[#0F172A]"
                >
                  Delivery Style
                </label>
                <span className="text-xs text-[#475569]">
                  Natural tone preset
                </span>
              </div>

              <GlassSelect
                id="style-recipe-select"
                value={draft.selectedStyleId}
                options={styleOptions}
                onChange={(nextStyleId) => {
                  const next = STYLE_RECIPES.find((r) => r.id === nextStyleId);
                  if (next) {
                    onUpdateDraft({
                      selectedStyleId: next.id,
                      customDirection: next.direction,
                      expressiveness: next.expressiveness,
                      pace: next.pace,
                    });
                  }
                }}
                sheetTitle="Delivery Style"
                ariaLabel="Delivery Style"
                triggerClassName="min-h-[42px]"
              />

              <label
                htmlFor="custom-direction"
                className="mt-3 block text-xs font-medium text-[#475569]"
              >
                Custom voice direction
              </label>
              <textarea
                id="custom-direction"
                rows={2}
                value={draft.customDirection}
                onChange={(e) =>
                  onUpdateDraft({ customDirection: e.target.value })
                }
                placeholder="Describe warmth, room feel, emotion, or subtle quirks..."
                className="liquid-glass-well mt-1.5 w-full resize-none rounded-[14px] px-3 py-2 text-xs leading-relaxed text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#0F172A]/30 focus:outline-none"
              />
            </div>

            {/* Expressiveness & Pacing Sliders */}
            <div className="space-y-4 p-4">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="expressiveness-slider"
                    className="font-medium text-[#0F172A]"
                  >
                    Expressiveness
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[#475569]">
                      {draft.expressiveness}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDraft({ expressiveness: defaultExpressiveness })
                      }
                      disabled={!isExpressivenessModified}
                      aria-label={`Reset Expressiveness to ${defaultExpressiveness}%`}
                      title={`Reset to preset default (${defaultExpressiveness}%)`}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                        isExpressivenessModified
                          ? "border border-[#D93829]/30 bg-red-50/85 text-[#D93829] hover:bg-red-100/80 active:scale-95"
                          : "cursor-default border border-transparent text-[#94A3B8] opacity-65"
                      }`}
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Reset
                    </button>
                  </div>
                </div>
                <input
                  id="expressiveness-slider"
                  type="range"
                  min={10}
                  max={100}
                  value={draft.expressiveness}
                  style={
                    {
                      "--slider-pct": `${Math.max(0, Math.min(100, expressivenessPct))}%`,
                    } as CSSProperties
                  }
                  onChange={(e) =>
                    onUpdateDraft({ expressiveness: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-[#64748B]">
                  <span>Understated</span>
                  {isExpressivenessModified && (
                    <span className="font-mono tabular-nums text-[#64748B]">
                      Default {defaultExpressiveness}%
                    </span>
                  )}
                  <span>Dynamic</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="pace-slider"
                    className="font-medium text-[#0F172A]"
                  >
                    Speaking Pace
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[#475569]">
                      {draft.pace}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateDraft({ pace: defaultPace })}
                      disabled={!isPaceModified}
                      aria-label={`Reset Speaking Pace to ${defaultPace}%`}
                      title={`Reset to preset default (${defaultPace}%)`}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                        isPaceModified
                          ? "border border-[#D93829]/30 bg-red-50/85 text-[#D93829] hover:bg-red-100/80 active:scale-95"
                          : "cursor-default border border-transparent text-[#94A3B8] opacity-65"
                      }`}
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Reset
                    </button>
                  </div>
                </div>
                <input
                  id="pace-slider"
                  type="range"
                  min={10}
                  max={95}
                  value={draft.pace}
                  style={
                    {
                      "--slider-pct": `${Math.max(0, Math.min(100, pacePct))}%`,
                    } as CSSProperties
                  }
                  onChange={(e) =>
                    onUpdateDraft({ pace: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-[#64748B]">
                  <span>Unhurried</span>
                  {isPaceModified && (
                    <span className="font-mono tabular-nums text-[#64748B]">
                      Default {defaultPace}%
                    </span>
                  )}
                  <span>Brisk</span>
                </div>
              </div>
            </div>

            {/* Language & Engine Quality */}
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                <label
                  htmlFor="language-select"
                  className="mb-1.5 block text-xs font-medium text-[#475569]"
                >
                  Accent / Language
                </label>
                <GlassSelect
                  id="language-select"
                  value={draft.language}
                  options={languageOptions}
                  onChange={(nextLang) => onUpdateDraft({ language: nextLang })}
                  sheetTitle="Accent / Language"
                  ariaLabel="Accent / Language"
                  triggerClassName="min-h-[42px] px-3 py-2 text-xs font-medium"
                />
              </div>

              {draft.mode === "single" && (
                <div>
                  <label
                    htmlFor="quality-select"
                    className="mb-1.5 block text-xs font-medium text-[#475569]"
                  >
                    Voice Mode
                  </label>
                  <GlassSelect
                    id="quality-select"
                    value={draft.quality}
                    options={qualityOptions}
                    onChange={(nextQuality) =>
                      onUpdateDraft({ quality: nextQuality })
                    }
                    sheetTitle="Voice Mode"
                    ariaLabel="Voice Mode"
                    triggerClassName="min-h-[42px] px-3 py-2 text-xs font-medium"
                  />
                </div>
              )}
            </div>

            <div className="bg-white/25 px-4 py-3">
              <p className="text-[11px] leading-relaxed text-[#475569]">
                <span className="font-semibold text-[#0F172A]">Active direction: </span>
                {liveDirectionPreview}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
