import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { proformaInvoices, proformaItems, companies, proformaTypes, equipment } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId");
    if (!companyId) {
      return NextResponse.json({ error: "companyId required" }, { status: 400 });
    }

    const proformas = await db
      .select({
        id: proformaInvoices.id,
        proformaNumber: proformaInvoices.proformaNumber,
        typeName: proformaTypes.name,
        issueDate: proformaInvoices.issueDate,
        status: proformaInvoices.status,
        totalAmount: proformaInvoices.totalAmount,
        proformaDescription: proformaInvoices.proformaDescription,
      })
      .from(proformaInvoices)
      .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
      .where(eq(proformaInvoices.companyId, parseInt(companyId)))
      .orderBy(desc(proformaInvoices.id));

    // For each proforma, get items
    const result = await Promise.all(
      proformas.map(async (p) => {
        const items = await db
          .select({
            id: proformaItems.id,
            equipmentId: proformaItems.equipmentId,
            equipmentName: equipment.name,
            description: proformaItems.description,
            quantity: proformaItems.quantity,
            unitPrice: proformaItems.unitPrice,
            pointCount: proformaItems.pointCount,
            totalPrice: proformaItems.totalPrice,
            paramValues: proformaItems.paramValues,
          })
          .from(proformaItems)
          .leftJoin(equipment, eq(proformaItems.equipmentId, equipment.id))
          .where(eq(proformaItems.proformaId, p.id));

        return { ...p, items };
      })
    );

    return NextResponse.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
