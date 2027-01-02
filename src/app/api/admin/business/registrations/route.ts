import { NextRequest, NextResponse } from "next/server";
import { requireAdminResponse } from "@/lib/require-admin";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { ilike, or, eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "all";
    const search = searchParams.get("search") || "";

    if (!["all", "pending", "verified", "rejected", "draft", "published"].includes(filter)) {
      return NextResponse.json({ success: false, error: "Invalid filter" }, { status: 400 });
    }

    const rows = await db.select({
      id: businesses.id,
      name: businesses.name,
      email: businesses.email,
      phone: businesses.phone,
      category: businesses.category,
      description: businesses.description,
      website: businesses.website,
      whatsapp: businesses.whatsapp,
      address: businesses.address,
      emirate: businesses.emirate,
      verificationStatus: businesses.verificationStatus,
      status: businesses.status,
      createdAt: businesses.createdAt,
    }).from(businesses);

    // Filter in-memory
    let filtered = rows;
    
    if (filter === "pending") {
      // awaiting review = self-registered ("pending") or never-reviewed ("unverified")
      filtered = filtered.filter((r) => r.verificationStatus === "pending" || r.verificationStatus === "unverified");
    } else if (filter === "draft" || filter === "published") {
      filtered = filtered.filter((r) => r.status === filter);
    } else if (filter !== "all") {
      filtered = filtered.filter((r) => r.verificationStatus === filter);
    }

    if (search.trim()) {
      const term = search.toLowerCase();
      filtered = filtered.filter((r) =>
        (r.name?.toLowerCase().includes(term) || false) ||
        (r.email?.toLowerCase().includes(term) || false)
      );
    }

    filtered.sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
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
