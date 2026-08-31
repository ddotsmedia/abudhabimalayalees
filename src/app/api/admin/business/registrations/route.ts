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

    const statusMap: Record<string, string> = { 
      pending: "unverified", 
      verified: "verified", 
      rejected: "rejected" 
    };

    let baseQuery = db
      .select({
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
      })
      .from(businesses);

    // Build query with conditions
    if (filter !== "all" && search.trim()) {
      const statusValue = statusMap[filter];
      const searchTerm = `%${search.trim()}%`;
      baseQuery = baseQuery.where(
        and(
          eq(businesses.verificationStatus, statusValue as any),
          or(
            ilike(businesses.name, searchTerm),
            ilike(businesses.email, searchTerm)
          )
        )
      );
    } else if (filter !== "all") {
      const statusValue = statusMap[filter];
      baseQuery = baseQuery.where(eq(businesses.verificationStatus, statusValue as any));
    } else if (search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      baseQuery = baseQuery.where(
        or(
          ilike(businesses.name, searchTerm),
          ilike(businesses.email, searchTerm)
        )
      );
    }

    const rows = await baseQuery;

    // Sort by createdAt DESC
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
