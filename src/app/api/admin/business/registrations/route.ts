import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { ilike, or } from "drizzle-orm";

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

    // Apply filter
    if (filter !== "all") {
      query = query.where((t) => {
        const col = t.verificationStatus;
        return filter === "pending"
          ? (col as any) === "unverified"
          : filter === "verified"
            ? (col as any) === "verified"
            : (col as any) === "rejected";
      });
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

    // Order by createdAt DESC, then by id
    const rows = await query.orderBy(
      (t) => [t.createdAt ? "desc" : "asc", t.id]
    );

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
