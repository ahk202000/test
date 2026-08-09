import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  proformaInvoices,
  proformaItems,
  companies,
  proformaTypes,
  priceHistory,
  equipment,
} from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const rows = await db
      .select({
        id: proformaInvoices.id,
        proformaNumber: proformaInvoices.proformaNumber,
        proformaTypeId: proformaInvoices.proformaTypeId,
        typeName: proformaTypes.name,
        letterId: proformaInvoices.letterId,
        companyId: proformaInvoices.companyId,
        companyName: companies.name,
        issueDate: proformaInvoices.issueDate,
        validityDays: proformaInvoices.validityDays,
        showTotal: proformaInvoices.showTotal,
        subtotal: proformaInvoices.subtotal,
        discountPercent: proformaInvoices.discountPercent,
        discountAmount: proformaInvoices.discountAmount,
        taxPercent: proformaInvoices.taxPercent,
        taxAmount: proformaInvoices.taxAmount,
        insurancePercent: proformaInvoices.insurancePercent,
        insuranceAmount: proformaInvoices.insuranceAmount,
        travelCost: proformaInvoices.travelCost,
        transportCost: proformaInvoices.transportCost,
        totalAmount: proformaInvoices.totalAmount,
        textBefore: proformaInvoices.textBefore,
        textAfter: proformaInvoices.textAfter,
        textLastPage: proformaInvoices.textLastPage,
        signatureText: proformaInvoices.signatureText,
        status: proformaInvoices.status,
        proformaDescription: proformaInvoices.proformaDescription,
        managerComment: proformaInvoices.managerComment,
        globalMultiplierPercent: proformaInvoices.globalMultiplierPercent,
        targetAmount: proformaInvoices.targetAmount,
        createdAt: proformaInvoices.createdAt,
      })
      .from(proformaInvoices)
      .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
      .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
      .where(eq(proformaInvoices.id, parseInt(id)));

    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const items = await db
      .select({
        id: proformaItems.id,
        proformaId: proformaItems.proformaId,
        equipmentId: proformaItems.equipmentId,
        equipmentName: equipment.name,
        description: proformaItems.description,
        quantity: proformaItems.quantity,
        unitPrice: proformaItems.unitPrice,
        pointCount: proformaItems.pointCount,
        totalPrice: proformaItems.totalPrice,
        rowOrder: proformaItems.rowOrder,
        isSelected: proformaItems.isSelected,
        multiplierPercent: proformaItems.multiplierPercent,
        paramValues: proformaItems.paramValues,
      })
      .from(proformaItems)
      .leftJoin(equipment, eq(proformaItems.equipmentId, equipment.id))
      .where(eq(proformaItems.proformaId, parseInt(id)));

    return NextResponse.json({ ...rows[0], items });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    const fields = [
      "proformaTypeId", "companyId", "issueDate", "validityDays", "showTotal",
      "subtotal", "discountPercent", "discountAmount", "taxPercent", "taxAmount",
      "insurancePercent", "insuranceAmount", "travelCost", "transportCost",
      "totalAmount", "textBefore", "textAfter", "textLastPage", "signatureText",
      "status", "proformaDescription", "managerComment", "globalMultiplierPercent", "targetAmount", "approvedBy",
    ];

    for (const f of fields) {
      if (body[f] !== undefined) {
        updateData[f] = body[f];
      }
    }

    const result = await db
      .update(proformaInvoices)
      .set(updateData)
      .where(eq(proformaInvoices.id, parseInt(id)))
      .returning();

    // Update items if provided
    if (body.items && Array.isArray(body.items)) {
      // Delete old items
      await db.delete(proformaItems).where(eq(proformaItems.proformaId, parseInt(id)));

      for (const item of body.items) {
        await db.insert(proformaItems).values({
          proformaId: parseInt(id),
          equipmentId: item.equipmentId || null,
          description: item.description,
          quantity: item.quantity || "1",
          unitPrice: item.unitPrice || "0",
          pointCount: item.pointCount || null,
          totalPrice: item.totalPrice || "0",
          rowOrder: item.rowOrder || 0,
          isSelected: item.isSelected !== undefined ? item.isSelected : true,
          multiplierPercent: item.multiplierPercent || null,
          paramValues: item.paramValues || null,
        });

        // Save price history
        if (item.equipmentId && result[0].companyId) {
          await db.insert(priceHistory).values({
            equipmentId: item.equipmentId,
            companyId: result[0].companyId,
            proformaId: parseInt(id),
            unitPrice: item.unitPrice || "0",
            pointCount: item.pointCount || null,
            quantity: item.quantity || "1",
            priceDate: result[0].issueDate,
          });
        }
      }
    }

    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
