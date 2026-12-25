# Quote selection

Roam Extras add-on (`roam-extras.quote-selection`): quote just the part of an answer you selected, and jump back to
it from the quote in the chat. Part of the [Roam Extras](../../README.md) repository.

![Quote selection: a selected sentence in an answer with the floating Quote button, and the quote chip with a draft reply in the composer](../../docs/quote-selection.png)

*Real screenshot of Pi Roam with the plugin: a selected sentence with the floating **Quote** button, and the **Quoted response** chip with a draft reply below it in the composer.*

- **Quote a selection** — select text inside an agent's answer, or inside a run's **Steps** view (a thought opened
  in the timeline, a note, a call's opened output), and a small **Quote** button appears beside it, on an opaque pill
  so it stays visible over the selection. Pressing it quotes only the selected text into the conversation's composer
  as Pi Roam's own quote chip (`Quoted response: …`), of every length: click it, select it or remove it with
  Backspace as any other chip, and it becomes a quote in the sent message. A selection inside a code block is quoted
  as a fenced code block.
- **Back to the source** — press a quote in a chat message, or the quote chip in the composer while you write, to
  scroll to the words it quotes in the answer (or the opened step) and highlight them for a moment. Works for Pi
  Roam's own whole-answer quotes too.
- **Unchanged** — the built-in Quote button on each answer, drag-and-drop files/mentions onto a conversation, and
  everything else of the transcript keep their native behaviour.

All its texts follow Pi Roam's page language — the button and quote chip come from the transcript's translated
catalog, and the plugin's own title and description in the **Plugins** page have their seven translations (English is
the manifest's).

Requires Pi Roam's shipped `pi.transcript` plugin (and the coding app it lives in). Turn the plugin off on Pi Roam's
**Plugins** page to get the stock transcript back.

Technical details for maintainers and agents: [docs/how-it-works.md](../../docs/how-it-works.md).
