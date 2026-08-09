import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { equipment } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const result = await db
      .update(equipment)
      .set({
        name: body.name,
        categoryId: body.categoryId ? parseInt(body.categoryId) : null,
        description: body.description || null,
        unitPrice: body.unitPrice || "0",
        pricePerPoint: body.pricePerPoint || false,
      })
      .where(eq(equipment.id, parseInt(id)))
      .returning();
    if (result.length === 0) {
      return NextResponse.json({ error: "تجهیز یافت نشد" }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.delete(equipment).where(eq(equipment.id, parseInt(id)));
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
