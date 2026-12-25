# Quote selection

Roam Extras add-on (`roam-extras.quote-selection`): quote just the part of an answer you selected, and jump back to
it from the quote in the chat. Part of the [Roam Extras](../../README.md) repository.

- **Quote a selection** — select text inside an agent's answer and a small **Quote** button appears beside it. Pressing
  it quotes only the selected text into the composer, the same way Pi Roam's own Quote button quotes a whole answer:
  short selections go in as a Markdown quote, longer ones as a quote chip (`Quoted response: …`). A selection inside a
  code block is quoted as a fenced code block.
- **Back to the source** — press a quote in a chat message to scroll to the words it quotes in the answer above and
  highlight them for a moment. Works for Pi Roam's own whole-answer quotes too.
- **Unchanged** — the built-in Quote button on each answer, drag-and-drop files/mentions onto a conversation, and
  everything else of the transcript keep their native behaviour.

Requires Pi Roam's shipped `pi.transcript` plugin (and the coding app it lives in). Turn the plugin off on Pi Roam's
**Plugins** page to get the stock transcript back.

Technical details for maintainers and agents: [docs/how-it-works.md](../../docs/how-it-works.md).
