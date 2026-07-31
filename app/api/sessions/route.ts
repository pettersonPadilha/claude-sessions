import { NextResponse } from "next/server";
import { listSessions } from "@/lib/sessions";

export async function GET() {
  try {
    const sessions = await listSessions();
    return NextResponse.json({ sessions });
  } catch (error) {
    console.error("[sessions] falha ao listar", error);
    return NextResponse.json(
      { error: "Nao foi possivel ler ~/.claude/projects" },
      { status: 500 },
    );
  }
}
