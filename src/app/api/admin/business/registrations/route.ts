import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { ilike, or, eq } from "drizzle-orm";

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

    const statusMap = { pending: "unverified", verified: "verified", rejected: "rejected" };
    
    let query = db.select({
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

    // Apply filter using where
    if (filter !== "all") {
      const statusValue = statusMap[filter as keyof typeof statusMap];
      query = query.where(eq(businesses.verificationStatus, statusValue as any));
    }

    // Apply search
    if (search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      query = query.where(
        or(
          ilike(businesses.name, searchTerm),
          ilike(businesses.email, searchTerm)
        )
      );
    }

    const rows = await query;

    // Sort in-memory by createdAt DESC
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
