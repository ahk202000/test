import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { equipmentParams, equipmentCategories } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const categoryId = req.nextUrl.searchParams.get("categoryId");
    if (categoryId) {
      const rows = await db
        .select({
          id: equipmentParams.id,
          categoryId: equipmentParams.categoryId,
          paramName: equipmentParams.paramName,
          paramUnit: equipmentParams.paramUnit,
          categoryName: equipmentCategories.name,
        })
        .from(equipmentParams)
        .leftJoin(equipmentCategories, eq(equipmentParams.categoryId, equipmentCategories.id))
        .where(eq(equipmentParams.categoryId, parseInt(categoryId)))
        .orderBy(desc(equipmentParams.id));
      return NextResponse.json(rows);
    }
    const rows = await db
      .select({
        id: equipmentParams.id,
        categoryId: equipmentParams.categoryId,
        paramName: equipmentParams.paramName,
        paramUnit: equipmentParams.paramUnit,
        categoryName: equipmentCategories.name,
      })
      .from(equipmentParams)
      .leftJoin(equipmentCategories, eq(equipmentParams.categoryId, equipmentCategories.id))
      .orderBy(desc(equipmentParams.id));
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await db
      .insert(equipmentParams)
      .values({
        categoryId: body.categoryId ? parseInt(body.categoryId) : null,
        paramName: body.paramName,
        paramUnit: body.paramUnit || null,
      })
      .returning();
    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
