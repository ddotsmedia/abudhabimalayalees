import { NextRequest, NextResponse } from "next/server";
import { requireAdminResponse } from "@/lib/require-admin";
import { db } from "@/server/db";
import { llhRegistrations } from "@/server/db/schema/llh-registrations";

export async function GET(request: NextRequest) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "all";
    const search = searchParams.get("search") || "";

    if (!["all", "pending", "approved", "rejected"].includes(filter)) {
      return NextResponse.json({ success: false, error: "Invalid filter" }, { status: 400 });
    }

    const rows = await db.select({
      id: llhRegistrations.id,
      name: llhRegistrations.fullName,
      email: llhRegistrations.whatsappNumber,
      phone: llhRegistrations.whatsappNumber,
      abuDhabiLocation: llhRegistrations.uaeLocation,
      keralaLocation: llhRegistrations.keralaLocation,
      profession: llhRegistrations.emiratesIdNumber,
      company: llhRegistrations.emiratesIdNumber,
      status: llhRegistrations.status,
      registeredAt: llhRegistrations.createdAt,
    }).from(llhRegistrations);

    // Filter in-memory
    let filtered = rows;
    
    if (filter !== "all") {
      filtered = filtered.filter((r) => r.status === filter);
    }

    if (search.trim()) {
      const term = search.toLowerCase();
      filtered = filtered.filter((r) =>
        (r.name?.toLowerCase().includes(term) || false) ||
        (r.email?.toLowerCase().includes(term) || false)
      );
    }

    filtered.sort((a, b) => {
      const aTime = a.registeredAt ? new Date(a.registeredAt).getTime() : 0;
      const bTime = b.registeredAt ? new Date(b.registeredAt).getTime() : 0;
      return bTime - aTime;
    });

    return NextResponse.json({
      success: true,
      registrations: filtered,
      total: filtered.length,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
