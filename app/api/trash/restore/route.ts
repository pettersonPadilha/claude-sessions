import { NextResponse } from "next/server";
import { restoreFromTrash } from "@/lib/sessions";
import { parseItems } from "@/lib/request";

export async function POST(request: Request) {
  const items = await parseItems(request);
  if (!items) {
    return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
  }

  const failed: string[] = [];
  for (const item of items) {
    try {
      await restoreFromTrash(item.project, item.id);
    } catch (error) {
      console.error("[trash] falha ao restaurar", item.id, error);
      failed.push(item.id);
    }
  }

  return NextResponse.json({ restored: items.length - failed.length, failed });
}
