"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session, SessionRef } from "@/lib/types";

export type Tab = "sessions" | "trash";

type State = {
  sessions: Session[];
  trash: Session[];
  loading: boolean;
  error: string | null;
};

async function fetchList(url: string): Promise<Session[]> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Falha ao carregar sessoes");
  }
  const data = (await response.json()) as { sessions: Session[] };
  return data.sessions;
}

async function post(url: string, items: SessionRef[]): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Falha na operacao");
  }
}

export function useSessions() {
  const [state, setState] = useState<State>({
    sessions: [],
    trash: [],
    loading: true,
    error: null,
  });

  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [sessions, trash] = await Promise.all([
        fetchList("/api/sessions"),
        fetchList("/api/trash"),
      ]);
      setState({ sessions, trash, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      try {
        await action();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : "Erro desconhecido",
        }));
      }
      await reload();
    },
    [reload],
  );

  return {
    ...state,
    reload,
    rename: (ref: SessionRef, title: string | null) =>
      run(async () => {
        const response = await fetch("/api/sessions/title", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...ref, title }),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error ?? "Falha ao renomear");
        }
      }),
    moveToTrash: (items: SessionRef[]) =>
      run(() => post("/api/sessions/delete", items)),
    restore: (items: SessionRef[]) =>
      run(() => post("/api/trash/restore", items)),
    purge: (items: SessionRef[]) => run(() => post("/api/trash/purge", items)),
    emptyTrash: () =>
      run(async () => {
        const response = await fetch("/api/trash", { method: "DELETE" });
        if (!response.ok) throw new Error("Falha ao esvaziar a lixeira");
      }),
  };
}
