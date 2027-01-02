# Starkeep Project Guidelines

## Project shape
- Starkeep is a local-first React notebook built with Vite and TypeScript.
- The app stores notebook data in IndexedDB through Dexie; keep persistence origin-local and preserve backup/import behavior.
- Routing uses `HashRouter` for GitHub Pages compatibility. Keep routes refreshable under the deployed static site.
- Start with this source map; follow imports only when the task crosses a module boundary:
  - `src/app/App.tsx`: application shell, hash routes and global navigation. `navigation.ts` lists the pages and `themes.ts` the themes.
  - `src/app/BottomBar.tsx`, `src/app/Sheet.tsx`, `NewSheet.tsx`, `MoreSheet.tsx`: the navigation on phones and the dialogs it opens. `usePhone.ts` tells components when the phone layout (760px and below) is on; use it only where the content differs, and CSS where only the look does.
  - `src/pages/WidgetsPage.tsx`, `src/pages/CollectionsPage.tsx`, `src/pages/PortabilityPage.tsx`: templates, collections and backup screens.
  - `src/notebook/`: `NotebookPage.tsx` holds the notes, active board and search text shared by the board, notes list and trash; hooks load and create notes.
  - `src/board/`: `BoardPage.tsx` lays out the board; `useBoardActions.ts` saves changes to cards, groups and boards; other hooks cover selection, settings, dragging and arrow keys. `cardOrder.ts` works out the new order when a card moves, `dropTarget.ts` finds where a dragged card would land, `gridResize.ts` turns a drag of the corner into a size and must match the card grid in `board-cards.css`, and `CardToolbar.tsx` holds the selected card's actions.
  - `src/app/CommandMenu.tsx`, `src/app/shortcuts.ts`: the Ctrl+K menu and which keys trigger what.
  - `src/board/BoardHeader.tsx`: the board's title row, on phones also its search. `pageEdges.ts` says which part of the window that row and the bottom bar leave for menus and toolbars.
  - `src/board/WidgetGallery.tsx`, `src/board/galleryItems.ts`: the gallery that Add widget opens, and which widgets and sample results it shows.
  - `src/board/noteLook.ts`: which look a note's card gets from its text; `BoardCardContent.tsx` renders it and `src/styles/note-looks.css` draws it.
  - `src/board/noteStyle.ts`: the paper, colour, ink and sticker saved with a note, and how damaged or missing values are read; `noteStyleSets.ts` has the ready-made sets and Surprise me. `StylePanel.tsx` is the panel that changes them.
  - `src/board/NotePaper.tsx`: draws the paper and sticker. `src/styles/note-papers.css` has the shapes and `note-paper-themes.css` each theme's colours, which `notePaperContrast.test.ts` checks against every ink.
  - `src/board/QuickCapture.tsx`, `src/board/captureCard.ts`: the board's capture box and how typed text becomes a card.
  - `src/editor/lazyEditors.ts`: downloads the note editor and the syntax editor after the board. Import them through `LazyNoteEditor.tsx` and `LazySyntaxEditor.tsx`; importing `NoteEditor.tsx` directly puts them back into the first download.
  - `src/editor/NoteEditor.tsx`: note/widget editor orchestration, autosave, templates and image picker.
  - `src/editor/WidgetPreview.tsx`, `src/editor/SyntaxEditorPanel.tsx`: live preview and syntax editing panels used by the editor.
  - `src/editor/blockControls.ts`: moving, duplicating and deleting blocks in the visual editor.
  - `src/editor/WidgetVisualEditor.tsx`: shared Tiptap canvas and formatting toolbar; `src/editor/SyntaxCodeEditor.tsx` is the raw syntax view.
  - `src/document/widgetDocument.ts`: canonical document AST plus syntax parsing/serialization; `src/editor/widgetDocumentAdapter.ts` maps the AST to Tiptap JSON.
  - `src/data/types.ts`, `src/data/db.ts`, `src/data/notesRepository.ts`: domain records, Dexie schema and note persistence.
  - `src/data/portability.ts`: backup validation, export and import/merge behavior.
  - `src/styles/`: one stylesheet per area, each with a header saying what it covers. `index.css` sets the order; colours and sizes live in `tokens.css`; `themes/` holds the two themes with their own stylesheet. `phone-shell.css`, `phone-board.css` and `phone-cards.css` hold the phone layout.
  - `src/**/*.test.ts`: Vitest unit tests next to the domain/editor modules.
- Treat `references/` as design/reference material, not application runtime code.
- Notes and widgets share the canonical editor-neutral document AST; Tiptap visual editing and the syntax editor are views over that document. Keep dynamic tokens and formatting marks structured in storage and serialize them only at the syntax/export boundary.
- Don’t broadly scan the repository by default. Read the mapped owner and its directly related tests first; expand the search only when a dependency or behavior crosses that boundary.

## Novelty widgets
- Treat “unnecessary” widgets as optional, playful micro-tools (for example, a moon-phase card, a cloud counter, a weekday countdown, or a silly-response generator). Keep them self-contained, useful at a glance, and honest about their data sources; don’t imply live weather, astronomy, or other external data without an explicit source.
- When proposing one, describe the visual template and behavior before implementation: compact card vs. interactive form, hierarchy, accent, inputs, action/result, and empty or unavailable states. Use the existing widget styles, readable contrast, responsive sizing, and accessible labels; don’t make a static metric look interactive.
- The current widget syntax supports Markdown-like headings, paragraphs, lists and inline marks, `[metric: label | value]`, `[progress: label | value | maximum]`, images, and `{{...}}` data tokens. Tokens only resolve values implemented by the renderer; do not assume a token or action exists because it appears in example text.
- A counter button, date calculation, editable form, or generated result needs behavior the current syntax cannot express. Before implementing such a widget, propose its exact declarative syntax and visual mapping for approval. For example, a conceptual `[counter: Clouds spotted | initial=0 | action=+1]` or `[countdown: Days until Friday | day=friday]` would require new parsing and runtime behavior—not just a template string.
- Keep any new syntax declarative and safe (never executable JavaScript or arbitrary HTML), and map it through the canonical document AST so syntax and visual editing stay in sync. Add parse/serialize round-trip tests and visual-editor coverage; if state persists, define its local-first storage and backup/import behavior before implementation.

## Code style
- Use the existing TypeScript, React, and CSS patterns in `src/`.
- Prefer small, typed React components and repository/helper functions over duplicating IndexedDB or browser-storage logic in components.
- Preserve accessible labels, button semantics, status/alert roles, and responsive behavior when changing UI.
- Avoid adding comments unless they clarify non-obvious behavior.

## Build and validation
- Use Node.js 22 as specified by [.nvmrc](../.nvmrc).
- Install with `pnpm install`; use `pnpm install --frozen-lockfile` in CI-like validation.
- Run `pnpm lint`, `pnpm build`, and focused `pnpm test` checks relevant to the change.
- Do not edit generated `dist/` output; regenerate it with the build when needed.

## Delivery
- Keep changes focused and update directly related documentation when behavior changes.
- Before completing a change, verify local-first storage, import/export safety, responsive layouts, and GitHub Pages routing are not regressed.
