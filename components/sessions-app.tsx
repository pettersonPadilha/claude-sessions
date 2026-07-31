"use client";

import { useMemo, useState } from "react";
import { useSessions, type Tab } from "@/hooks/use-sessions";
import type { Session, SessionRef } from "@/lib/types";
import { SessionCard } from "./session-card";
import { ConfirmDialog } from "./confirm-dialog";
import { Toolbar, type SortKey } from "./toolbar";

type Dialog = {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  action: () => void;
};

const keyOf = (item: SessionRef) => `${item.project}/${item.id}`;

function sortSessions(items: Session[], sort: SortKey): Session[] {
  const copy = [...items];
  if (sort === "size") return copy.sort((a, b) => b.bytes - a.bytes);
  if (sort === "title") return copy.sort((a, b) => a.title.localeCompare(b.title));
  return copy.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
}

function matches(session: Session, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    session.title.toLowerCase().includes(q) ||
    session.defaultTitle.toLowerCase().includes(q) ||
    session.projectLabel.toLowerCase().includes(q) ||
    session.id.toLowerCase().includes(q) ||
    (session.gitBranch?.toLowerCase().includes(q) ?? false)
  );
}

export function SessionsApp() {
  const store = useSessions();
  const [tab, setTab] = useState<Tab>("sessions");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const source = tab === "sessions" ? store.sessions : store.trash;

  const visible = useMemo(
    () => sortSessions(source.filter((s) => matches(s, query)), sort),
    [source, query, sort],
  );

  const totalBytes = useMemo(
    () => source.reduce((sum, s) => sum + s.bytes, 0),
    [source],
  );

  const selectedItems = visible.filter((s) => selected.has(keyOf(s)));

  const switchTab = (next: Tab) => {
    setTab(next);
    setSelected(new Set());
    setEditingKey(null);
  };

  const rename = (session: Session, title: string | null) => {
    setEditingKey(null);
    if ((title ?? null) === session.customTitle) return;
    void store.rename({ project: session.project, id: session.id }, title);
  };

  const toggle = (session: Session) => {
    setSelected((prev) => {
      const next = new Set(prev);
      const key = keyOf(session);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) =>
      prev.size === visible.length
        ? new Set()
        : new Set(visible.map((s) => keyOf(s))),
    );
  };

  const runAndClear = (action: () => Promise<void>) => {
    setDialog(null);
    setSelected(new Set());
    void action();
  };

  const confirmDelete = (items: Session[]) => {
    setDialog({
      title: "Mover para a lixeira",
      message: `${items.length} sessao(oes) sairao de ~/.claude/projects e vao para ~/.claude/sessions-trash. Da para restaurar depois.`,
      confirmLabel: "Mover",
      danger: false,
      action: () => runAndClear(() => store.moveToTrash(items)),
    });
  };

  const confirmPurge = (items: Session[]) => {
    setDialog({
      title: "Apagar definitivamente",
      message: `${items.length} sessao(oes) serao removidas do disco. Nao tem como desfazer.`,
      confirmLabel: "Apagar de vez",
      danger: true,
      action: () => runAndClear(() => store.purge(items)),
    });
  };

  const confirmEmpty = () => {
    setDialog({
      title: "Esvaziar a lixeira",
      message: `Todas as ${store.trash.length} sessoes da lixeira serao apagadas do disco. Nao tem como desfazer.`,
      confirmLabel: "Esvaziar",
      danger: true,
      action: () => runAndClear(() => store.emptyTrash()),
    });
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16">
      <Toolbar
        tab={tab}
        onTabChange={switchTab}
        sessionsCount={store.sessions.length}
        trashCount={store.trash.length}
        query={query}
        onQueryChange={setQuery}
        sort={sort}
        onSortChange={setSort}
        totalBytes={totalBytes}
        selectedCount={selectedItems.length}
        allSelected={visible.length > 0 && selected.size === visible.length}
        onToggleAll={toggleAll}
        onReload={() => void store.reload()}
      >
        {tab === "sessions" ? (
          <BulkButton tone="accent" onClick={() => confirmDelete(selectedItems)}>
            Mover para a lixeira
          </BulkButton>
        ) : (
          <>
            <BulkButton onClick={() => void store.restore(selectedItems)}>
              Restaurar
            </BulkButton>
            <BulkButton tone="danger" onClick={() => confirmPurge(selectedItems)}>
              Apagar de vez
            </BulkButton>
          </>
        )}
      </Toolbar>

      {store.error && (
        <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {store.error}
        </p>
      )}

      {tab === "trash" && store.trash.length > 0 && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={confirmEmpty}
            className="text-xs font-medium text-danger/85 transition hover:text-danger"
          >
            Esvaziar lixeira
          </button>
        </div>
      )}

      {store.loading ? (
        <p className="mt-10 text-center text-sm text-muted">
          Lendo ~/.claude/projects...
        </p>
      ) : visible.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted">
          {query ? "Nenhuma sessao bate com a busca." : "Nada por aqui."}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {visible.map((session) => (
            <SessionCard
              key={keyOf(session)}
              session={session}
              selected={selected.has(keyOf(session))}
              editing={editingKey === keyOf(session)}
              onToggle={() => toggle(session)}
              onStartEdit={() => setEditingKey(keyOf(session))}
              onCancelEdit={() => setEditingKey(null)}
              onRename={(title) => rename(session, title)}
              actions={
                tab === "sessions" ? (
                  <>
                    <RowButton onClick={() => setEditingKey(keyOf(session))}>
                      Renomear
                    </RowButton>
                    <RowButton
                      tone="accent"
                      onClick={() => confirmDelete([session])}
                    >
                      Excluir
                    </RowButton>
                  </>
                ) : (
                  <>
                    <RowButton onClick={() => void store.restore([session])}>
                      Restaurar
                    </RowButton>
                    <RowButton tone="danger" onClick={() => confirmPurge([session])}>
                      Apagar
                    </RowButton>
                  </>
                )
              }
            />
          ))}
        </ul>
      )}

      {dialog && (
        <ConfirmDialog
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.confirmLabel}
          danger={dialog.danger}
          onConfirm={dialog.action}
          onCancel={() => setDialog(null)}
        />
      )}
    </main>
  );
}

type Tone = "neutral" | "accent" | "danger";

const BULK_TONES: Record<Tone, string> = {
  neutral: "bg-active text-ink hover:bg-line-strong",
  accent: "bg-accent text-canvas hover:bg-accent-strong",
  danger: "bg-danger text-canvas hover:brightness-110",
};

const ROW_TONES: Record<Tone, string> = {
  neutral: "text-muted hover:bg-active hover:text-ink",
  accent: "text-accent hover:bg-accent/12",
  danger: "text-danger hover:bg-danger/12",
};

function BulkButton({
  tone = "neutral",
  onClick,
  children,
}: {
  tone?: Tone;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${BULK_TONES[tone]}`}
    >
      {children}
    </button>
  );
}

function RowButton({
  tone = "neutral",
  onClick,
  children,
}: {
  tone?: Tone;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded px-2 py-1 text-xs font-medium transition ${ROW_TONES[tone]}`}
    >
      {children}
    </button>
  );
}
