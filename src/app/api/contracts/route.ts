import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { contracts, companies } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId");
    const baseQuery = {
      id: contracts.id,
      companyId: contracts.companyId,
      companyName: companies.name,
      contractNumber: contracts.contractNumber,
      title: contracts.title,
      startDate: contracts.startDate,
      endDate: contracts.endDate,
      description: contracts.description,
      filePath: contracts.filePath,
      fileName: contracts.fileName,
      isActive: contracts.isActive,
      createdAt: contracts.createdAt,
    };

    const rows = companyId
      ? await db.select(baseQuery).from(contracts).leftJoin(companies, eq(contracts.companyId, companies.id)).where(eq(contracts.companyId, parseInt(companyId))).orderBy(desc(contracts.id))
      : await db.select(baseQuery).from(contracts).leftJoin(companies, eq(contracts.companyId, companies.id)).orderBy(desc(contracts.id));

    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await db.insert(contracts).values({
      companyId: parseInt(body.companyId),
      contractNumber: body.contractNumber,
      title: body.title || null,
      startDate: body.startDate,
      endDate: body.endDate,
      description: body.description || null,
      filePath: body.filePath || null,
      fileName: body.fileName || null,
      isActive: body.isActive !== undefined ? body.isActive : true,
      createdBy: body.createdBy || null,
    }).returning();
    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
