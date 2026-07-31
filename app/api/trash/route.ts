import { NextResponse } from "next/server";
import { listTrash, purgeAll } from "@/lib/sessions";

export async function GET() {
  try {
    const sessions = await listTrash();
    return NextResponse.json({ sessions });
  } catch (error) {
    console.error("[trash] falha ao listar", error);
    return NextResponse.json(
      { error: "Nao foi possivel ler a lixeira" },
      { status: 500 },
    );
  }
}

/** Esvazia a lixeira inteira. Irreversivel. */
export async function DELETE() {
  try {
    const purged = await purgeAll();
    return NextResponse.json({ purged });
  } catch (error) {
    console.error("[trash] falha ao esvaziar", error);
    return NextResponse.json(
      { error: "Nao foi possivel esvaziar a lixeira" },
      { status: 500 },
    );
  }
}
