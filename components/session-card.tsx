"use client";

import type { Session } from "@/lib/types";
import { formatBytes, formatDateTime, formatRelative } from "@/lib/format";
import { TitleEditor } from "./title-editor";

type Props = {
  session: Session;
  selected: boolean;
  editing: boolean;
  onToggle: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onRename: (title: string | null) => void;
  actions: React.ReactNode;
};

export function SessionCard({
  session,
  selected,
  editing,
  onToggle,
  onStartEdit,
  onCancelEdit,
  onRename,
  actions,
}: Props) {
  return (
    <li
      className={`group rounded-xl border p-4 transition ${
        selected
          ? "border-accent/50 bg-accent/8"
          : "border-line bg-panel hover:border-line-strong hover:bg-panel-raised"
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={`Selecionar sessao ${session.title}`}
          className="mt-1 size-4 shrink-0 accent-accent"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            {editing ? (
              <TitleEditor
                value={session.customTitle ?? session.defaultTitle}
                placeholder={session.defaultTitle}
                onCancel={onCancelEdit}
                onSubmit={onRename}
              />
            ) : (
              <p
                onDoubleClick={onStartEdit}
                title="Duplo clique para renomear"
                className="min-w-0 flex-1 cursor-text text-sm font-medium text-ink"
              >
                {session.title}
              </p>
            )}
            <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
              {actions}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span
              className="font-mono text-ink/70"
              title={session.cwd ?? session.projectLabel}
            >
              {session.projectLabel}
            </span>
            {session.gitBranch && (
              <span className="font-mono">⎇ {session.gitBranch}</span>
            )}
            <span title={formatDateTime(session.modifiedAt)}>
              {formatRelative(session.modifiedAt)}
            </span>
            <span className="font-mono">{formatBytes(session.bytes)}</span>
            {session.hasAttachments && <span>+ anexos</span>}
            {session.customTitle && (
              <span
                className="truncate text-muted/70 italic"
                title={session.defaultTitle}
              >
                era: {session.defaultTitle}
              </span>
            )}
            {session.isRecent && (
              <span className="rounded bg-ok/15 px-1.5 py-0.5 font-medium text-ok">
                em uso agora?
              </span>
            )}
          </div>

          <p className="mt-1 font-mono text-[11px] text-muted/45">
            {session.id}
          </p>
        </div>
      </div>
    </li>
  );
}
