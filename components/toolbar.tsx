"use client";

import type { Tab } from "@/hooks/use-sessions";
import { formatBytes } from "@/lib/format";
import { Select, type SelectOption } from "./select";

export type SortKey = "recent" | "size" | "title";

type Props = {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  sessionsCount: number;
  trashCount: number;
  query: string;
  onQueryChange: (value: string) => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  totalBytes: number;
  selectedCount: number;
  allSelected: boolean;
  onToggleAll: () => void;
  onReload: () => void;
  children: React.ReactNode;
};

const SORT_OPTIONS: readonly SelectOption<SortKey>[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "size", label: "Maiores" },
  { value: "title", label: "Titulo (A-Z)" },
];

export function Toolbar({
  tab,
  onTabChange,
  sessionsCount,
  trashCount,
  query,
  onQueryChange,
  sort,
  onSortChange,
  totalBytes,
  selectedCount,
  allSelected,
  onToggleAll,
  onReload,
  children,
}: Props) {
  return (
    <div className="sticky top-0 z-10 space-y-3 border-b border-line bg-canvas/95 pt-5 pb-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <TabButton
          active={tab === "sessions"}
          onClick={() => onTabChange("sessions")}
          label="Sessoes"
          count={sessionsCount}
        />
        <TabButton
          active={tab === "trash"}
          onClick={() => onTabChange("trash")}
          label="Lixeira"
          count={trashCount}
        />
        <span className="ml-auto font-mono text-xs text-muted">
          {formatBytes(totalBytes)} em disco
        </span>
        <button
          type="button"
          onClick={onReload}
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink/80 transition hover:border-line-strong hover:bg-hover"
        >
          Recarregar
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Buscar por titulo, projeto ou id..."
          className="min-w-60 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none"
        />
        <Select
          value={sort}
          options={SORT_OPTIONS}
          onChange={onSortChange}
          label="Ordenar por"
        />
      </div>

      <div className="flex min-h-9 flex-wrap items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={onToggleAll}
            className="size-4 accent-accent"
          />
          Selecionar tudo
        </label>
        {selectedCount > 0 && (
          <>
            <span className="text-xs text-muted">
              {selectedCount} selecionada(s)
            </span>
            {children}
          </>
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-active text-ink"
          : "text-muted hover:bg-hover hover:text-ink/80"
      }`}
    >
      {label}
      <span
        className={`ml-2 font-mono text-xs ${active ? "text-accent" : "text-muted/70"}`}
      >
        {count}
      </span>
    </button>
  );
}
