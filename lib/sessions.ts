import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import type { Session } from "./types";
import { readTitles } from "./titles";

export const PROJECTS_DIR = path.join(os.homedir(), ".claude", "projects");
// Fica FORA de ~/.claude/projects de proposito: qualquer pasta ali dentro
// e interpretada pelo Claude Code como um projeto.
export const TRASH_DIR = path.join(os.homedir(), ".claude", "sessions-trash");

const HEAD_SCAN_LINES = 400;
const RECENT_THRESHOLD_MS = 10 * 60 * 1000;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export type { Session } from "./types";

type HeadInfo = {
  title: string | null;
  cwd: string | null;
  gitBranch: string | null;
  version: string | null;
  startedAt: string | null;
};

/** Rejeita qualquer nome que possa escapar do diretorio base. */
export function isSafeName(name: string): boolean {
  return ID_PATTERN.test(name) && !name.includes("..");
}

function assertSafe(project: string, id: string) {
  if (!isSafeName(project) || !isSafeName(id)) {
    throw new Error("Identificador invalido");
  }
}

/** "-home-petterson-Downloads-app" -> "~/Downloads/app" */
function decodeProjectLabel(dirName: string): string {
  const decoded = dirName.replace(/^-/, "/").replace(/-/g, "/");
  const home = os.homedir();
  return decoded.startsWith(home) ? `~${decoded.slice(home.length)}` : decoded;
}

function firstTextBlock(content: unknown): string | null {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return null;
  for (const block of content) {
    if (block && typeof block === "object" && "text" in block) {
      const text = (block as { text?: unknown }).text;
      if (typeof text === "string" && text.trim()) return text;
    }
  }
  return null;
}

/** Descarta comandos, saidas de comando e injecoes do harness. */
function isNoise(text: string): boolean {
  const t = text.trimStart();
  return (
    t.startsWith("<command-name>") ||
    t.startsWith("<local-command-stdout>") ||
    t.startsWith("<system-reminder>") ||
    t.startsWith("Caveat:") ||
    t.startsWith("[Request interrupted")
  );
}

function cleanTitle(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 160 ? `${flat.slice(0, 160)}...` : flat;
}

/**
 * Le so o inicio do arquivo. Sessoes chegam a 30 MB e ler tudo para montar
 * a lista deixaria a pagina inutilizavel.
 */
async function readHead(filePath: string): Promise<HeadInfo> {
  const info: HeadInfo = {
    title: null,
    cwd: null,
    gitBranch: null,
    version: null,
    startedAt: null,
  };

  const stream = createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let seen = 0;
  try {
    for await (const line of rl) {
      if (++seen > HEAD_SCAN_LINES) break;
      if (!line.trim()) continue;

      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }

      if (!info.startedAt && typeof entry.timestamp === "string") {
        info.startedAt = entry.timestamp;
      }
      if (!info.cwd && typeof entry.cwd === "string") info.cwd = entry.cwd;
      if (!info.gitBranch && typeof entry.gitBranch === "string") {
        info.gitBranch = entry.gitBranch;
      }
      if (!info.version && typeof entry.version === "string") {
        info.version = entry.version;
      }

      if (info.title) continue;
      if (entry.type !== "user" || entry.isMeta === true) continue;
      if (entry.isSidechain === true) continue;

      const message = entry.message as { content?: unknown } | undefined;
      const text = firstTextBlock(message?.content);
      if (text && text.trim() && !isNoise(text)) {
        info.title = cleanTitle(text);
      }
    }
  } finally {
    rl.close();
    stream.destroy();
  }

  return info;
}

async function exists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

/** Tamanho do .jsonl + da pasta de anexos homonima, quando existir. */
async function dirSize(target: string): Promise<number> {
  let total = 0;
  const entries = await fs.readdir(target, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      total += await dirSize(full);
    } else if (entry.isFile()) {
      total += (await fs.stat(full)).size;
    }
  }
  return total;
}

async function readSession(
  baseDir: string,
  project: string,
  fileName: string,
): Promise<Session | null> {
  const id = fileName.replace(/\.jsonl$/, "");
  if (!isSafeName(id)) return null;

  const filePath = path.join(baseDir, project, fileName);
  const attachmentsDir = path.join(baseDir, project, id);

  const [stat, head, titles, hasAttachments] = await Promise.all([
    fs.stat(filePath),
    readHead(filePath),
    readTitles(filePath),
    exists(attachmentsDir),
  ]);

  const bytes = hasAttachments
    ? stat.size + (await dirSize(attachmentsDir))
    : stat.size;

  const defaultTitle = head.title ?? "(sessao sem mensagem do usuario)";
  // Mesma precedencia do /resume: apelido, depois titulo gerado por IA.
  const customTitle = titles.customTitle ?? titles.aiTitle;

  return {
    id,
    project,
    projectLabel: decodeProjectLabel(project),
    title: customTitle ?? defaultTitle,
    defaultTitle,
    customTitle,
    cwd: head.cwd,
    gitBranch: head.gitBranch,
    version: head.version,
    startedAt: head.startedAt,
    modifiedAt: stat.mtime.toISOString(),
    bytes,
    hasAttachments,
    isRecent: Date.now() - stat.mtimeMs < RECENT_THRESHOLD_MS,
  };
}

async function listFrom(baseDir: string): Promise<Session[]> {
  if (!(await exists(baseDir))) return [];

  const projects = (await fs.readdir(baseDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && isSafeName(entry.name))
    .map((entry) => entry.name);

  const perProject = await Promise.all(
    projects.map(async (project) => {
      const files = (await fs.readdir(path.join(baseDir, project))).filter(
        (name) => name.endsWith(".jsonl"),
      );
      const sessions = await Promise.all(
        files.map((file) => readSession(baseDir, project, file)),
      );
      return sessions.filter((s): s is Session => s !== null);
    }),
  );

  return perProject
    .flat()
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
}

export function listSessions(): Promise<Session[]> {
  return listFrom(PROJECTS_DIR);
}

export function listTrash(): Promise<Session[]> {
  return listFrom(TRASH_DIR);
}

/** Caminho do .jsonl, esteja a sessao ativa ou na lixeira. */
export async function findSessionFile(
  project: string,
  id: string,
): Promise<string | null> {
  assertSafe(project, id);
  for (const base of [PROJECTS_DIR, TRASH_DIR]) {
    const candidate = path.join(base, project, `${id}.jsonl`);
    if (await exists(candidate)) return candidate;
  }
  return null;
}

async function move(
  fromBase: string,
  toBase: string,
  project: string,
  id: string,
): Promise<void> {
  assertSafe(project, id);
  await fs.mkdir(path.join(toBase, project), { recursive: true });

  const jsonlFrom = path.join(fromBase, project, `${id}.jsonl`);
  const jsonlTo = path.join(toBase, project, `${id}.jsonl`);
  if (!(await exists(jsonlFrom))) {
    throw new Error(`Sessao ${id} nao encontrada`);
  }
  await fs.rename(jsonlFrom, jsonlTo);

  const attachFrom = path.join(fromBase, project, id);
  if (await exists(attachFrom)) {
    await fs.rename(attachFrom, path.join(toBase, project, id));
  }
}

export function moveToTrash(project: string, id: string): Promise<void> {
  return move(PROJECTS_DIR, TRASH_DIR, project, id);
}

export function restoreFromTrash(project: string, id: string): Promise<void> {
  return move(TRASH_DIR, PROJECTS_DIR, project, id);
}

export async function purge(project: string, id: string): Promise<void> {
  assertSafe(project, id);
  await fs.rm(path.join(TRASH_DIR, project, `${id}.jsonl`), { force: true });
  await fs.rm(path.join(TRASH_DIR, project, id), {
    recursive: true,
    force: true,
  });
}

export async function purgeAll(): Promise<number> {
  const items = await listTrash();
  for (const item of items) {
    await purge(item.project, item.id);
  }
  return items.length;
}
