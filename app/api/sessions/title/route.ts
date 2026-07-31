import { NextResponse } from "next/server";
import { findSessionFile, isSafeName } from "@/lib/sessions";
import { writeTitle } from "@/lib/titles";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
  }

  const { project, id, title } = (body ?? {}) as {
    project?: unknown;
    id?: unknown;
    title?: unknown;
  };

  if (typeof project !== "string" || typeof id !== "string") {
    return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
  }
  if (!isSafeName(project) || !isSafeName(id)) {
    return NextResponse.json(
      { error: "Identificador invalido" },
      { status: 400 },
    );
  }
  if (title !== null && typeof title !== "string") {
    return NextResponse.json({ error: "Titulo invalido" }, { status: 400 });
  }

  try {
    const filePath = await findSessionFile(project, id);
    if (!filePath) {
      return NextResponse.json(
        { error: "Sessao nao encontrada" },
        { status: 404 },
      );
    }

    await writeTitle(filePath, id, title);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[sessions] falha ao renomear", id, error);
    return NextResponse.json(
      { error: "Nao foi possivel salvar o titulo" },
      { status: 500 },
    );
  }
}
