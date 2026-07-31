import { NextResponse } from "next/server";
import { moveToTrash } from "@/lib/sessions";
import { parseItems } from "@/lib/request";

export async function POST(request: Request) {
  const items = await parseItems(request);
  if (!items) {
    return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
  }

  const failed: string[] = [];
  for (const item of items) {
    try {
      await moveToTrash(item.project, item.id);
    } catch (error) {
      console.error("[sessions] falha ao mover para lixeira", item.id, error);
      failed.push(item.id);
    }
  }

  return NextResponse.json({ moved: items.length - failed.length, failed });
}
