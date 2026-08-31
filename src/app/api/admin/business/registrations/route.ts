import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { ilike, or, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "all";
    const search = searchParams.get("search") || "";

    if (!["all", "pending", "verified", "rejected"].includes(filter)) {
      return NextResponse.json(
        { success: false, error: "Invalid filter value" },
        { status: 400 }
      );
    }

    let rows: any[] = [];

    if (filter === "all") {
      rows = await db.select({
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
        createdAt: businesses.createdAt,
      }).from(businesses);
    } else {
      const statusMap = { pending: "unverified", verified: "verified", rejected: "rejected" };
      rows = await db.select({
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
        createdAt: businesses.createdAt,
      }).from(businesses).where((t) => (t.verificationStatus as any) === statusMap[filter as keyof typeof statusMap]);
    }

    if (search.trim()) {
      const searchTerm = search.trim().toLowerCase();
      rows = rows.filter((r) =>
        (r.name?.toLowerCase().includes(searchTerm) || false) ||
        (r.email?.toLowerCase().includes(searchTerm) || false)
      );
    }

    rows.sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    return NextResponse.json(
      {
        success: true,
        registrations: rows,
        total: rows.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching business registrations:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
