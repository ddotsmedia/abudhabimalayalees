import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { eq, ilike, or } from "drizzle-orm";

interface RegistrationRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  businessName: string | null;
  businessCategory: string | null;
  abuDhabiLocation: string | null;
  description: string | null;
  website: string | null;
  whatsappNumber: string | null;
  address: string | null;
  verificationStatus: string;
  createdAt: Date | null;
}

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
      firstName: businesses.firstName,
      lastName: businesses.lastName,
      email: businesses.email,
      phone: businesses.phone,
      businessName: businesses.name,
      businessCategory: businesses.category,
      abuDhabiLocation: businesses.emirate,
      description: businesses.description,
      website: businesses.website,
      whatsappNumber: businesses.whatsappNumber,
      address: businesses.address,
      verificationStatus: businesses.verificationStatus,
      createdAt: businesses.createdAt,
    }).from(businesses);

    // Apply filter
    if (filter !== "all") {
      query = query.where(eq(businesses.verificationStatus, filter as any));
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

    // Order by createdAt DESC
    const rows = await query.orderBy((t) => ({ createdAt: t.createdAt ? "desc" : "asc" }));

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
