# Zenith AI design rules

Read this before creating or changing any UI in `client/`.

**Stack:** React 19 (JSX, not TypeScript), Vite, Tailwind v4, lucide-react. There is no Tailwind config file: tokens live in `@theme` in `client/src/index.css`, and that file is the source of truth for values.

**Direction:** Porcelain. A light, airy workspace: soft blue wash, white rounded cards with soft depth, a sidebar with grouped, full names, ink for the current page and one blue for actions. Each tool has a chip colour (`bg-studio`, `bg-titles`, `bg-images`, `bg-cutout`, `bg-resume`, `bg-prompt`, `bg-social`, `bg-slides`, `bg-brand`, `bg-documents`, `bg-workflows`), used only behind its icon. The list of tools, with icons and colours, is in `client/src/assets/assets.js`.

## 1. Fonts

| Role | Font | Use |
|---|---|---|
| UI and headings | Figtree | Everything readable |
| Data | JetBrains Mono, `tabular-nums` | Counts, dates, metadata (`.meta`) |

Never use Inter, Roboto, Open Sans, Arial or system-ui.

## 2. Semantic colors

Components use token names, never hex values. Values live in `client/src/index.css`.

| Token | Light | Dark |
|---|---|---|
| `canvas` | #F7F8FC | #0D0F1A |
| `sidebar` | #FFFFFF | #131623 |
| `surface` | #FFFFFF | #161927 |
| `raised` | #FFFFFF | #1E2233 |
| `hover` | #EEF1FB | #1E2233 |
| `line` | #E6E9F3 | #272B3D |
| `ink` | #0F1222 | #F3F4FA |
| `muted` | #5B6077 | #A7ABC0 |
| `accent` | #3350E8 | #8B9CFF |
| `accent-solid` | #3D5AFE | #3D5AFE |
| `accent-hover` | #2F47D9 | #3049E6 |
| `accent-soft` | #E9EDFF | #222A52 |
| `control` | #868CA3 | #6E748E |
| `edge` | #D6DAE9 | #3A3F57 |

`control` borders fields. `edge` borders chips and secondary buttons, which their label already identifies.

The theme is Light, Dark or System (`client/src/lib/theme.js`); `client/index.html` applies it before the first paint.

## 3. Surfaces

`.panel` is a white card with a `line` border and `shadow-soft`. `shadow-float` is for dialogs, menus, drawer and toasts. `.wash` (the one gradient) sits at the top of the landing page, the closing card, the sign-in side panel and the 404 page. A tool's colour chip appears on its tile or link, on its page titles and in the sign-in highlights. The dashboard and landing page show the six core tools as tiles and the rest as a compact row of buttons. Disabled primary buttons turn grey. An empty state that is all a page shows is `boxed`.

**No blank areas.** An empty tool result shows a labelled example (`ExampleFrame` with a screen from `Screens.jsx`). Text results get a card filled with the tool colour and large white text, never an empty thumbnail (the one use of a tool colour beyond its icon chip). Pages use the full width up to 90rem.

## 4. Spacing and radii

**Scale** (Tailwind units, 4px each): `1 2 3 4 6 8 12 16 24`.

| Gap | Value |
|---|---|
| Label to field, icon to text | `2` |
| Between related controls | `2` to `4` |
| Between form fields | `4` to `6` |
| Page header to content | `mt-8` |
| Between page sections | `mt-12` |
| Page padding | from `<Page>`; don't set your own |

| Radius | Class | For |
|---|---|---|
| 12px | `rounded-lg` | Buttons, fields, chips, navigation, thumbnails |
| 18px | `rounded-xl`, `.panel` | Panels and large media |

`rounded-full` only for spinners and step numbers. No pills.

Touch targets are at least 44px below `lg` and 40px on desktop (built into `.btn`). The main form action is `h-12`.

## 5. Typography

- Page title: `text-3xl font-semibold tracking-tight lg:text-4xl`.
- Section title: `text-sm font-semibold` over a `border-line` rule (`SectionHeader`).
- Body and controls: `text-sm` or `text-base`.
- Headlines are `font-semibold` with tight tracking.
- One solid `btn-primary` per viewport. Other actions are `btn-secondary`, `btn-ghost` or text links.
- No filler copy.

## 6. Passwords

A new password needs 8 to 72 characters with an uppercase letter, a lowercase letter, a number and a symbol. The rules live in `client/src/utils/password.js` and `server/utils/validate.js`; change both together. Sign-in only checks that a password was typed, so older accounts still work.

## 7. Components

Reuse before writing.


Shared classes: `btn` with `btn-primary`, `btn-secondary`, `btn-ghost` or `btn-danger` (add `btn-icon` for icon-only), `panel`, `field`, `meta`, `spinner`, `meter`, `checker`, `prose`.

| Need | Component (`client/src/components/`) |
|---|---|
| Page scroll area, title, section title, empty state, back link | `Page.jsx` |
| Two-panel tool page, field, chips, toggle, upload, progress, copy/download | `ToolWorkspace.jsx` |
| Password field, rule checklist | `PasswordInput.jsx`, `PasswordRules.jsx` |
| Markdown, article with cover, editable article | `Markdown.jsx`, `PostView.jsx`, `ArticleEditor.jsx` |
| Title list, writing options | `TitleCards.jsx`, `WritingOptions.jsx` |
| Confirm, publish | `ConfirmDialog.jsx`, `PublishDialog.jsx` (native `<dialog>`) |
| Like, save, share | `PostActions.jsx` |
| Loading, error | `Skeleton.jsx`, `LoadError.jsx` |
| History row, image comparison, PDF export | `CreationItem.jsx`, `BeforeAfter.jsx`, `PrintButton.jsx` |
| Brand, theme switch | `Brand.jsx`, `ThemeToggle.jsx` |

Code that belongs to one feature lives in `client/src/features/<name>/`. Shared behaviour is in `client/src/utils/`:

| Need | Helper |
|---|---|
| Save as the person types | `useAutosave.js` |
| Save a file the browser made | `download.js` |
| Recognise a repeated request | `newKey.js` |

Add routes in `client/src/utils/navigation.js`. Notifications use `react-hot-toast`, icons `lucide-react`; don't add a second library for either. Use `<Field group>` around anything with more than one control. No pricing, plans or credits anywhere.

## 8. Dialogs and keyboard

- Confirm anything that destroys work with `ConfirmDialog`. It is a native `<dialog>`: focus stays inside, Escape cancels, Enter in a field confirms. After a `danger` confirm, focus moves to the page content.
- When something opens, focus moves into it; when it closes, focus returns to what opened it.
- Don't animate `visibility` on the way in: an element that is still hidden cannot take focus.

## 9. Forbidden

- Panels inside panels.
- Rows of same-size icon cards, except the six `ToolTiles`. Elsewhere use a list, a table or buttons. (Cards for real content, such as projects and posts, are fine.)
- A colored bar down one side of a box.
- Gradients other than `.wash`, gradient text, glass, blur, dot or grid backgrounds.
- `hover:scale-*` and lifting cards on hover.
- Eyebrow labels or pill badges above headings.
- Invented numbers or testimonials.

## 10. Check before finishing UI work

1. Only the listed fonts, tokens, spacing and radii?
2. Reused a shared class or component?
3. Nothing from section 9?
4. Works at 320px, in both themes, with visible keyboard focus?
5. `npm run lint` and `npm run build` pass, and the screen was viewed in a browser?
