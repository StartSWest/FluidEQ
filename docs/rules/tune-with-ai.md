# Tune with AI

Read it before touching this area; a new rule about it goes here, in the same commit as the code.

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
- **A chat's folders are named by its short folder name, never by its raw
  key** (`chatFolderName.ts`, `soundChatFolderName`). A record's key carries
  what the player says about the record, so a YouTube song's key, escaped,
  ran to 382 characters; Windows refuses a folder name over 255, the chat's
  own folder could not be made, and every chat about a YouTube song stayed
  silent on its first message with nothing in the log (2026-12-18). Any new
  per-chat folder or file (brief, settings, facts) goes under that name, and
  `soundChatFolderAndFacts.test.ts` holds the real key that broke. A start
  that throws ends as a failed reply the member can retry, never as nothing.
- **A chat's Claude Code lives only while its pane is up or it works**
  (Ivan, 2026-12-20: "release claude agent when not being used ... make sure
  nothing is working"; `chatRest.ts`). Every one used to stay from its first
  message until FluidEQ quit, the Studio's and every tuning's adding up with
  no pane open. Now a chat with no pane and no reply running, no line handed
  over and no Claude Code being opened ends at once; one still working ends
  at its reply's end, and the next message resumes the same conversation.
  Decided on the pane going and the reply ending, never on a clock. A pane
  never tells main itself: it counts itself in `chatPanes.ts`
  (`useChatPane`), and one component at the root tells main the panes as
  they settled. A pane that moves (the Studio's column into a tab, Tune with
  AI from the DSP page to the Library's) is one copy unmounted and another
  mounted in one commit, and a copy that told main itself would release the
  chat as the member moved it. A new place that shows a chat calls
  `useChatPane`, or its chat is released while it is on screen.
- **A song from another player goes to an assistant as a note.** The note is
  made at random (`songNote.ts`) and the song's own id stays on this computer
  (`soundSongNotes.ts`): `hide` on every way out, `show` on every way in, for
  the chat, its tools, the door for an AI of one's own and the request to
  copy. A new tool, door or text goes through them, and an error reaches the
  assistant as a general sentence, its detail in the log. What the assistant
  gets changes only together with the Terms, the panel and Help.
