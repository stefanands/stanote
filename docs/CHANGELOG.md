# Changelog

All notable changes to Stanote are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## \[1.7.1] - 2026-12-21

### Changed

* The layout button in the title bar swaps the columns in one click instead of
  opening a menu.

### Fixed

* The macOS build is signed and notarised again (1.7.0 shipped for Linux only).

## \[1.7.0] - 2026-12-21

### Added

* Threads: each conversation with the assistant is kept per folder and listed
  in the sidebar. Reopening Stanote resumes it where it stopped (native resume
  for Claude, Codex and Mistral; history replayed for Ollama).

* One-click sign-in to Claude and Codex from the panel, without a terminal.

* The "+" of the thread list starts a thread with the chosen assistant, or
  opens a terminal. Terminals appear in the list like threads, without tabs.

* "@" in the message box cites another thread of the folder: its content is
  sent along with the message. A title typed by hand works too.

* "/" lists the assistant's skills and commands and inserts the chosen one
  (Codex skills are inserted with their "$" prefix).

### Changed

* A single three-column layout: threads and files, then the conversation, then
  the notes. A mirrored version puts the notes on the left (Cmd+Alt+1 and
  Cmd+Alt+2).

* The conversation header shows only the assistant's name; the terminal header
  keeps only the restart button.

* Chat text is 10% larger, Markdown headings sit closer to the body text, and
  a light grain covers the background.

* The quick model range uses a lightning bolt icon.

## \[1.6.4] - 2026-11-12

### Added

* "New note" now heads the "/" menu: type a name, the note is created next to
  the current one, linked in place of the "/" and opened.

* The first letter typed in a paragraph, heading or list item is capitalised.
  Not after Shift+Enter; Cmd+Z right after the letter restores the lowercase.

### Changed

* The terminal starts hidden each time Stanote opens.

* Lists in the sidebar, search, quick open, backlinks and link picker are a
  little more spacious.

### Fixed

* Windows: the title and body fonts now have free equivalents bundled with the
  app (Inter, Jost, Playfair Display) instead of falling back to system fonts.

* Windows: Ctrl + "+", "-" and "0" zoom the window.

## \[1.6.3] - 2026-10-25

### Changed

* The last five tabs of each column stay open in the background: switching
  back to one is instant, with its scroll position and cursor intact.

### Fixed

* A click on a wikilink now opens the note. It used to place the cursor in the
  link instead (Option+click still does, to edit it).

* A wikilink written as code is no longer turned into a link.

* Switching back to a tab returns to where you were reading, instead of the top
  of the note.

## \[1.6.2] - 2026-10-19

### Added

* Obsidian wikilinks: `[[note]]`, `[[note|label]]`, `[[note#heading]]` and
  `[[folder/note]]` show as links. A click opens the note, found by name in the
  whole folder (Cmd+click: in the other column); a missing note is created next
  to the current one. Wikilinks count in backlinks and follow renamed notes.

* Obsidian callouts: `> [!type] Title` becomes a box coloured by its type.

* YAML frontmatter shows as a collapsible header at the top of the note, and
  can be edited as plain YAML.

### Fixed

* Saving a note no longer damages its YAML frontmatter, wikilinks or callouts.

* HTML comments stay visible but discreet.

## \[1.6.1] - 2026-10-13

### Changed

* Links in an HTML page now open in Stanote: a note opens in a tab (Cmd+click:
  in the other column), a web address in the browser. Only files inside the
  open folder can be opened this way.

### Fixed

* Accented characters in HTML pages that do not declare their encoding were
  shown as "Ã©" instead of "é".

* The assistant's input field could stay several lines tall once the panel was
  widened.

## \[1.6.0] — 2026-10-07

### Added

* A choice of assistants: Claude, Mistral (through Mistral Vibe), Codex and
  Ollama are detected automatically. Each keeps its own conversation, so
  switching from one to another and back picks up where you left off.

* Model tiers — simple task, complex task, reasoning — translated by each
  assistant into a model or an effort level.

* Ollama, with an agent built into Stanote: local models can list, read,
  search, write and edit files, strictly within the open folder.

### Changed

* The bottom panel now opens on the assistant rather than the terminal; the
  last mode you chose is remembered.

* A leaner assistant panel: a one-line input that grows with the text, the
  tier button above the send button, and the working folder shown below.

* When an assistant is not signed in or not ready, the panel says what to do,
  with a "Check again" link.

* Mistral Vibe is limited to file tools: left unrestricted, its shell tool runs
  commands without asking.

### Fixed

* The title bar icons stay on the right when no file is open.

* With no folder open, the assistant can no longer start in an arbitrary
  directory: sending is disabled until a folder is opened.

## \[1.5.1] — 2026-09-27

### Changed

* The window title now carries the name of the open folder. It is invisible
  inside the app, but macOS uses it to label each window in Mission Control —
  where several windows all captioned "Stanote" could not be told apart.

* The slash menu (the one behind the "+" button) is more compact: shorter rows,
  smaller icons, and regular rather than bold entries. It went from roughly
  470px tall to 343px, so it fits on a laptop screen.

### Fixed

* The block handle stays within view in a narrow pane. Since margins started
  following the pane width, the "+" button sat outside the visible area; the
  handle is now slimmer and closer to the text.

## \[1.5.0] — 2026-09-14

### Added

* Links between notes: press Cmd+K, pick a note from the current folder or its
  parent, and the link is inserted. Typing a name that does not exist yet
  creates the note next to the current one.

* Links follow their target. Move or rename a note from the file tree and every
  link pointing to it is rewritten, as are the links inside the note itself.

* Backlinks at the foot of a note: a collapsed line showing which notes point
  here, hidden entirely when none do.

## \[1.4.1] — 2026-09-07

### Fixed

* Note margins now follow the width of the pane: side by side, the text no
  longer gets squeezed into two narrow columns.

* Restarting the terminal now performs a full reset. A full-screen application
  killed without switching mouse tracking off left the emulator reporting every
  pointer move ("35;41;3M") — and restarting did not clear it.

## \[1.4.0] — 2026-09-02

### Added

* Terminal tabs: open several shells in the panel, switch between them, close
  the ones you no longer need.

* Two files side by side: drag a tab onto the right half of the editor to split
  it into two resizable columns, each with its own tabs.

* Scroll position is remembered per file, so switching tabs no longer jumps back
  to the top.

### Changed

* Heading levels are now indented step by step (deeper levels dimmed), making a
  long document's structure readable at a glance.

* Tables size themselves to their content, with a distinct header row and first
  column.

### Fixed

* Double-clicking a file no longer opens two tabs for it.

* "Ask Claude" no longer waits forever when the CLI is installed but not signed
  in: the panel now checks the session on open and says what to do.

### Changed

* Find in note (`⌘F`) jumps to the first match as you type, highlights matches
  more clearly, and marks their position along the right edge of the document.

* New app icon (Stanote logo), and a clearer "new tab" pictogram on the new
  terminal and new conversation buttons.

## \[1.3.0] — 2026-07-28

### Added

* Built-in **lofi radio** in the status bar: a cassette button unfolds
  play/pause, next station, and a floating animated cover. Ad-free stations
  (Claude FM and others via YouTube, Radio Paradise streams).

* One radio for the whole app: with several windows open, the radio is shared —
  any window shows and controls the same station, and playback carries over if
  the window that was playing is closed.

* More editable file types: `.csv`, `.env`, `.ini` / `.cfg` / `.conf`, `.toml`,
  `.xml`, `.css`, `.log`, `.py` and `.php` now open in the code editor,
  alongside `.json` and `.yaml`.

* HTML files: a button (or `⌘⇧P`) toggles between the rendered preview and the
  editable source code. The preview now runs the page's JavaScript — slide
  decks and interactive pages display properly — inside an isolated frame with
  no access to the app or your files.

* Code editor assistance: fold blocks and tags, auto-close brackets and tags,
  completion for HTML tags/attributes and CSS properties, matching-tag
  highlight, JSON syntax error reporting, auto-indent with indentation guides,
  and a colour swatch with picker next to CSS colours.

### Changed

* Code blocks in notes now **wrap** instead of scrolling horizontally, and their
  text is more legible in the light theme.

* Files (`⌘⇧E`) and Terminal (`⌘J`) are now entries in the View menu.

* Status bar: the active file path moved to the left.

## \[1.2.1] — 2026-07-17

### Fixed

* macOS builds are now code-signed and notarized by Apple: the downloaded app
  opens without the misleading "damaged" Gatekeeper warning.

## \[1.2.0] — 2026-07-15

### Added

* "Ask Claude": the terminal panel can switch to an in-app conversation with
  Claude (headless `claude` CLI, streaming answers, continued sessions, Claude
  can read and edit the files of the open folder; activity trace collapsed
  behind a chevron; always uses the best available Sonnet model).

* Find & replace in the current note (`⌘F`): floating bar with match count,
  highlighted occurrences, replace / replace all.

* Lightweight code editor for `.json` / `.yaml` files (syntax highlighting,
  line numbers, same auto-save and conflict handling as markdown, built-in
  find & replace).

* "Copy path" button in the title bar (icon flips to a check on copy) and a
  "Copy path" entry in the file tree's context menu.

* File tree: per-type icons — open/closed folder, text, image, and code
  documents.

### Changed

* Tabs now live in the title bar, next to the "stanote" wordmark (editor-left
  layout; other layouts keep them above the editor); they can be reordered by
  dragging and use the system font.

* HTML preview: relative stylesheets, images and fonts of the previewed file
  now load (served through an internal file protocol); the preview sits in a
  rounded card like the other panes.

* File tree: chevrons removed — a folder's open/closed state shows on its icon.

* Thinner line icons (stroke 1) across the whole interface.

### Fixed

* The window name shown by Mission Control / App Exposé is now "Stanote"
  (was still "StanCode").

## \[1.1.0] — 2026-07-11

### Changed

* Refreshed, flat "floating" interface: solid background, file tree and terminal
  as rounded cards, borderless floating editor.

* Minimal underlined tabs in JetBrains Mono; the "stanote" wordmark now uses
  JetBrains Mono too. The rest of the UI stays on the system font.

* Light and dark themes reworked to match the new look.

## \[1.0.2] — 2026-07-11

### Added

* Drag and drop a file or folder onto another folder to move it (the tree stays
  alphabetically sorted).

* Drop a folder (or file) from Finder onto the window to open it.

* New note (`⌘N`): write first, choose where to save later ("Save As"), even
  with no folder open.

* Spelling suggestions in the editor's right-click menu (with "Add to
  Dictionary"), alongside cut/copy/paste.

* New files default to the `.md` extension when none is given.

### Changed

* Rename now happens **in place** in the tree (no more dialog at the top), and
  can be triggered by double-clicking an item.

## \[1.0.1] — 2026-07-10

### Fixed

* Editor no longer loses focus / jumps to the top while reading or typing in
  longer notes (auto-save no longer triggers a spurious reload; disk sync now
  compares content instead of relying on a timing window).

* Opening a note no longer marks it dirty from initial formatting normalization.

### Added

* Rename a file/folder from the tree with **F2** or **Enter** (Finder-style).

* Slightly more breathing room between file-tree items.

## \[1.0.0] — 2026-07-10

First public release.

### Added

* WYSIWYG markdown editor (Milkdown) with slash commands, tabs, and auto-save.

* Integrated terminal (xterm.js + node-pty) opened in the current folder.

* Silent disk-sync of open files, with a conflict banner for unsaved edits.

* File browser: tree, create / rename / delete, "Reveal in Finder".

* Full-text search (ripgrep) and quick-open (`⌘P`).

* Three layouts (editor left, editor right, sidebar) and multi-window support.

* Open `.md` files from Finder (file association).

* Built-in viewer for PDF, image, and HTML files.

* Export the current note to a formatted PDF.

* Light (warm white) and dark themes; selectable font pairings.

* Bilingual interface and menus (French / English).

