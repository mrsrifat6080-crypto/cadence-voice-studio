import { useState } from "react";
import { ArrowUpRight, Loader2, Play, Square } from "lucide-react";
import {
  STORY_CHARACTERS,
  STYLE_RECIPES,
  VOICE_PERSONAS,
} from "../data/presets";
import type {
  StoryCharacter,
  StyleRecipe,
  VoiceId,
  VoicePersona,
} from "../types";
import { ErrorBanner } from "./ErrorBanner";

interface VoiceLibraryViewProps {
  previewingKey: string | null;
  playingKey: string | null;
  errorMessage: string | null;
  onDismissError: () => void;
  onPreviewVoice: (voiceId: VoiceId) => void;
  onPreviewCharacter: (
    character: StoryCharacter,
    lang: "bn-BD" | "en-US"
  ) => void;
  onStopPreview: () => void;
  onUseVoice: (persona: VoicePersona) => void;
  onUseCharacter: (character: StoryCharacter, lang: "bn-BD" | "en-US") => void;
  onUseRecipe: (recipe: StyleRecipe) => void;
}

export function VoiceLibraryView({
  previewingKey,
  playingKey,
  errorMessage,
  onDismissError,
  onPreviewVoice,
  onPreviewCharacter,
  onStopPreview,
  onUseVoice,
  onUseCharacter,
  onUseRecipe,
}: VoiceLibraryViewProps) {
  const [sampleLang, setSampleLang] = useState<"bn-BD" | "en-US">("bn-BD");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | "explainer" | "story"
  >("all");

  const visibleCharacters = STORY_CHARACTERS.filter((char) => {
    if (categoryFilter === "all") return true;
    if (categoryFilter === "explainer") return char.category === "explainer";
    return char.category === "mystery" || char.category === "storytelling";
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mb-8 border-b border-white/60 pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-[30px]">
          Voice Library
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#475569]">
          Audition explainer, storytelling, and mystery characters in Bangla or English, alongside our {VOICE_PERSONAS.length} base studio voices and delivery recipes.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6">
          <ErrorBanner message={errorMessage} onDismiss={onDismissError} />
        </div>
      )}

      {/* Explainer, Storytelling & Mystery Characters */}
      <section aria-labelledby="characters-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="characters-heading"
              className="font-display text-lg font-semibold text-[#0F172A]"
            >
              Voice Characters
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Tuned for clear explainers, tech briefings, history, folklore, and suspense narration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Character category filter"
              className="liquid-track inline-flex items-center gap-1 rounded-full p-1"
            >
              {(
                [
                  { id: "all", label: "All (6)" },
                  { id: "explainer", label: "Explainer" },
                  { id: "story", label: "Story & Mystery" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-out ${
                    categoryFilter === tab.id
                      ? "liquid-thumb text-[#0F172A]"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              role="tablist"
              aria-label="Character preview language"
              className="liquid-track inline-flex items-center gap-1 rounded-full p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sampleLang === "bn-BD"}
                onClick={() => setSampleLang("bn-BD")}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ease-out ${
                  sampleLang === "bn-BD"
                    ? "liquid-thumb text-[#0F172A]"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sampleLang === "en-US"}
                onClick={() => setSampleLang("en-US")}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ease-out ${
                  sampleLang === "en-US"
                    ? "liquid-thumb text-[#0F172A]"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        <div
          key={categoryFilter}
          className="liquid-mode-enter grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleCharacters.map((char) => {
            const key = `char-${char.id}-${sampleLang}`;
            const isLoading = previewingKey === key;
            const isPlaying = playingKey === key;
            const quote =
              sampleLang === "bn-BD" ? char.banglaSample : char.englishSample;

            return (
              <article
                key={char.id}
                className="liquid-glass flex flex-col overflow-hidden rounded-[26px] p-2 transition-transform duration-200 ease-out hover:-translate-y-0.5"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#0F172A]">
                  <img
                    src={char.portraitUrl}
                    alt={`${char.name} storytelling narrator portrait`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="text-[11px] font-medium text-white/80">
                      {char.vibe} · Base {char.baseVoice}
                    </p>
                    <h3 className="font-display mt-0.5 text-lg font-semibold leading-snug">
                      {char.name}{" "}
                      <span className="text-sm font-normal text-white/85">
                        ({char.banglaName})
                      </span>
                    </h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-3">
                  <p className="text-xs leading-relaxed text-[#475569]">
                    {char.description}
                  </p>

                  <p
                    key={sampleLang}
                    className="liquid-mode-enter liquid-glass-well mt-3 flex-1 rounded-[16px] p-3 text-xs leading-relaxed text-[#1E293B]"
                  >
                    “{quote}”
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-white/55 pt-3 text-[11px] text-[#475569]">
                    <span className="font-mono tabular-nums">
                      Energy {char.expressiveness}% · Pace {char.pace}%
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {sampleLang === "bn-BD" ? "বাংলা (BD)" : "English (US)"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isPlaying
                          ? onStopPreview()
                          : onPreviewCharacter(char, sampleLang)
                      }
                      disabled={previewingKey !== null && !isLoading}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium transition-all disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                        isPlaying
                          ? "border border-[#D93829]/60 bg-red-50/80 text-[#D93829]"
                          : "liquid-control text-[#0F172A]"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isPlaying ? (
                        <Square
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                      ) : (
                        <Play
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                      )}
                      {isLoading ? "Loading" : isPlaying ? "Stop" : "Sample"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUseCharacter(char, sampleLang)}
                      className="liquid-accent-btn inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#D93829]"
                    >
                      Use Character
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5 Studio Voices */}
      <section aria-labelledby="voices-heading" className="mt-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2
            id="voices-heading"
            className="font-display text-lg font-semibold text-[#0F172A]"
          >
            Base Studio Voices
          </h2>
          <span className="text-xs text-[#475569]">
            {VOICE_PERSONAS.length} expressive voices · Live sample preview
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {VOICE_PERSONAS.map((persona) => {
            const key = `voice-${persona.id}`;
            const isLoading = previewingKey === key;
            const isPlaying = playingKey === key;
            return (
              <article
                key={persona.id}
                className="liquid-glass flex flex-col overflow-hidden rounded-[24px] p-2 transition-transform duration-200 ease-out hover:-translate-y-0.5"
              >
                <div className="aspect-square w-full overflow-hidden rounded-[18px] bg-[#E2E8F0]">
                  <img
                    src={persona.portraitUrl}
                    alt={`Portrait representing the ${persona.name} studio voice`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-1 flex-col p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      {persona.name}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#475569]">
                    {persona.register}
                  </p>
                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#475569]">
                    {persona.character}
                  </p>

                  <p className="mt-3 border-t border-white/55 pt-2.5 text-[11px] text-[#64748B]">
                    Best for {persona.bestFor.toLowerCase()}
                  </p>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isPlaying ? onStopPreview() : onPreviewVoice(persona.id)
                      }
                      disabled={previewingKey !== null && !isLoading}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium transition-all disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#D93829] ${
                        isPlaying
                          ? "border border-[#D93829]/60 bg-red-50/80 text-[#D93829]"
                          : "liquid-control text-[#0F172A]"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isPlaying ? (
                        <Square
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                      ) : (
                        <Play
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                      )}
                      {isLoading ? "Loading" : isPlaying ? "Stop" : "Sample"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUseVoice(persona)}
                      className="liquid-dark-btn inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#D93829]"
                    >
                      Use Voice
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Delivery Recipes */}
      <section aria-labelledby="recipes-heading" className="mt-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2
            id="recipes-heading"
            className="font-display text-lg font-semibold text-[#0F172A]"
          >
            Delivery Recipes
          </h2>
          <span className="text-xs text-[#475569]">
            Pre-tuned phrasing & pacing setups
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STYLE_RECIPES.map((recipe, idx) => (
            <article
              key={recipe.id}
              className="liquid-glass flex flex-col rounded-[24px] p-5 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#475569]">
                    {String(idx + 1).padStart(2, "0")}. Paired with{" "}
                    {recipe.bestVoice}
                  </p>
                  <h3 className="font-display mt-1 text-base font-semibold text-[#0F172A]">
                    {recipe.name}
                  </h3>
                </div>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                {recipe.summary}
              </p>

              <p className="liquid-glass-well mt-3 flex-1 rounded-[16px] p-3 text-xs italic leading-relaxed text-[#334155]">
                “
                {sampleLang === "bn-BD" && recipe.banglaSampleScript
                  ? recipe.banglaSampleScript
                  : recipe.sampleScript}
                ”
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-white/55 pt-3.5 text-xs text-[#475569]">
                <span className="font-mono tabular-nums">
                  Energy {recipe.expressiveness}% · Pace {recipe.pace}%
                </span>

                <button
                  type="button"
                  onClick={() => onUseRecipe(recipe)}
                  className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#D93829] transition-colors hover:text-[#BE2F21] focus-visible:outline-2 focus-visible:outline-[#D93829]"
                >
                  Open in Studio
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
