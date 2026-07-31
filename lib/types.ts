/** Tipos compartilhados entre servidor e cliente (sem imports de node:*). */
export type Session = {
  id: string;
  project: string;
  projectLabel: string;
  /** Titulo exibido: o apelido, quando existe; senao o da conversa. */
  title: string;
  /** Primeira mensagem do usuario, sempre. */
  defaultTitle: string;
  customTitle: string | null;
  cwd: string | null;
  gitBranch: string | null;
  version: string | null;
  startedAt: string | null;
  modifiedAt: string;
  bytes: number;
  hasAttachments: boolean;
  isRecent: boolean;
};

export type SessionRef = Pick<Session, "project" | "id">;
