import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { letterAttachments } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const result = await db.insert(letterAttachments).values({
      letterId: parseInt(id),
      attachmentType: body.attachmentType || "سایر",
      fileName: body.fileName,
      filePath: body.filePath || `/letters/${id}/${body.fileName}`,
    }).returning();
    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const rows = await db.select().from(letterAttachments).where(eq(letterAttachments.letterId, parseInt(id)));
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
