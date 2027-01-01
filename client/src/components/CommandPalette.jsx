import { createElement, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, FileText, Monitor, Moon, Plus, Search, Sun } from "lucide-react";
import api from "../lib/api";
import { useTheme } from "../lib/theme";
import { navItems } from "../utils/navigation";
import { WORK, linkTo } from "../features/workspace/work";

const themes = [
  ["light", "Light theme", Sun],
  ["dark", "Dark theme", Moon],
  ["system", "Match system theme", Monitor],
];

// Ctrl/Cmd+K: go to a page, start something, or open your own work by title.
// Mounted only while open, so every opening starts fresh.
const CommandPalette = ({ onClose }) => {
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const dialog = useRef(null);
  const list = useRef(null);
  const [query, setQuery] = useState("");
  const [work, setWork] = useState({ q: "", items: [] });
  const [active, setActive] = useState(0);
  const q = query.trim();

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (!q) return undefined;
    let stale = false;
    const timer = setTimeout(() => {
      api
        .get("/api/workspace/items", { params: { q } })
        .then(({ data }) => !stale && setWork({ q, items: data.items.slice(0, 6) }))
        .catch(() => !stale && setWork({ q, items: [] }));
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  const go = (to, state) => () => navigate(to, { state });
  const matches = ({ label }) => label.toLowerCase().includes(q.toLowerCase());
  const searching = q && work.q !== q;

  const groups = [
    // Only replies to what is typed now; an older reply would mislead.
    ["Your work", q && work.q === q ? work.items.map((item) => {
      const { to, state } = linkTo(item);
      return { id: `${item.type}-${item.id}`, label: item.title || "Untitled", hint: WORK[item.type].label, Icon: FileText, run: go(to, state) };
    }) : []],
    ["Go to", navItems.map(({ to, label, Icon }) => ({ id: to, label, Icon, run: go(to) })).filter(matches)],
    ["Actions", [
      { id: "new-post", label: "New post", Icon: Plus, run: go("/ai/content-studio", { fresh: true }) },
      ...themes.map(([value, label, Icon]) => ({ id: value, label, Icon, run: () => setTheme(value) })),
    ].filter(matches)],
    ["Search", q ? [{ id: "library", label: `Search the library for “${q}”`, Icon: Search, run: go("/ai/projects", { q }) }] : []],
  ].filter(([, items]) => items.length);

  const flat = groups.flatMap(([, items]) => items);
  const index = Math.min(active, Math.max(flat.length - 1, 0));

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const run = (command) => {
    dialog.current.close();
    command.run();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index + (event.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing && flat[index]) {
      event.preventDefault();
      run(flat[index]);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Command menu"
      onClose={onClose}
      // A click on the dialog itself is a click on the backdrop.
      onClick={(event) => event.target === event.currentTarget && dialog.current.close()}
      className="mx-auto mt-[10vh] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-2xl border border-line bg-raised p-0 text-ink shadow-float backdrop:bg-overlay/50"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="commands"
          aria-activedescendant={flat[index] && `command-${flat[index].id}`}
          aria-label="Search pages, actions and your work"
          placeholder="Search pages, actions and your work"
          maxLength={100}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
        <kbd aria-hidden="true" className="kbd hidden sm:block">Esc</kbd>
      </div>

      <div ref={list} id="commands" role="listbox" aria-label="Commands" className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain p-2">
        {groups.map(([group, items]) => (
          <div key={group} role="group" aria-label={group}>
            <p aria-hidden="true" className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted">{group}</p>
            {items.map((command) => (
              <button
                key={command.id}
                id={`command-${command.id}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={command === flat[index]}
                onMouseMove={() => setActive(flat.indexOf(command))}
                onClick={() => run(command)}
                className="menu-item"
              >
                {createElement(command.Icon, { "aria-hidden": true, className: "h-4 w-4 shrink-0 text-muted" })}
                <span className="min-w-0 flex-1 truncate">{command.label}</span>
                {command.hint && <span className="text-xs text-muted">{command.hint}</span>}
                {command === flat[index] && <CornerDownLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />}
              </button>
            ))}
          </div>
        ))}
      </div>
      {/* Outside the list, which may only hold options. */}
      <p role="status" className={searching || !flat.length ? "px-4 py-3 text-sm text-muted" : "sr-only"}>
        {searching ? "Searching your work…" : flat.length ? "" : "Nothing matches"}
      </p>
    </dialog>
  );
};

export default CommandPalette;
