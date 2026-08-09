import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workflowItems, letters, proformaInvoices, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const department = req.nextUrl.searchParams.get("department");
    const userId = req.nextUrl.searchParams.get("userId");

    let rows = await db
      .select({
        id: workflowItems.id,
        letterId: workflowItems.letterId,
        proformaId: workflowItems.proformaId,
        fromUserId: workflowItems.fromUserId,
        toDepartment: workflowItems.toDepartment,
        action: workflowItems.action,
        comment: workflowItems.comment,
        isRead: workflowItems.isRead,
        createdAt: workflowItems.createdAt,
        letterNumber: letters.letterNumber,
        proformaNumber: proformaInvoices.proformaNumber,
      })
      .from(workflowItems)
      .leftJoin(letters, eq(workflowItems.letterId, letters.id))
      .leftJoin(proformaInvoices, eq(workflowItems.proformaId, proformaInvoices.id))
      .orderBy(desc(workflowItems.createdAt));

    // Filter for department/user
    if (department || userId) {
      rows = rows.filter((r) => {
        if (userId && r.toDepartment) {
          // If workflow targets a specific department, check
        }
        if (department && r.toDepartment === department) return true;
        return false;
      });
    }

    const unreadCount = rows.filter((r) => !r.isRead).length;

    return NextResponse.json({ items: rows.slice(0, 20), unreadCount, total: rows.length });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, markAll, department } = body;

    if (markAll && department) {
      await db
        .update(workflowItems)
        .set({ isRead: true })
        .where(eq(workflowItems.toDepartment, department));
      return NextResponse.json({ success: true });
    }

    if (id) {
      await db.update(workflowItems).set({ isRead: true }).where(eq(workflowItems.id, id));
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "No id or markAll" }, { status: 400 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
