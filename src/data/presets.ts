import type { StoryCharacter, StyleRecipe, VoicePersona } from "../types";
import type { DialogueTurn } from "../utils/scriptUtils";

export const STUDIO_MIC_IMAGE =
  "/src/assets/images/studio_condenser_mic_1798639589550.jpg";

export const LANGUAGE_OPTIONS = [
  { code: "en-US", label: "English (US)" },
  { code: "bn-BD", label: "বাংলা (বাংলাদেশ)" },
  { code: "bn-IN", label: "বাংলা (ভারত)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "en-AU", label: "English (AU)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "it-IT", label: "Italian" },
  { code: "pt-BR", label: "Portuguese (BR)" },
  { code: "ja-JP", label: "Japanese" },
  { code: "hi-IN", label: "Hindi" },
] as const;

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: "Kore",
    name: "Kore",
    register: "Warm alto · Balanced",
    character: "Grounded, thoughtful, quietly confident without sounding rehearsed.",
    bestFor: "Documentary narration, explainers, product films",
    portraitUrl: "/src/assets/images/voice_portrait_kore_1798639588808.jpg",
    sampleLine:
      "<breath> Here's the funny part about good design... you rarely notice it while it's working. You just feel that everything makes sense.",
    defaultStyle:
      "Warm, calm, conversational documentary host with subtle breath pauses and effortless pacing",
  },
  {
    id: "Puck",
    name: "Puck",
    register: "Light tenor · Lively",
    character: "Approachable, curious, easy conversational energy with a natural smile.",
    bestFor: "Podcasts, YouTube essays, casual walkthroughs",
    portraitUrl: "/src/assets/images/voice_portrait_puck_1798639589583.jpg",
    sampleLine:
      "Okay, wait—before we jump ahead, <laugh> let me show you the tiny detail that completely changed how I think about this.",
    defaultStyle:
      "Friendly, quick-witted podcast host speaking naturally to a single friend across the table",
  },
  {
    id: "Charon",
    name: "Charon",
    register: "Deep baritone · Composed",
    character: "Rich, steady chest tone with unhurried authority and natural gravity.",
    bestFor: "Long-form stories, trailers, museum audio guides",
    portraitUrl: "/src/assets/images/voice_portrait_charon_1798639590988.jpg",
    sampleLine:
      "<breath> Every winter, the harbor freezes from the inside out... and for three quiet weeks, the only sound you hear is the tide shifting underneath.",
    defaultStyle:
      "Measured, resonant storyteller with intimate studio mic presence and gentle dynamic contrast",
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    register: "Mid baritone · Focused",
    character: "Crisp articulation with direct, confident punch and real emotional range.",
    bestFor: "Brand launches, sports recaps, dramatic reads",
    portraitUrl: "/src/assets/images/voice_portrait_fenrir_1798639591781.jpg",
    sampleLine:
      "Most people wait for the right moment to start. <breath> Truth is, momentum usually shows up right after your first honest attempt.",
    defaultStyle:
      "Focused, persuasive narrator with crisp timing, purposeful pauses, and genuine conviction",
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    register: "Clear soprano · Bright",
    character: "Airy, articulate, welcoming tone that stays light even on dense material.",
    bestFor: "Onboarding guides, editorial ads, thoughtful podcasts",
    portraitUrl: "/src/assets/images/voice_portrait_zephyr_1798639590654.jpg",
    sampleLine:
      "<breath> Take a quick second to look around. Once you strip away the clutter, your whole morning feels a little quieter... and way easier to plan.",
    defaultStyle:
      "Bright, warm, articulate storyteller with soft natural inflections and smiling warmth",
  },
  {
    id: "Aoede",
    name: "Aoede",
    register: "Mid soprano · Breezy",
    character: "Easygoing, relaxed, effortlessly natural flow with warm conversational poise.",
    bestFor: "Lifestyle podcasts, essays, calm explainer intros",
    portraitUrl: "/src/assets/images/voice_portrait_aoede_1798707914485.jpg",
    sampleLine:
      "<breath> Sometimes the best ideas show up when you stop chasing them... right in the middle of a quiet walk with your phone left on the desk.",
    defaultStyle:
      "Breezy, relaxed, unhurried podcast host speaking naturally with gentle warmth and authentic micro-pauses",
  },
  {
    id: "Leda",
    name: "Leda",
    register: "Light soprano · Youthful",
    character: "Fresh, curious, lively pacing that brings upbeat clarity to quick scripts.",
    bestFor: "Social reels, quick explainers, friendly onboarding",
    portraitUrl: "/src/assets/images/voice_portrait_leda_1798707915657.jpg",
    sampleLine:
      "Okay, this trick saves way more time than it should! <laugh> Once you tap it once, you'll wonder why nobody mentioned it sooner.",
    defaultStyle:
      "Youthful, bright, naturally expressive creator speaking with upbeat clarity and zero forced hype",
  },
  {
    id: "Orus",
    name: "Orus",
    register: "Low baritone · Firm",
    character: "Steady, composed authority with crisp diction and calm, grounded weight.",
    bestFor: "News briefs, deep documentaries, authoritative explainers",
    portraitUrl: "/src/assets/images/voice_portrait_orus_1798707915406.jpg",
    sampleLine:
      "<breath> When the report finally went public on Tuesday, nobody expected the second chapter. That single footnote rewrote the entire timeline.",
    defaultStyle:
      "Calm, firm, authoritative documentary presenter with measured cadence, crisp articulation, and steady presence",
  },
  {
    id: "Sulafat",
    name: "Sulafat",
    register: "Warm mezzo · Rich",
    character: "Deeply empathetic, velvety tone built for intimate storytelling and emotion.",
    bestFor: "Audiobooks, Bangla & English fiction, heartfelt brand films",
    portraitUrl: "/src/assets/images/voice_portrait_sulafat_1798707917041.jpg",
    sampleLine:
      "<breath> She folded the letter neatly along its old crease... <sigh> and realized she wasn't really afraid of leaving anymore, only of forgetting the sound of rain on that roof.",
    defaultStyle:
      "Warm, velvety, deeply empathetic storyteller with close mic intimacy, soft swells, and soulful pauses",
  },
  {
    id: "Alnilam",
    name: "Alnilam",
    register: "Mid-low baritone · Confident",
    character: "Clear, poised, modern confidence with effortless rhythm for tech and business.",
    bestFor: "Tech reviews, keynote scripts, modern product explainers",
    portraitUrl: "/src/assets/images/voice_portrait_alnilam_1798707917052.jpg",
    sampleLine:
      "Speed is easy to measure. <breath> What actually sets great tools apart is how calm your focus feels an hour into real work.",
    defaultStyle:
      "Confident, crisp, modern presenter with clean studio articulation, balanced warmth, and purposeful timing",
  },
];

export const STORY_CHARACTERS: StoryCharacter[] = [
  {
    id: "midnight-mystery",
    name: "Midnight Mystery",
    banglaName: "রহস্যময় কথক",
    vibe: "Noir mystery · Slow suspense",
    baseVoice: "Charon",
    portraitUrl: "/src/assets/images/char_midnight_mystery_1798640494042.jpg",
    description:
      "Deep, hushed nocturnal narrator with deliberate pauses that keep listeners leaning closer into every clue.",
    direction:
      "Deep, hushed, mysterious midnight storyteller speaking close to the microphone; slow dramatic pauses, restrained tension, rich warm chest resonance, never rushing the reveal",
    expressiveness: 72,
    pace: 26,
    defaultLanguage: "bn-BD",
    englishSample:
      "<breath> The porch light stayed on every night at eleven... even after the house went quiet ten years ago. <sigh> Nobody in town ever asked why—until the old postman found a new letter waiting inside.",
    banglaSample:
      "<breath> রাত ঠিক বারোটা বাজে... পুরো পাড়া নিস্তব্ধ। তবুও পুরোনো বাড়ির ওপরতলার জানালায় প্রতি রাতে একই আলো জ্বলে ওঠে। <sigh> কেউ জানে না, ওখানে কে অপেক্ষা করছে... কিন্তু সেদিন দরজায় একটা চিঠি পড়ে ছিল।",
    category: "mystery",
  },
  {
    id: "fireside-storyteller",
    name: "Fireside Storyteller",
    banglaName: "গল্পের আসর",
    vibe: "Warm folklore · Soulful narration",
    baseVoice: "Kore",
    portraitUrl: "/src/assets/images/char_fireside_storyteller_1798640496469.jpg",
    description:
      "Gentle, expressive narrator built for Bengali literature, fairy tales, bedtime stories, and emotional storytelling.",
    direction:
      "Warm, soulful literary storyteller with gentle emotional swells, melodic natural rhythm, intimate closeness, and affectionate pauses between vivid images",
    expressiveness: 68,
    pace: 34,
    defaultLanguage: "bn-BD",
    englishSample:
      "<breath> When the monsoon rain finally softened over the courtyard, my grandmother opened the brass trunk... and every folded letter inside still carried the scent of cedar and forgotten summers.",
    banglaSample:
      "<breath> বর্ষার সন্ধ্যাটা যখন ধীরে ধীরে নেমে আসত, দাদু বারান্দার কাঠের চেয়ারে বসে গল্প শুরু করতেন... <sigh> বাইরে ঝমঝম বৃষ্টির শব্দ, আর ভেতরে এক অদ্ভুত উষ্ণতা—যেন সময়টা তখন থমকে যেত।",
    category: "storytelling",
  },
  {
    id: "shadow-chronicler",
    name: "Shadow Chronicler",
    banglaName: "রাতের রহস্য",
    vibe: "Dark thriller · Supernatural tension",
    baseVoice: "Fenrir",
    portraitUrl: "/src/assets/images/char_shadow_chronicler_1798640494656.jpg",
    description:
      "Low, magnetic thriller voice ideal for horror fiction, unsolved mysteries, true-crime scripts, and dark documentaries.",
    direction:
      "Low, gripping suspense narrator with razor-sharp articulation, quiet dread beneath calm delivery, subtle hushed emphasis before plot twists, and chilling stillness in every pause",
    expressiveness: 78,
    pace: 30,
    defaultLanguage: "bn-BD",
    englishSample:
      "Everyone remembers hearing the footsteps. <breath> That's not the strange part. <gasp> The strange part... is that the hallway camera recorded an empty floor the entire time.",
    banglaSample:
      "সবাই সেই পায়ের শব্দটা শুনেছিল। <breath> কিন্তু আসল অবাক করা ব্যাপারটা সেটা নয়। <gasp> সিসিটিভি ফুটেজ খুলে দেখা গেল... পুরো করিডোরটা তখন একদম ফাঁকা ছিল।",
    category: "mystery",
  },
  {
    id: "curious-explainer",
    name: "Curious Explainer",
    banglaName: "সহজ ব্যাখ্যাকারী",
    vibe: "Science & YouTube explainer · Crisp curiosity",
    baseVoice: "Zephyr",
    portraitUrl: "/src/assets/images/char_curious_explainer_1798657357254.jpg",
    description:
      "Bright, engaging explainer voice that turns complex science, psychology, and everyday mysteries into clear, memorable stories.",
    direction:
      "Curious, warm, energetic YouTube explainer host with crisp diction, buoyant melodic inflection, and brief thoughtful pauses right before each key insight",
    expressiveness: 68,
    pace: 56,
    defaultLanguage: "bn-BD",
    englishSample:
      "Wait—have you ever wondered why airplane windows are never square? <breath> Sharp corners quietly trap pressure until tiny cracks form... so one simple curve keeps the whole cabin safe at thirty-five thousand feet.",
    banglaSample:
      "আচ্ছা, কখনো ভেবে দেখেছেন উড়োজাহাজের জানালাগুলো কেন কখনো চারকোনা হয় না? <breath> আসলে তীক্ষ্ণ কোণায় বাতাসের চাপ জমে গিয়ে ফাটল ধরতে পারে... তাই ওই একটা ছোট্ট বাঁকই পুরো বিমানকে নিরাপদ রাখে।",
    category: "explainer",
  },
  {
    id: "tech-briefing",
    name: "Tech Briefing",
    banglaName: "টেক বিশ্লেষক",
    vibe: "Modern tech explainer · Sharp & clear",
    baseVoice: "Fenrir",
    portraitUrl: "/src/assets/images/char_tech_briefing_1798657357786.jpg",
    description:
      "Crisp, modern tech narrator tailored for AI breakdowns, gadget reviews, app walkthroughs, and fast-moving explainer videos.",
    direction:
      "Sharp, confident modern tech explainer host with clean studio pacing, articulate clarity, zero hype shouting, and subtle emphasis on numbers and takeaways",
    expressiveness: 62,
    pace: 58,
    defaultLanguage: "bn-BD",
    englishSample:
      "Here's the real reason your phone battery feels weaker after two years. <breath> It isn't one big failure—it's hundreds of tiny chemical cycles wearing down how smoothly energy moves inside.",
    banglaSample:
      "দুই বছর পর আপনার ফোনের ব্যাটারি দ্রুত শেষ হয়ে যাওয়ার আসল কারণটা কী জানেন? <breath> এটা হঠাৎ কোনো ত্রুটি নয়... প্রতিদিনের চার্জিং সাইকেল ধীরে ধীরে ব্যাটারির ভেতরের ক্ষমতা কমিয়ে দেয়।",
    category: "explainer",
  },
  {
    id: "history-guide",
    name: "History Guide",
    banglaName: "ইতিহাস কথক",
    vibe: "Documentary explainer · Deep clarity",
    baseVoice: "Charon",
    portraitUrl: "/src/assets/images/char_history_guide_1798657357818.jpg",
    description:
      "Measured, authoritative explainer ideal for history documentaries, biographies, geopolitics, and thoughtful video essays.",
    direction:
      "Calm, absorbing documentary historian explaining big moments clearly; rich grounded tone, effortless rhythm, and respectful pauses that let key facts resonate",
    expressiveness: 64,
    pace: 40,
    defaultLanguage: "bn-BD",
    englishSample:
      "<breath> Centuries before GPS existed, sailors crossed open oceans using just the stars and a brass astrolabe. <sigh> One misread angle meant missing an entire coastline by hundreds of miles.",
    banglaSample:
      "<breath> জিপিএস আসার বহু শতাব্দী আগেও নাবিকরা শুধু আকাশের তারা আর পিতলের যন্ত্র দেখে বিশাল সমুদ্র পাড়ি দিতেন। <sigh> কোণের সামান্য একটু ভুলেই হারিয়ে যেত পুরো উপকূল।",
    category: "explainer",
  },
];

export const STYLE_RECIPES: StyleRecipe[] = [
  {
    id: "midnight-mystery",
    name: "Midnight Mystery (রহস্যময় কথক)",
    summary: "Hushed, enigmatic narration with slow dramatic suspense.",
    bestVoice: "Charon",
    direction:
      "Deep, hushed, mysterious midnight storyteller speaking close to the microphone; slow dramatic pauses, restrained tension, rich warm chest resonance",
    expressiveness: 72,
    pace: 26,
    mood: "mystery",
    sampleScript:
      "<breath> The porch light stayed on every night at eleven... even after the house went quiet ten years ago. <sigh> Nobody in town ever asked why—until the old postman found a new letter waiting inside.",
    banglaSampleScript:
      "<breath> রাত ঠিক বারোটা বাজে... পুরো পাড়া নিস্তব্ধ। তবুও পুরোনো বাড়ির ওপরতলার জানালায় প্রতি রাতে একই আলো জ্বলে ওঠে। <sigh> কেউ জানে না, ওখানে কে অপেক্ষা করছে... কিন্তু সেদিন দরজায় একটা চিঠি পড়ে ছিল।",
  },
  {
    id: "fireside-storyteller",
    name: "Fireside Storyteller (গল্পের আসর)",
    summary: "Warm, soulful pacing ideal for Bengali stories and folklore.",
    bestVoice: "Kore",
    direction:
      "Warm, soulful literary storyteller with gentle emotional swells, melodic natural rhythm, and affectionate pauses between vivid images",
    expressiveness: 68,
    pace: 34,
    mood: "storytelling",
    sampleScript:
      "<breath> When the monsoon rain finally softened over the courtyard, my grandmother opened the brass trunk... and every folded letter inside still carried the scent of forgotten summers.",
    banglaSampleScript:
      "<breath> বর্ষার সন্ধ্যাটা যখন ধীরে ধীরে নেমে আসত, দাদু বারান্দার কাঠের চেয়ারে বসে গল্প শুরু করতেন... <sigh> বাইরে ঝমঝম বৃষ্টির শব্দ, আর ভেতরে এক অদ্ভুত উষ্ণতা—যেন সময়টা তখন থমকে যেত।",
  },
  {
    id: "shadow-chronicler",
    name: "Shadow Chronicler (রাতের রহস্য)",
    summary: "Gripping thriller and supernatural tension without overacting.",
    bestVoice: "Fenrir",
    direction:
      "Low, gripping suspense narrator with razor-sharp articulation, quiet dread beneath calm delivery, subtle hushed emphasis before twists",
    expressiveness: 78,
    pace: 30,
    mood: "mystery",
    sampleScript:
      "Everyone remembers hearing the footsteps. <breath> That's not the strange part. <gasp> The strange part... is that the hallway camera recorded an empty floor the entire time.",
    banglaSampleScript:
      "সবাই সেই পায়ের শব্দটা শুনেছিল। <breath> কিন্তু আসল অবাক করা ব্যাপারটা সেটা নয়। <gasp> সিসিটিভি ফুটেজ খুলে দেখা গেল... পুরো করিডোরটা তখন একদম ফাঁকা ছিল।",
  },
  {
    id: "documentary",
    name: "Warm Documentary",
    summary: "Unhurried, observant storytelling with natural room to breathe.",
    bestVoice: "Charon",
    direction:
      "Intimate documentary narrator speaking close to a studio condenser mic, warm and reflective with real breathing pauses",
    expressiveness: 62,
    pace: 36,
    mood: "storytelling",
    sampleScript:
      "<breath> Nobody really remembers the day the old bridge closed. <sigh> It just stopped carrying traffic one Tuesday morning... and by autumn, the town had learned a slower way across the river.",
  },
  {
    id: "podcast",
    name: "Late-Night Podcast",
    summary: "Relaxed, unscripted-sounding host talking to one listener.",
    bestVoice: "Puck",
    direction:
      "Relaxed conversational podcast host, natural smile in the voice, candid phrasing, varied rhythm like unscripted speech",
    expressiveness: 70,
    pace: 56,
    mood: "conversational",
    sampleScript:
      "You ever notice how the simplest tools stick around the longest? <laugh> Yeah, I fell down that rabbit hole last night at midnight, and honestly... it completely flipped how I set up my desk.",
  },
  {
    id: "product-film",
    name: "Calm Product Film",
    summary: "Understated, modern confidence without cheesy ad energy.",
    bestVoice: "Kore",
    direction:
      "Understated, confident creative director narrating a short film; clear warmth, gentle emphasis on key words, never salesy",
    expressiveness: 52,
    pace: 46,
    mood: "narration",
    sampleScript:
      "We built it to feel quiet from the first second. <breath> No blinking dashboards, no endless setup... just clean controls that stay out of your way until you actually need them.",
  },
  {
    id: "curious-explainer",
    name: "Curious Explainer (সহজ ব্যাখ্যাকারী)",
    summary: "Bright science & YouTube explainer pacing with crisp clarity.",
    bestVoice: "Zephyr",
    direction:
      "Curious, warm, energetic YouTube explainer host with crisp diction, buoyant melodic inflection, and brief thoughtful pauses right before each key insight",
    expressiveness: 68,
    pace: 56,
    mood: "explainer",
    sampleScript:
      "Wait—have you ever wondered why airplane windows are never square? <breath> Sharp corners quietly trap pressure until tiny cracks form... so one simple curve keeps the whole cabin safe at thirty-five thousand feet.",
    banglaSampleScript:
      "আচ্ছা, কখনো ভেবে দেখেছেন উড়োজাহাজের জানালাগুলো কেন কখনো চারকোনা হয় না? <breath> আসলে তীক্ষ্ণ কোণায় বাতাসের চাপ জমে গিয়ে ফাটল ধরতে পারে... তাই ওই একটা ছোট্ট বাঁকই পুরো বিমানকে নিরাপদ রাখে।",
  },
  {
    id: "tech-briefing",
    name: "Tech Briefing (টেক বিশ্লেষক)",
    summary: "Sharp, modern tech and tutorial explainer without hype.",
    bestVoice: "Fenrir",
    direction:
      "Sharp, confident modern tech explainer host with clean studio pacing, articulate clarity, zero hype shouting, and subtle emphasis on numbers and takeaways",
    expressiveness: 62,
    pace: 58,
    mood: "explainer",
    sampleScript:
      "Here's the real reason your phone battery feels weaker after two years. <breath> It isn't one big failure—it's hundreds of tiny chemical cycles wearing down how smoothly energy moves inside.",
    banglaSampleScript:
      "দুই বছর পর আপনার ফোনের ব্যাটারি দ্রুত শেষ হয়ে যাওয়ার আসল কারণটা কী জানেন? <breath> এটা হঠাৎ কোনো ত্রুটি নয়... প্রতিদিনের চার্জিং সাইকেল ধীরে ধীরে ব্যাটারির ভেতরের ক্ষমতা কমিয়ে দেয়।",
  },
  {
    id: "history-guide",
    name: "History Guide (ইতিহাস কথক)",
    summary: "Calm documentary explainer for history and deep-dive essays.",
    bestVoice: "Charon",
    direction:
      "Calm, absorbing documentary historian explaining big moments clearly; rich grounded tone, effortless rhythm, and respectful pauses that let key facts resonate",
    expressiveness: 64,
    pace: 40,
    mood: "explainer",
    sampleScript:
      "<breath> Centuries before GPS existed, sailors crossed open oceans using just the stars and a brass astrolabe. <sigh> One misread angle meant missing an entire coastline by hundreds of miles.",
    banglaSampleScript:
      "<breath> জিপিএস আসার বহু শতাব্দী আগেও নাবিকরা শুধু আকাশের তারা আর পিতলের যন্ত্র দেখে বিশাল সমুদ্র পাড়ি দিতেন। <sigh> কোণের সামান্য একটু ভুলেই হারিয়ে যেত পুরো উপকূল।",
  },
  {
    id: "explainer",
    name: "Clear Explainer",
    summary: "Engaging teacher cadence that keeps complex ideas effortless.",
    bestVoice: "Zephyr",
    direction:
      "Curious, articulate host explaining a fascinating idea clearly with buoyant phrasing and subtle pauses before key insights",
    expressiveness: 64,
    pace: 58,
    mood: "explainer",
    sampleScript:
      "Here's why airplane windows are always rounded. <breath> Sharp corners trap stress right at the edges—so one tiny curve spreads that pressure evenly across the entire frame.",
  },
  {
    id: "audiobook",
    name: "Intimate Audiobook",
    summary: "Hushed, textured pacing with gentle emotional swells.",
    bestVoice: "Kore",
    direction:
      "Soft-spoken literary audiobook narrator with rich texture, quiet emotional nuance, and unhurried pauses between thoughts",
    expressiveness: 68,
    pace: 30,
    mood: "storytelling",
    sampleScript:
      "<breath> She stood by the kitchen window longer than usual, watching rain collect on the cedar rail. <sigh> For the first time in months, she didn't feel rushed to decide what came next.",
  },
  {
    id: "trailer",
    name: "Focused Launch Read",
    summary: "Punchy, grounded momentum for intros and trailers.",
    bestVoice: "Fenrir",
    direction:
      "Grounded, decisive voiceover artist building quiet tension into confident payoff, crisp consonants without shouting",
    expressiveness: 78,
    pace: 48,
    mood: "narration",
    sampleScript:
      "Twelve months of testing. One prototype left standing. <breath> And this Friday... we finally take it off the bench and see what it can do in the open air.",
  },
];

export const DEFAULT_SINGLE_SCRIPT = `<breath> Most voiceovers give themselves away in the first five seconds—every sentence lands at the exact same speed, with zero room to breathe.

Here, we write the way people actually talk. <pause> Short lines. Real contractions. A quiet pause right before the point that matters. <laugh> Once you hear the difference, it's hard to go back.`.replace(
  "<pause>",
  "..."
);

export const DEFAULT_DIALOGUE_TURNS: DialogueTurn[] = [
  {
    id: "init-1",
    speaker: "Alex",
    text: "Welcome back! <breath> So today we're talking about why some voiceovers sound stiff—even when the script itself is actually pretty good.",
    style: "Warm, curious podcast host setting up the conversation naturally",
  },
  {
    id: "init-2",
    speaker: "Sam",
    text: "|yeah| That's usually a rhythm thing, honestly. <laugh> People write with long, tidy sentences that look great on paper... and then wonder why it sounds like a robot reading a manual.",
    style: "Relaxed, articulate co-host chiming in with genuine amusement",
  },
  {
    id: "init-3",
    speaker: "Alex",
    text: "|mhm| Exactly. Break it up, throw in a real breath, let a line land for half a second—suddenly it feels like a real conversation.",
    style: "Thoughtful agreement, warm everyday pacing",
  },
];

export const DEFAULT_SPEAKERS = [
  { speaker: "Alex", voice: "Puck" as const },
  { speaker: "Sam", voice: "Kore" as const },
];
