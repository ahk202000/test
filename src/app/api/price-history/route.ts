import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { priceHistory, equipment, companies, proformaInvoices } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const equipmentId = req.nextUrl.searchParams.get("equipmentId");
    const companyId = req.nextUrl.searchParams.get("companyId");

    if (!equipmentId || !companyId) {
      return NextResponse.json([]);
    }

    const rows = await db
      .select({
        id: priceHistory.id,
        equipmentId: priceHistory.equipmentId,
        equipmentName: equipment.name,
        companyId: priceHistory.companyId,
        companyName: companies.name,
        proformaId: priceHistory.proformaId,
        proformaNumber: proformaInvoices.proformaNumber,
        unitPrice: priceHistory.unitPrice,
        pointCount: priceHistory.pointCount,
        quantity: priceHistory.quantity,
        priceDate: priceHistory.priceDate,
        createdAt: priceHistory.createdAt,
      })
      .from(priceHistory)
      .leftJoin(equipment, eq(priceHistory.equipmentId, equipment.id))
      .leftJoin(companies, eq(priceHistory.companyId, companies.id))
      .leftJoin(proformaInvoices, eq(priceHistory.proformaId, proformaInvoices.id))
      .where(
        and(
          eq(priceHistory.equipmentId, parseInt(equipmentId)),
          eq(priceHistory.companyId, parseInt(companyId))
        )
      )
      .orderBy(desc(priceHistory.createdAt));

    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
