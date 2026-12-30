import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDeliveryStyle,
  computeWaveformPeaksFromWav,
  countSpokenWords,
  estimateSpeechDurationSec,
  formatScriptFromTurns,
  formatTimecode,
  insertCueAtCursor,
  parseDialogueLines,
  sanitizeFileName,
} from "./scriptUtils";

test("parseDialogueLines splits speaker prefixes and merges continuation lines", () => {
  const input = `Alex: Hey there! <breath> Welcome back.\nGlad you joined us.\n\nSam: |yeah| It's good to be here.`;
  const turns = parseDialogueLines(input);
  assert.equal(turns.length, 2);
  assert.equal(turns[0].speaker, "Alex");
  assert.equal(turns[0].text, "Hey there! <breath> Welcome back. Glad you joined us.");
  assert.equal(turns[1].speaker, "Sam");
  assert.equal(turns[1].text, "|yeah| It's good to be here.");
});

test("formatScriptFromTurns round-trips non-empty turns", () => {
  const formatted = formatScriptFromTurns([
    { id: "1", speaker: "Alex", text: "First line." },
    { id: "2", speaker: "Sam", text: "   " },
    { id: "3", speaker: "Sam", text: "Second line." },
  ]);
  assert.equal(formatted, "Alex: First line.\n\nSam: Second line.");
});

test("insertCueAtCursor adds smart spacing around vocal cues and keeps ellipsis tight", () => {
  const res1 = insertCueAtCursor("Hello world", 5, 5, "<breath>");
  assert.equal(res1.value, "Hello <breath> world");
  assert.equal(res1.cursor, "Hello <breath>".length);

  const res2 = insertCueAtCursor("Wait for it", 4, 4, "...");
  assert.equal(res2.value, "Wait... for it");
});

test("countSpokenWords ignores vocal cue tags and backchannel delimiters", () => {
  assert.equal(countSpokenWords("Hello <breath> |yeah| world... right?"), 3);
  assert.equal(countSpokenWords("   "), 0);
});

test("estimateSpeechDurationSec scales inversely with pace and adds cue pauses", () => {
  const text = "This is a clear natural sentence with a few spoken words. ".repeat(4);
  const slow = estimateSpeechDurationSec(text, 10);
  const fast = estimateSpeechDurationSec(text, 90);
  assert.ok(slow > fast, `Expected slow (${slow}s) > fast (${fast}s)`);

  const withCues = estimateSpeechDurationSec(`${text} <breath> <laugh> ...`, 50);
  const withoutCues = estimateSpeechDurationSec(text, 50);
  assert.ok(withCues > withoutCues);
});

test("formatTimecode pads minutes and seconds", () => {
  assert.equal(formatTimecode(0), "00:00");
  assert.equal(formatTimecode(7.9), "00:07");
  assert.equal(formatTimecode(125), "02:05");
  assert.equal(formatTimecode(-4), "00:00");
});

test("buildDeliveryStyle prioritizes custom direction and includes human cadence guidance", () => {
  const style = buildDeliveryStyle(
    "Documentary narrator",
    "Late-night radio host speaking softly close to the mic",
    80,
    20
  );
  assert.ok(style.includes("Late-night radio host speaking softly close to the mic"));
  assert.ok(style.includes("dynamic pitch variation"));
  assert.ok(style.includes("unhurried"));
  assert.ok(style.includes("avoid monotone or robotic cadence"));
});

test("sanitizeFileName creates clean .wav download names", () => {
  assert.equal(sanitizeFileName("Product Launch: Take 1!"), "product-launch-take-1.wav");
  assert.equal(sanitizeFileName("   "), "cadence-voiceover.wav");
});

test("computeWaveformPeaksFromWav extracts accurate duration and normalized peaks", () => {
  // Build a tiny valid 24kHz mono 16-bit PCM WAV buffer (0.5s sine wave)
  const sampleRate = 24000;
  const numSamples = 12000;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const env = i < numSamples / 2 ? 0.25 : 0.9;
    const val = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 28000 * env);
    buf.writeInt16LE(val, 44 + i * 2);
  }

  const { peaks, durationSec } = computeWaveformPeaksFromWav(buf.toString("base64"), 32);
  assert.equal(peaks.length, 32);
  assert.ok(Math.abs(durationSec - 0.5) < 0.01);
  assert.ok(peaks[24] > peaks[4], "Loud second half should have higher waveform peaks than quiet first half");
});

test("parseDialogueLines and countSpokenWords support Bengali script and dari punctuation", () => {
  const bnDialogue = "রাহুল: <breath> রাত ঠিক বারোটা বাজে।\n\nমায়া: দরজায় কে যেন নক করল...";
  const turns = parseDialogueLines(bnDialogue);
  assert.equal(turns.length, 2);
  assert.equal(turns[0].speaker, "রাহুল");
  assert.equal(turns[1].speaker, "মায়া");
  assert.equal(countSpokenWords("রাত ঠিক বারোটা বাজে। <breath> ..."), 4);
  assert.equal(sanitizeFileName("রাতের রহস্য"), "cadence-voiceover.wav");
});

test("computeWaveformPeaksFromWav handles corrupt base64 safely without throwing", () => {
  const result = computeWaveformPeaksFromWav("%%%not-valid-base64%%%", 24);
  assert.equal(result.peaks.length, 24);
  assert.equal(result.durationSec, 0);
});
