# Starkeep

Starkeep is a local-first personal space for the things you want to keep close: passing thoughts, interesting finds, little reminders, favorite quotes, personal trackers, and completely unnecessary widgets that make you smile. Rather than centering a note editor, it centers an editable board where these pieces can live together.

Notes, collections, and optional web references remain useful building blocks, but they support the board rather than defining the product. The compact sticker workspace keeps a searchable library alongside the board and editor on larger screens, then shifts to a single-pane view on phones. Use the theme selector in the navigation rail, or **More** on phones, to switch between Sticker, Quiet minimal, Dark ink, Sealed desk, and Tailored; your choice stays on this device.

## Local development

Requirements: Node.js 22 (see [.nvmrc](./.nvmrc)).

```bash
pnpm install
pnpm dev
```

Run the quality checks before opening a pull request:

```bash
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

## Editing cards

Notes and widgets are the same note record with one canonical document AST; the selected mode controls editor tools and board rendering, not note identity. Tiptap visual editing and the syntax editor are views over that document. Formatting marks and dynamic tokens remain structured in storage, while syntax mode exposes Markdown-like formatting and widget block syntax. Changes are saved locally in this browser.

The last buttons in the formatting toolbar move, duplicate or delete the selected block; Alt+↑ and Alt+↓ also move it. A list counts as one block.

Lists are one level deep, and a line break inside a block becomes a new line in the document. In syntax mode, put a backslash before `*`, `_`, `` ` ``, `~` or `+` to keep it as literal text.

Two playful blocks keep their text in the widget, so you can edit it. `[pick: "Name" | "" | "Line" | "Line"]` is a button, shown above the answer, that picks one of up to 30 lines at random; the second part is the last result, saved with the widget and in backups. Pressing it flicks through a few lines before the answer lands, unless your device asks for reduced motion. The fortune cookie, excuse generator, life coach, side-project and decision templates are all this block with different lines. `[stocks: "Name" | "Coffee" | "Focus"]` shows made-up prices for up to five names, worked out from each name and today's date without going online. Backups containing these blocks need a version of the app that knows them.

## Boards

Type in the box at the top of the board to save a card without leaving it. Enter saves a note, Shift+Enter adds a line, and **Save as widget** makes a widget instead. A note's first line becomes its title. Text is kept exactly as typed, except that lines starting with `-`, `*` or a number become a list.

**Add widget** opens a gallery with a small preview of each ready-made widget and of the templates you saved. Click one to add it to the end of the board, already selected so you can move, resize or edit it. **Blank widget** opens the editor with nothing in it, and **Surprise me** adds one of the fun widgets at random. Previews show a sample result; a widget you add starts without one. Closing the gallery adds nothing.

On the board, what a note says sets how its card looks: a note with a picture has it across the top, a note that is mostly a list shows ruled rows, a very short note is written large in the middle, and long text that starts with a plain paragraph gets a large first letter. Nothing is saved for this, and each theme draws it in its own fonts and colours. Small cards keep the ordinary look when there is no room. The mockup is in [`references/board/note-looks.html`](./references/board/note-looks.html).

Select a note and press **Style** to dress it. The panel shows the note itself beside the choices: ready-made sets, then ten papers, six paper colours, four inks and one sticker. **Surprise me** picks a combination that goes well together, and **Back to plain** starts again on white paper. Nothing changes on the board until **Done**; Cancel, Escape and a click outside leave the note as it was. The choice is saved with the note and in backups, and each theme draws it in its own way: corner stickers become wax seals in Sealed desk and sewn patches in Tailored, and the dark themes use dark papers with light inks. Styling a note does not change its edited date. A note nobody has styled gets a soft paper colour that stays the same wherever its card goes. Widgets have their own colours instead. The mockup is in [`references/board/note-style-panel.html`](./references/board/note-style-panel.html).

An open note or widget has a **Move to trash** button; open it from **Trash** to restore it. **Close** or Escape returns you to the board, at the place you left, or to the list you came from; Close stays in view while you scroll. If a menu, the image search or a suggestion list is open inside the editor, Escape closes that first. Choosing a template asks first if it would replace something you wrote.

Boards are stored locally as one collection of note records, rendered in note or widget mode. Membership, grouping, ordering, dragging, and resizing are shared across both modes; only card rendering and widget-specific actions differ. Shared placement and resize interactions read both current and legacy note/widget layout fields without normalizing existing records or migrating the database. Create named board groups to arrange either kind of card; ungrouped notes and widgets sit directly on the board outside group panels. Drag a card from anywhere on it (press and hold on touch); a line shows where it will land. Drop it beside another card, on a group — expanded, collapsed or empty — or in the ungrouped area above the groups. Dropping outside these areas, or pressing Escape, changes nothing. Moving a card does not change its edited date. Existing widget labels migrate safely to matching groups. Select a note or widget to show a small toolbar beside it; its **⋯** menu changes the card's size and moves it to another group or board without dragging. Select a group to show its own actions. With a card selected, ↑ and ↓ move it and Shift with the arrow keys resizes it. Drag the corner of a selected card or group to resize it one step at a time. Cards have four widths (small, medium, large and full, in quarters of the row) and three fixed heights; longer content fades out at the bottom, and widgets with buttons or fields scroll. The grid shows four, two or one columns depending on the space the cards have, inside a group or out. Older saved sizes are read as the nearest new one, without rewriting the records. Groups support 1–4 columns and compact, normal, or tall height. Click the board background or press Escape to close board selections. The board's name is the page title: click it to rename the board, press Enter or click away to save, or Escape to cancel. The **▾** menu beside it switches, adds, renames and deletes boards. The app reopens the board you used last on that device. Group names are edited the same way. A board cannot be deleted when it is the last board; when another board exists, deleting a board moves its notes and widgets to that board.

## On phones

At 760px wide and below, a bar at the bottom replaces the navigation rail: **Board**, **Notes**, **New**, **Widgets** and **More**. It stays in use on every page and beside an open card. **New** adds a note, a widget or, on the board, a group. **More** has the other pages and the theme. Escape, **Close**, a tap outside and the Back button close either one.

The board's name stays in view at the top: tap it to switch, add, rename or delete boards. The search icon beside it opens the search, and **Cancel** clears it. The capture box shows its two save buttons once you have written something, and one line below it counts your notes and opens the latest one.

Small cards sit two to a row, and medium, large and full ones all take the whole row. Dragging a card's corner, or Shift with ← and →, goes between Small and Full; the size chosen on a wider screen stays saved until you do that. On screens narrower than 340px, and in groups without the room, cards sit one to a row. The mockup is in [`references/board/phone-board.html`](./references/board/phone-board.html).

## Keyboard shortcuts

- `Ctrl+K` (`⌘K` on a Mac): open a menu that finds cards by title or text, creates cards, opens boards and pages, and switches theme. The search button in the navigation rail opens it too.
- `N`: new note. `W`: open the widget gallery. Cards made from a board go on that board.
- `/`: search this page, or open the menu on pages without a search box.

`N`, `W` and `/` do nothing while you are typing or have a card open.

## Visual language

The designs in [`references/`](./references/) are inspiration, not runtime assets. The [dashboard](./references/note-widget/keep-dashboard.html), [widget builder](./references/note-widget/keep-widget-builder.html), and [syntax editor](./references/note-widget/keep-widget-syntax.html) illustrate the compact notebook rail, expressive widget cards, and side-by-side editing. The sample screens also show [tablet](./references/1keep%20%E2%80%94%20note%20app%20sample%20screens_files/tablet-two-pane.html) and [mobile](./references/1keep%20%E2%80%94%20note%20app%20sample%20screens_files/mobile-editor.html) layouts.

- **Sticker (default):** warm paper, yellow accents, dark outlines and offset shadows; Inter for controls and Caveat for display headings. **Quiet minimal** softens borders and shadows; **Dark ink** uses dark surfaces with the same yellow accent. **Sealed desk** sets letter-paper cards with cloth strips and wax seals on green baize; **Tailored** uses charcoal, copper stitching and fabric swatches. Tokens for the first three live in [`src/styles/tokens.css`](./src/styles/tokens.css); the last two each have a stylesheet in [`src/styles/themes/`](./src/styles/themes/), based on the mockups in [`references/themes/`](./references/themes/).
- **Layout:** the desktop icon rail keeps the board and notes close at hand. At 760px a bottom bar takes the rail's place and small board cards sit two to a row; at 580px the note list and editor become separate panes. Widget template layouts collapse from three columns to two and then one.
- **Interaction:** use labeled controls and visible focus states; show save/validation status in text, not color alone. Keep the widget preview adjacent to its editor when space permits. Respect reduced-motion preferences.

## Verification

Build and preview the static site with `pnpm build` and `pnpm preview`. Check the board, notes, widget editor, templates, and backup at desktop, tablet, and phone widths; refresh a `/#/board/notes/<note-id>` URL to test static hosting. In a disposable local origin, create a note, wait for “Saved locally,” and refresh it; export a backup, merge it to check collision handling, and confirm an invalid backup is rejected. Only test **Replace notebook** on disposable data, since it clears local records after confirmation. The deployed GitHub Pages site also serves `/#/backup` after a refresh.

## GitHub Pages

The `main` branch deploys through [GitHub Actions](./.github/workflows/deploy.yml) to [starkeep-notes.github.io](https://starkeep-notes.github.io/). The app uses hash routing, so notebook routes remain available when refreshed on GitHub Pages.

## Local-first storage

The notebook will store data in IndexedDB in the browser. Storage belongs to the exact origin, so localhost, the deployed site, and any future custom domain have separate notebooks. Use **Backup & recovery** in the navigation to export a versioned JSON backup or import one from another origin/device. Imports are validated before writing; merge assigns new IDs when needed, while replace clears the current notebook only after confirmation. Backups preserve notes, collections, web references, boards, named board groups, card layout settings, note styles, and saved widget templates; “No group” is not stored as a group.  Version 1 backups remain importable.
