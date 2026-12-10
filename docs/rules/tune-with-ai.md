# Tune with AI

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Tune with AI is the Studio's chat on another brief, and its Claude Code
  is closed** (Ivan, 2026-12-09: "the agents mesures and do the stuffs").
  One chat core serves both: the sound chat is a chat with its own key
  (`SOUND_CHAT_KEY`), folder, brief and door (`main/soundChat/soundChat.ts`),
  reached where a scene's is reached with its project's, and `sound-chat-front`
  says which of the two the window is on - its pane is the sound panel's on
  the DSP page alone, so one store never shows two chats. Where a scene's chat
  is the member's whole Claude Code, this one is started with the web to read
  and FluidEQ's twelve sound tools and nothing else (`chatLaunch.ts`,
  `closed`: `--strict-mcp-config`, `--setting-sources project` in a folder of
  FluidEQ's own); do not hand it files or a shell. A draft is a preset kept
  under `SOUND_DRAFT_ID`, left out of every list (`userDspPresets.ts`,
  `shown`), so it plays, restarts and follows its output as any chain does;
  anything that lists presets from `state.presets` instead of `shown` shows
  it as saved. A card is drawn from the very JSON a tool answered the
  assistant with (`soundCardOfText`), and `try_draft` refuses a basis the
  chat has not earned (`makeSoundDraft`): keep both, they are what "never
  invents" rests on. New files stay out of `src/common/dsp`, whose every
  file is in the DSP receipts' fingerprint. Under Equalizer APO only the
  Curve plays system-wide; the card says so (`curveOnly`).
