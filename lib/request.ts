import { isSafeName } from "./sessions";
import type { SessionRef } from "./types";

/** Valida o corpo `{ items: [{ project, id }] }` vindo do cliente. */
export async function parseItems(
  request: Request,
): Promise<SessionRef[] | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }

  const raw = (body as { items?: unknown })?.items;
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const items: SessionRef[] = [];
  for (const entry of raw) {
    const project = (entry as { project?: unknown })?.project;
    const id = (entry as { id?: unknown })?.id;
    if (typeof project !== "string" || typeof id !== "string") return null;
    if (!isSafeName(project) || !isSafeName(id)) return null;
    items.push({ project, id });
  }

  return items;
}
