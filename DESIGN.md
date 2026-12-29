# Zenith AI design rules

Read this before creating or changing any UI in `client/`. The rules apply to new and edited UI. Untouched screens still break some of them and are migrated only when asked.

**Stack:** React 19 (JSX, not TypeScript), Vite, Tailwind v4, lucide-react. Tailwind v4 has no config file here: theme tokens live in `@theme` in `client/src/index.css`.

**Direction:** quiet, editorial, high contrast. Flat surfaces, hairline borders, left-aligned layouts, wide outer space.

## 1. Fonts

| Role | Font | Use |
|---|---|---|
| UI and headings | Geist | Everything readable |
| Data | JetBrains Mono, `tabular-nums` | Counts, dates, prices, metadata (`.meta`) |

**Never use:** Inter, Roboto, Open Sans, Arial, system-ui.

## 2. Color (90 / 9 / 1)

Tokens are in `client/src/index.css`.

| Share | Tokens |
|---|---|
| 90% canvas | `canvas` #FAFAFA, `surface` #FFFFFF, `line` #E5E7EB |
| 9% ink | `ink` #111827, `muted` #6B7280 |
| 1% accent | `accent` #1442C8: primary action, active state, focus ring |
| Errors only | `danger` #B3261E |

- Use tokens, never hex values or palette classes such as `blue-600` in components.
- No gradients, glows, glass or blur.

## 3. Spacing and shape

- 4px / 8px scale: `1 2 3 4 6 8 12 16 24`.
- Touch targets at least 44px below `lg`, 40px on desktop (built into `.btn`). Main form action 48px (`h-12`).
- Every icon-only button has an `aria-label`. Respect reduced motion.
- Empty states show the tool icon, a short heading and the next step.
- Radius: 6px controls, 8px panels. No pills.
- Separate with 1px `border-line` and tonal shifts, not shadows.

## 4. Type

- Page title: `text-3xl font-semibold tracking-tight` (tool panels: `text-2xl`).
- Body and controls: `text-sm` or `text-base`.
- Landing headline only: `font-extralight` with one phrase in `font-extrabold`, up to `text-8xl`.
- Headings and buttons are 2 to 4 words. No filler copy.
- One solid `btn-primary` per viewport. Other actions are `btn-secondary` or text links.

## 5. Components: reuse before writing

### Shared classes (`client/src/index.css`)

`btn` with `btn-primary` or `btn-secondary`, `panel`, `field`, `meta`, `spinner`.

### Already in the repo (paths are from `client/src/pages/`)

| Need | Import |
|---|---|
| Two-panel tool page | `import { ToolWorkspace } from "../components/ToolWorkspace"` |
| Panel title with icon | `import { PanelHeader } from "../components/ToolWorkspace"` |
| Labelled form field | `import { Field } from "../components/ToolWorkspace"` |
| Single-choice chips | `import { OptionGroup } from "../components/ToolWorkspace"` |
| On/off setting | `import { ToggleRow } from "../components/ToolWorkspace"` |
| File upload | `import { UploadBox } from "../components/ToolWorkspace"` |
| Copy / download button | `import { ResultAction } from "../components/ToolWorkspace"` |
| Generated text / image | `import { MarkdownResult, ImageResult } from "../components/ToolWorkspace"` |
| Article with cover | `import PostView from "../components/PostView"` |
| Markdown with tables | `import Markdown from "../components/Markdown"` |
| Editable article | `import ArticleEditor from "../components/ArticleEditor"` |
| Title cards | `import TitleCards from "../components/TitleCards"` |
| Optional writing settings | `import WritingOptions from "../components/WritingOptions"` |
| Publish with caption and tags | `import PublishDialog from "../components/PublishDialog"` |
| Like, save, share | `import PostActions from "../components/PostActions"` |
| Ask before acting | `import ConfirmDialog from "../components/ConfirmDialog"` |
| Image comparison | `import BeforeAfter from "../components/BeforeAfter"` |
| Save as PDF | `import PrintButton from "../components/PrintButton"` |
| History row | `import CreationItem from "../components/CreationItem"` |
| App navigation | `components/Sidebar.jsx` (used by `pages/Layout.jsx`) |
| Landing sections | `components/{Navbar,Hero,AiTools,Footer}.jsx` |
| Route guard | `components/ProtectedRoute.jsx` |
| Form page with labelled rows | the `Section` layout in `pages/Settings.jsx` |

Helpers: `inputClass`, `toolOptions`, `copyToClipboard` from `../utils/toolWorkspace`; article helpers from `../utils/article`; `useStoredState` from `../utils/useStoredState`; `api` from `../lib/api`; `streamArticle` from `../lib/streamArticle`; `useAuth` from `../context/auth`; `assets` from `../assets/assets`.

Loading, error and dialog states use `components/Skeleton.jsx`, `components/LoadError.jsx` and `components/ConfirmDialog.jsx` (native `<dialog>`). No pricing, plans or credits anywhere in the UI.

Notifications use `react-hot-toast`. Icons use `lucide-react`. Do not add a second library for either.

### shadcn/ui primitives: NOT installed yet

Before the first use: add the `@` alias (`vite.config.js` and `jsconfig.json`), run `npx shadcn@latest init` choosing JavaScript, map its CSS variables to the tokens above, then add only what is needed.

| Primitive | Import after install | Replaces |
|---|---|---|
| Button | `@/components/ui/button` | Hand-written button class strings |
| Input, Textarea, Label | `@/components/ui/{input,textarea,label}` | `inputClass`, inside `Field` |
| Dialog | `@/components/ui/dialog` | The hand-rolled post popup in `Community.jsx` |
| Switch | `@/components/ui/switch` | The checkbox inside `ToggleRow` |
| Toggle Group | `@/components/ui/toggle-group` | The buttons inside `OptionGroup` |
| Tabs, Table, Skeleton | `@/components/ui/{tabs,table,skeleton}` | New needs |

Swap primitives **inside** the existing components so their props and callers stay the same. Never copy a component to restyle it.

## 6. Forbidden

- Three rounded cards in a row. Use a list, a table, or an uneven split (8/4, 7/5).
- Centered-everything heroes. Align left on a grid.
- Faint drop shadows (about 0.1 opacity) on everything. Separate with `border-line` and space. Only floating layers (dialog, menu, mobile drawer) get a shadow.
- Purple or indigo gradients on white.
- Blurred color blobs, glass (`backdrop-blur`), gradient text.
- `hover:scale-*` and lifting cards on hover.
- Pill badge with a sparkle icon above a heading.
- Invented numbers or testimonials ("+92%", "10,000+ creators", "John Doe").

## 7. Check before finishing UI work

1. Only the listed fonts and color tokens?
2. Spacing on the 4/8px scale?
3. Reused a shared class or component?
4. Nothing from section 6?
5. Works at 375px wide, with visible keyboard focus?
6. `npm run lint` and `npm run build` pass, and the screen was viewed in a browser?
