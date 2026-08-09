import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workflowItems, users, letters, proformaInvoices, companies } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const dept = req.nextUrl.searchParams.get("department");
    const userId = req.nextUrl.searchParams.get("userId");
    const filterDept = dept || undefined;
    const filterUserId = userId ? parseInt(userId) : undefined;

    // Build query with joins to get details
    let query = db
      .select({
        id: workflowItems.id,
        letterId: workflowItems.letterId,
        proformaId: workflowItems.proformaId,
        fromUserId: workflowItems.fromUserId,
        fromUserName: users.fullName,
        toUserId: workflowItems.toUserId,
        toDepartment: workflowItems.toDepartment,
        action: workflowItems.action,
        comment: workflowItems.comment,
        isRead: workflowItems.isRead,
        createdAt: workflowItems.createdAt,
        letterNumber: letters.letterNumber,
        proformaNumber: proformaInvoices.proformaNumber,
      })
      .from(workflowItems)
      .leftJoin(users, eq(workflowItems.fromUserId, users.id))
      .leftJoin(letters, eq(workflowItems.letterId, letters.id))
      .leftJoin(proformaInvoices, eq(workflowItems.proformaId, proformaInvoices.id))
      .orderBy(desc(workflowItems.createdAt));

    const rows = await query;

    // Filter in JS for simplicity (Drizzle where with OR is trickier without proper builder)
    let filtered = rows;
    if (filterDept || filterUserId) {
      filtered = rows.filter((r) => {
        if (filterUserId && r.toUserId === filterUserId) return true;
        if (filterDept && r.toDepartment === filterDept) return true;
        return false;
      });
    }

    // If no filter, return all
    if (!filterDept && !filterUserId) {
      return NextResponse.json(rows);
    }

    // Also include items with no toDepartment/toUserId? For kartabl we show only assigned to dept/user
    // Additionally, fetch letters directly referred to department (without workflow) for completeness
    if (filterDept) {
      try {
        const deptLetters = await db
          .select({
            id: letters.id,
            letterNumber: letters.letterNumber,
            companyName: companies.name,
            letterDate: letters.letterDate,
            requestType: letters.requestType,
            referralDepartment: letters.referralDepartment,
            status: letters.status,
            createdAt: letters.createdAt,
          })
          .from(letters)
          .leftJoin(companies, eq(letters.companyId, companies.id))
          .where(eq(letters.referralDepartment, filterDept))
          .orderBy(desc(letters.id));

        // Merge: if workflow empty but letters exist, we still show letters via workflow-like entries
        // For API, we return both workflow and direct letters if workflow filtered is empty?
        // We'll return workflow filtered plus a flag for direct letters
        // Instead, return workflow plus direct letters as separate field if needed
        // For simplicity, if workflow filtered is empty, we can fetch direct letters as workflow
        if (filtered.length === 0 && deptLetters.length > 0) {
          // Create synthetic workflow entries for direct referrals
          const synthetic = deptLetters.slice(0, 10).map((l) => ({
            id: 100000 + l.id,
            letterId: l.id,
            proformaId: null,
            fromUserId: null,
            fromUserName: null,
            toUserId: null,
            toDepartment: filterDept,
            action: "refer",
            comment: `ارجاع مستقیم - ${l.requestType}`,
            isRead: false,
            createdAt: l.createdAt,
            letterNumber: l.letterNumber,
            proformaNumber: null,
          }));
          filtered = synthetic as typeof filtered;
        }
      } catch {}
    }

    return NextResponse.json(filtered);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await db
      .insert(workflowItems)
      .values({
        letterId: body.letterId || null,
        proformaId: body.proformaId || null,
        fromUserId: body.fromUserId || null,
        toUserId: body.toUserId || null,
        toDepartment: body.toDepartment || null,
        action: body.action,
        comment: body.comment || null,
      })
      .returning();
    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
