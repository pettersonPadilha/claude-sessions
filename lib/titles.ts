import fs from "node:fs/promises";

/**
 * Titulo personalizado da sessao.
 *
 * O Claude Code (2.1.x) guarda isso no proprio .jsonl, como uma linha
 *   {"type":"custom-title","customTitle":"...","sessionId":"..."}
 * e o /resume usa a ULTIMA linha desse tipo. Gravar aqui do mesmo jeito faz o
 * nome aparecer nos dois lados; um arquivo de apelidos so nosso ficaria
 * invisivel para o Claude Code.
 *
 * Escrevemos por append de uma linha bem formada — nunca reescrevendo o
 * arquivo — que e exatamente o que o proprio CLI faz.
 */
const TAIL_BYTES = 128 * 1024;
const MAX_LENGTH = 200;

export type SessionTitles = {
  customTitle: string | null;
  aiTitle: string | null;
};

/**
 * Tira o que quebraria o formato: quebra de linha (o arquivo e JSONL) e aspas
 * ou barras invertidas, porque o CLI extrai o titulo com a regex frágil
 * /"customTitle":"([^"]+)"/ ao montar a lista do /resume.
 */
export function sanitizeTitle(title: string): string {
  return title
    .replace(/[\r\n\t]+/g, " ")
    .replace(/["\\]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LENGTH);
}

function lastValue(lines: string[], type: string, field: string): string | null {
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (!line.includes(`"type":"${type}"`)) continue;
    try {
      const entry = JSON.parse(line) as Record<string, unknown>;
      if (entry.type !== type) continue;
      const value = entry[field];
      if (typeof value !== "string") continue;
      return value.trim() ? value : null;
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Le so o fim do arquivo: as entradas de metadata ficam no final e a sessao
 * pode ter dezenas de MB.
 */
export async function readTitles(filePath: string): Promise<SessionTitles> {
  let handle;
  try {
    handle = await fs.open(filePath, "r");
    const { size } = await handle.stat();
    const start = Math.max(0, size - TAIL_BYTES);
    const length = size - start;
    if (length === 0) return { customTitle: null, aiTitle: null };

    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, start);
    const lines = buffer.toString("utf8").split("\n");

    return {
      customTitle: lastValue(lines, "custom-title", "customTitle"),
      aiTitle: lastValue(lines, "ai-title", "aiTitle"),
    };
  } catch {
    return { customTitle: null, aiTitle: null };
  } finally {
    await handle?.close();
  }
}

/** `title` nulo/vazio grava titulo vazio, que o CLI trata como "sem apelido". */
export async function writeTitle(
  filePath: string,
  sessionId: string,
  title: string | null,
): Promise<void> {
  const entry = {
    type: "custom-title",
    customTitle: title ? sanitizeTitle(title) : "",
    sessionId,
  };
  await fs.appendFile(filePath, `${JSON.stringify(entry)}\n`, "utf8");
}
