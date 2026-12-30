import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const ALLOWED_VOICES = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);
const ALLOWED_LANGUAGES = new Set([
  "en-US",
  "en-GB",
  "en-AU",
  "bn-BD",
  "bn-IN",
  "es-ES",
  "fr-FR",
  "de-DE",
  "it-IT",
  "pt-BR",
  "ja-JP",
  "hi-IN",
]);

const MAX_SCRIPT_CHARS = 6000;
const MAX_STYLE_CHARS = 400;
const MAX_TURNS = 40;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface DialogueTurnPayload {
  speaker: string;
  text: string;
  style?: string;
}

interface SpeakerConfigPayload {
  speaker: string;
  voice: string;
}

function getSafeErrorPayload(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message:
        "No API key is configured yet. Check your key in Settings > Secrets.",
    };
  }

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 403,
      message:
        "Speech generation couldn't authenticate. Please check your API key in Settings > Secrets.",
    };
  }

  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached for speech generation. Please wait a moment and try again.",
    };
  }

  if (lower.includes("400") || lower.includes("invalid_argument")) {
    return {
      status: 400,
      message:
        "The script or voice settings couldn't be processed. Try shortening the script or adjusting your direction.",
    };
  }

  return {
    status: 502,
    message: "Audio generation failed upstream. Please try again in a moment.",
  };
}

function estimateDurationFromText(text: string): number {
  const clean = text
    .replace(/<[^>]+>/g, " ")
    .replace(/\|[^|]+\|/g, " ")
    .replace(/[.…—–\-।]+/g, " ")
    .trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  return Math.max(1, Math.round((words / 145) * 60));
}

function buildApp() {
  const app = express();
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
  app.use(express.json({ limit: "1mb" }));
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({ error: "Invalid JSON request body." });
        return;
      }
      next(err);
    }
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const body = req.body ?? {};
      const mode = body.mode === "dialogue" ? "dialogue" : "single";
      const quality = body.quality === "fast" ? "fast" : "expressive";
      const language =
        typeof body.language === "string" && ALLOWED_LANGUAGES.has(body.language)
          ? body.language
          : "en-US";
      const baseStyle =
        typeof body.style === "string"
          ? body.style.trim().slice(0, MAX_STYLE_CHARS)
          : "";

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "Speech generation requires a configured API key in Settings > Secrets.",
        });
        return;
      }

      if (mode === "single") {
        const script = typeof body.script === "string" ? body.script.trim() : "";
        const voice =
          typeof body.voice === "string" && ALLOWED_VOICES.has(body.voice)
            ? body.voice
            : "Kore";

        if (!script) {
          res.status(400).json({ error: "Please enter a script to voice." });
          return;
        }
        if (script.length > MAX_SCRIPT_CHARS) {
          res.status(400).json({
            error: `Script is too long (max ${MAX_SCRIPT_CHARS.toLocaleString()} characters).`,
          });
          return;
        }

        const model =
          quality === "fast"
            ? "gemini-3.8-flash-lite-tts"
            : "gemini-3.8-flash-tts";

        const naturalStyle =
          baseStyle ||
          "Warm, natural, conversational human delivery with organic pacing, subtle breath variation, and authentic phrasing. Never robotic or flat.";

        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: "text",
              text: script,
              annotations: [
                {
                  type: "speech_metadata",
                  style: naturalStyle,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                language,
                voice,
              },
            ],
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (!audio?.data) {
          res.status(502).json({
            error: "No audio data was returned for this script. Please try again.",
          });
          return;
        }

        res.json({
          audioBase64: audio.data,
          mimeType: audio.mime_type || "audio/wav",
          model,
          durationEstimateSec: estimateDurationFromText(script),
        });
        return;
      }

      // Multi-speaker dialogue mode (uses gemini-3.8-flash-tts)
      const rawTurns = Array.isArray(body.turns) ? body.turns : [];
      const rawSpeakers = Array.isArray(body.speakers) ? body.speakers : [];

      if (rawTurns.length === 0) {
        res.status(400).json({ error: "Add at least one dialogue line." });
        return;
      }
      if (rawTurns.length > MAX_TURNS) {
        res.status(400).json({
          error: `Please keep dialogue scripts under ${MAX_TURNS} turns.`,
        });
        return;
      }

      const speakerMap = new Map<string, string>();
      const speakerConfigs: SpeakerConfigPayload[] = [];
      for (const s of rawSpeakers.slice(0, 6)) {
        const name = typeof s?.speaker === "string" ? s.speaker.trim().slice(0, 40) : "";
        const voice =
          typeof s?.voice === "string" && ALLOWED_VOICES.has(s.voice)
            ? s.voice
            : "Puck";
        if (name && !speakerMap.has(name)) {
          speakerMap.set(name, voice);
          speakerConfigs.push({ speaker: name, voice });
        }
      }

      const validTurns: DialogueTurnPayload[] = [];
      let totalChars = 0;

      for (const t of rawTurns) {
        const speaker = typeof t?.speaker === "string" ? t.speaker.trim().slice(0, 40) : "";
        const text = typeof t?.text === "string" ? t.text.trim() : "";
        const style =
          typeof t?.style === "string"
            ? t.style.trim().slice(0, MAX_STYLE_CHARS)
            : "";

        if (!speaker || !text) {
          continue;
        }
        totalChars += text.length;
        if (totalChars > MAX_SCRIPT_CHARS) {
          res.status(400).json({
            error: `Dialogue script is too long (max ${MAX_SCRIPT_CHARS.toLocaleString()} characters).`,
          });
          return;
        }
        if (!speakerMap.has(speaker)) {
          const fallbackVoice = speakerConfigs.length % 2 === 0 ? "Puck" : "Kore";
          speakerMap.set(speaker, fallbackVoice);
          speakerConfigs.push({ speaker, voice: fallbackVoice });
        }
        validTurns.push({ speaker, text, style });
      }

      if (validTurns.length === 0) {
        res.status(400).json({ error: "Enter text for at least one speaker line." });
        return;
      }

      const inputBlocks = validTurns.map((turn) => ({
        type: "text" as const,
        text: `${turn.speaker}: ${turn.text}`,
        annotations: [
          {
            type: "speech_metadata" as const,
            speaker: turn.speaker,
            style:
              turn.style ||
              baseStyle ||
              "Natural, unscripted-sounding conversational delivery with authentic cadence.",
          },
        ],
      }));

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-tts",
        input: inputBlocks,
        response_format: { type: "audio" },
        generation_config: {
          speech_config: {
            speakers: speakerConfigs,
          },
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({
          error: "No audio data was returned for this dialogue. Please try again.",
        });
        return;
      }

      const combinedText = validTurns.map((t) => t.text).join(" ");
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        model: "gemini-3.8-flash-tts",
        durationEstimateSec: estimateDurationFromText(combinedText),
      });
    } catch (err) {
      const safe = getSafeErrorPayload(err);
      console.error("[tts]", safe.status, err instanceof Error ? err.name : "Error");
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.post("/api/humanize", async (req, res) => {
    try {
      const body = req.body ?? {};
      const script = typeof body.script === "string" ? body.script.trim() : "";
      const mode = body.mode === "dialogue" ? "dialogue" : "single";
      const goal =
        typeof body.goal === "string"
          ? body.goal.trim().slice(0, 200)
          : "Warm, natural voiceover";

      if (!script) {
        res.status(400).json({ error: "Write a draft script first." });
        return;
      }
      if (script.length > MAX_SCRIPT_CHARS) {
        res.status(400).json({
          error: `Script is too long (max ${MAX_SCRIPT_CHARS.toLocaleString()} characters).`,
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "Script rewriting requires a configured API key in Settings > Secrets.",
        });
        return;
      }

      const systemInstruction =
        mode === "dialogue"
          ? [
              "You are a veteran podcast and radio dialogue editor.",
              "Rewrite the user's draft script so it sounds unmistakably spoken aloud by real people—not read off a page or generated by a bot.",
              "CRITICAL: Always keep the rewritten script in the exact same language as the input draft (for example, if the draft is in Bangla/Bengali, write natural spoken Bangla using authentic everyday words and phrasing).",
              "Keep every speaker line in the exact format `SpeakerName: line` (preserving speaker names).",
              "Use natural contractions (don't, it's, we're in English, or natural colloquial spoken Bangla), varied sentence lengths, realistic ellipses (...) or em-dashes for micro-pauses, and occasional subtle vocal cues: `<breath>`, `<laugh>`, `<sigh>`, `<gasp>`, or inline backchanneling like `|yeah|` or `|mhm|`.",
              "Don't overdo tags—place them only where a real person would naturally breathe, react, or laugh.",
              "Preserve all key facts and meaning from the user's script.",
              "Return JSON matching the requested schema.",
            ].join(" ")
          : [
              "You are a veteran documentary, mystery, and commercial voiceover director.",
              "Rewrite the user's draft script so it sounds completely natural, warm, and human when spoken aloud—never stiff, corporate, or robotic.",
              "CRITICAL: Always keep the rewritten script in the exact same language as the input draft (for example, if the draft is in Bangla/Bengali, write rich, evocative spoken Bangla).",
              "Use natural phrasing, varied short-and-medium sentence rhythm, spoken punctuation (em-dashes and ellipses for real breathing room), and tasteful sparse vocal cues (`<breath>`, subtle `<laugh>`, `<gasp>`, or `<sigh>` only if emotionally fitting).",
              "Preserve the original message, facts, and rough length.",
              "Return JSON matching the requested schema.",
            ].join(" ");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: `Delivery goal: ${goal}\n\nDraft script:\n${script}`,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              script: {
                type: "string",
                description:
                  "The rewritten, naturally spoken script ready for TTS.",
              },
              suggestedStyle: {
                type: "string",
                description:
                  "A concise 1-sentence acoustic delivery direction (tone, warmth, pace, energy) to avoid sounding robotic.",
              },
              changes: {
                type: "array",
                items: { type: "string" },
                description: "Up to 3 short notes on what made it sound more natural.",
              },
            },
            required: ["script", "suggestedStyle", "changes"],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || "";
      if (!raw) {
        res.status(502).json({
          error: "Could not rewrite the script right now. Please try again.",
        });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        script: typeof parsed.script === "string" ? parsed.script : script,
        suggestedStyle:
          typeof parsed.suggestedStyle === "string" ? parsed.suggestedStyle : "",
        changes: Array.isArray(parsed.changes)
          ? parsed.changes.filter((c: unknown) => typeof c === "string").slice(0, 3)
          : [],
      });
    } catch (err) {
      const safe = getSafeErrorPayload(err);
      console.error("[humanize]", safe.status, err instanceof Error ? err.name : "Error");
      res.status(safe.status).json({ error: safe.message });
    }
  });

  app.use("/api/*", (_req, res) => {
    res.status(404).json({ error: "API route not found." });
  });

  return app;
}

async function start() {
  const app = buildApp();
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === "true"
            ? false
            : { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Cadence server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
