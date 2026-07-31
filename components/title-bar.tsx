"use client";

import { useSyncExternalStore } from "react";

type AppWindow = {
  minimize: () => void;
  toggleMaximize: () => void;
  close: () => void;
  getMaximized: () => boolean;
  subscribe: (callback: () => void) => () => void;
};

declare global {
  interface Window {
    appWindow?: AppWindow;
  }
}

const noop = () => () => {};

/** A ponte so aparece dentro do Electron; no navegador fica null. */
function useAppWindow(): AppWindow | null {
  return useSyncExternalStore(
    noop,
    () => window.appWindow ?? null,
    () => null,
  );
}

function useMaximized(api: AppWindow | null): boolean {
  return useSyncExternalStore(
    (onChange) => api?.subscribe(onChange) ?? noop(),
    () => api?.getMaximized() ?? false,
    () => false,
  );
}

/**
 * Barra de titulo propria (a janela do Electron e frameless). Fora do Electron
 * — `pnpm dev` no navegador — os controles somem e sobra so o cabecalho.
 */
export function TitleBar() {
  const api = useAppWindow();
  const maximized = useMaximized(api);

  return (
    <header
      style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      onDoubleClick={() => api?.toggleMaximize()}
      className="flex h-11 shrink-0 items-center gap-3 border-b border-line bg-panel-deep px-4 select-none"
    >
      <Mark />
      <p className="truncate text-[13px] font-medium text-ink/90">
        Sessoes do Claude
      </p>
      <span className="truncate font-mono text-[11px] text-muted">
        ~/.claude/projects
      </span>

      {api && (
        <div
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          className="ml-auto flex items-center gap-2"
        >
          <WindowButton
            label="Minimizar"
            color="bg-warn"
            onClick={api.minimize}
          />
          <WindowButton
            label={maximized ? "Restaurar" : "Maximizar"}
            color="bg-ok"
            onClick={api.toggleMaximize}
          />
          <WindowButton label="Fechar" color="bg-danger" onClick={api.close} />
        </div>
      )}
    </header>
  );
}

/** Mesma marca do icone do app: tres linhas de sessao decrescentes. */
function Mark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-accent"
    >
      <rect x="1" y="3" width="14" height="2.6" rx="1.3" fill="currentColor" />
      <rect
        x="1"
        y="6.9"
        width="10"
        height="2.6"
        rx="1.3"
        fill="currentColor"
        opacity="0.78"
      />
      <rect
        x="1"
        y="10.8"
        width="6"
        height="2.6"
        rx="1.3"
        fill="currentColor"
        opacity="0.55"
      />
    </svg>
  );
}

function WindowButton({
  label,
  color,
  onClick,
}: {
  label: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // no-drag tambem no botao: a regiao de arrasto do pai engole o clique se
      // so o container estiver marcado.
      style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
      className={`size-3 rounded-full ${color} opacity-85 transition hover:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink/40`}
    />
  );
}
