# Zenith AI design rules

Read this before creating or changing any UI in `client/`.

**Stack:** React 19 (JSX, not TypeScript), Vite, Tailwind v4, lucide-react. There is no Tailwind config file: tokens live in `@theme` in `client/src/index.css`, and that file is the source of truth for values.

**Direction:** a quiet workbench. Flat white panels on a cool grey canvas, hairline borders, one blue-violet for actions and selection, and each tool's own tone carried by its icon and by previews of the work made with it. Shadows are only for things that float. The list of tools, with icons and tones, is in `client/src/assets/assets.js`.

## 1. Fonts

| Role | Font | Use |
|---|---|---|
| Display | Bricolage Grotesque (`font-display`, and every `h1`) | Page titles, landing headings, names shown as artwork |
| UI | Geist | Everything else |
| Data | Geist Mono, `tabular-nums` | Counts, sizes, ratios (`.meta`) |

## 2. Semantic colors

Components use token names, never hex values. Values for both themes live in `client/src/index.css`.

| Token | Light | Dark |
|---|---|---|
| `canvas` | #F7F8FA | #0B0D12 |
| `sidebar` | #FFFFFF | #0F1218 |
| `surface` | #FFFFFF | #12151D |
| `raised` | #FFFFFF | #191D27 |
| `hover` | #F0F2F5 | #1E2330 |
| `line` | #E2E8F0 | #252B37 |
| `ink` | #111827 | #F1F5F9 |
| `muted` | #56617A | #9CA6B6 |
| `accent` | #463BD9 | #A29AFF |
| `accent-solid` | #5145F5 | #5B4EF2 |
| `accent-soft` | #EEEDFE | #1F1C45 |
| `control` | #858DA0 | #6B7488 |
| `edge` | #D3DAE5 | #323A4A |

`control` borders fields. `edge` borders chips and secondary buttons. A tool's tone is set with a `tone-*` class and drawn with `.tool-chip` (icon in the tone, on a faint tint of it). Never a solid tone block behind white text.

The theme is Light, Dark or System (`client/src/lib/theme.js`); `client/index.html` applies it before the first paint.

## 3. Shell

- **Sidebar:** grouped full names; folds to icons on desktop (remembered), a drawer below `lg`. The current page is a soft accent tint with an accent icon.
- **Top bar:** breadcrumbs (`crumbs` in `utils/navigation.js`), the command menu (Ctrl/Cmd+K), theme, account menu.
- **Command menu** (`CommandPalette.jsx`): pages, actions and the person's own work by title. Add new destinations through `navGroups`.

## 4. Layouts

A page takes the shape of its job. Don't force every tool into the same two columns.

| Job | Shape |
|---|---|
| Dashboard | Creation box, previews of recent work, tools listed by group |
| Settings-and-result tools | `ToolWorkspace` (23rem settings, wide result); `layout="compare"` for long text on both sides |
| Documents | Source on the left, assistant on the right |
| Presentations | Slides, stage, inspector |
| Brand kit | A guideline: preview, then named sections |
| Workflows | Steps joined by a line, each with its tone |
| Lists of made things | Cards that preview the thing (`CreationCard`, deck and brand cards); rows with a tool chip otherwise |

Below `lg`, two-sided screens show one side at a time with `PaneTabs`.

**No blank areas.** An empty tool result shows a labelled example (`ExampleFrame` with a screen from `Screens.jsx`).

## 5. Spacing, shape and type

- Scale in Tailwind units: `1 2 3 4 5 6 8 10 12`. Page padding comes from `<Page>`.
- Radii: `rounded-lg` 8px (controls), `rounded-xl` 12px (`.panel`), `rounded-2xl` 16px (previews, dialogs, the creation box). `rounded-full` only for avatars, spinners and step numbers.
- Page title `text-2xl` to `text-[28px]`; section title `text-base font-semibold`; body `text-sm` or `text-base`.
- One solid `btn-primary` per view. Views of one area use `.tabs`.
- Touch targets are at least 44px below `lg`.
- Motion is CSS, 150–200ms, and stops under `prefers-reduced-motion`.

## 6. Passwords

A new password needs 8 to 72 characters with an uppercase letter, a lowercase letter, a number and a symbol. The rules live in `client/src/utils/password.js` and `server/utils/validate.js`; change both together. Sign-in only checks that a password was typed, so older accounts still work.

## 7. Components

Reuse before writing.


Shared classes: `tool-chip` with a `tone-*`, `tabs` and `tab`, `menu-item`, `kbd`, `btn` with `btn-primary`, `btn-secondary`, `btn-ghost` or `btn-danger` (add `btn-icon` for icon-only), `panel`, `field`, `meta`, `spinner`, `meter`, `checker`, `prose`.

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
- Rows of same-size icon cards as page structure.
- A colored bar down one side of a box.
- Decorative gradients, gradient text, glass, blur, dot or grid backgrounds.
- `hover:scale-*` and lifting cards on hover.
- Eyebrow labels or pill badges above headings.
- Invented numbers or testimonials. Example content is labelled as such.

## 10. Check before finishing UI work

1. Only the listed fonts, tokens, spacing and radii?
2. Reused a shared class or component?
3. Nothing from section 9?
4. Works at 320px, in both themes, with visible keyboard focus?
5. `npm run lint` and `npm run build` pass, and the screen was viewed in a browser?
