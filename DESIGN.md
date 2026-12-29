# Zenith AI design rules

Read this before creating or changing any UI in `client/`.

**Stack:** React 19 (JSX, not TypeScript), Vite, Tailwind v4, lucide-react. There is no Tailwind config file: tokens live in `@theme` in `client/src/index.css`, and that file is the source of truth for values.

**Direction:** quiet and flat. Content sits on the page, separated by space and thin rules. A border appears only where it marks a real object or control. Left-aligned layouts.

## 1. Fonts

| Role | Font | Use |
|---|---|---|
| UI and headings | Geist | Everything readable |
| Data | JetBrains Mono, `tabular-nums` | Counts, dates, metadata (`.meta`) |

Never use Inter, Roboto, Open Sans, Arial or system-ui.

## 2. Semantic colors

Every token has a light and a dark value, so components use the name and never check the theme. No hex values or palette classes (`blue-600`) in components.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | #F3F5FA | #101114 | Page background, result areas |
| `sidebar` | #FFFFFF | #15161A | App navigation |
| `surface` | #FFFFFF | #191A1F | Panels, fields |
| `raised` | #FFFFFF | #222329 | Dialogs, menus, toasts |
| `hover` | #EEF1F8 | #222329 | Hover and selected rows |
| `line` | #E2E7F1 | #303139 | Dividers and panel edges. Decorative only |
| `control` | #858C9B | #70717B | Borders of fields, secondary buttons and chips (3:1) |
| `ink` | #111827 | #F4F4F7 | Text |
| `muted` | #646B78 | #A1A1AA | Secondary text |
| `accent` | #2147D6 | #8EA8FF | Links, active state, focus ring |
| `accent-solid` | #2147D6 | #3D60E0 | Primary button (white text) |
| `accent-soft` | #E9EEFF | #1D2547 | Selected item |
| `danger` | #B3261E | #F28B82 | Errors and destructive actions |
| `success`, `warning` | | | Status, always with an icon or words |
| `overlay` | | | Behind dialogs and the drawer |

The theme is Light, Dark or System (`client/src/lib/theme.js`). `client/index.html` applies it before the first paint; keep the two in step.

## 3. Surfaces

| Level | How | For |
|---|---|---|
| 0 Page | `bg-canvas` | Everything by default. Sections and lists sit here with no box |
| 1 Panel | `.panel` (surface + `line` border, no shadow) | One object: a preview, a document, a form card |
| 2 Floating | `bg-raised`, border, `shadow-float` | Dialogs, menus, drawer, toasts |

- Never put a panel inside a panel.
- `shadow-float` is the only shadow, and only on level 2.
- No gradients, glows, glass, blur, background patterns or icon tiles.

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
| 8px | `rounded-lg` | Buttons, fields, chips, navigation, thumbnails |
| 12px | `rounded-xl`, `.panel` | Panels and large media |

`rounded-full` only for spinners and step numbers. No pills.

Touch targets are at least 44px below `lg` and 40px on desktop (built into `.btn`). The main form action is `h-12`.

## 5. Typography

- Page title: `text-3xl font-semibold tracking-tight` (tool panels: `text-2xl`).
- Section title: `text-sm font-semibold` over a `border-line` rule (`SectionHeader`).
- Body and controls: `text-sm` or `text-base`.
- Landing headline only: `font-extralight` with one phrase in `font-extrabold`.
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

Add routes in `client/src/utils/navigation.js`. Notifications use `react-hot-toast`, icons `lucide-react`; don't add a second library for either. Use `<Field group>` around anything with more than one control. No pricing, plans or credits anywhere.

## 8. Forbidden

- Panels inside panels.
- Rows of same-size icon cards used as page structure. Use a list, a table or buttons. (A gallery of real content is fine.)
- A colored bar down one side of a box.
- Gradients, gradient text, glass, blur, dot or grid backgrounds.
- `hover:scale-*` and lifting cards on hover.
- Eyebrow labels or pill badges above headings.
- Invented numbers or testimonials.

## 9. Check before finishing UI work

1. Only the listed fonts, tokens, spacing and radii?
2. Reused a shared class or component?
3. Nothing from section 8?
4. Works at 320px, in both themes, with visible keyboard focus?
5. `npm run lint` and `npm run build` pass, and the screen was viewed in a browser?
