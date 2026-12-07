import { NextRequest, NextResponse } from "next/server";
import { requireAdminForMutation } from "@/lib/require-admin";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { sendApprovalNotification, sendRejectionNotification } from "@/services/email-service";
import { eq } from "drizzle-orm";

interface ApprovalInput {
  businessId: string;
  action: "approve" | "reject";
  reason?: string;
}

type VerificationStatus = "verified" | "rejected";

export async function POST(request: NextRequest) {
  const { denied, audit } = await requireAdminForMutation();
  if (denied) return denied;
  try {
    const body = await request.json() as ApprovalInput;

    if (!body.businessId || !body.action) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: businessId, action" },
        { status: 400 }
      );
    }

    if (!["approve", "reject"].includes(body.action)) {
      return NextResponse.json(
        { success: false, error: "Action must be approve or reject" },
        { status: 400 }
      );
    }

    if (body.action === "reject" && !body.reason?.trim()) {
      return NextResponse.json(
        { success: false, error: "Rejection reason is required" },
        { status: 400 }
      );
    }

    const business = await db.query.businesses.findFirst({
      where: (fields) => eq(fields.id, body.businessId),
    });

    if (!business) {
      return NextResponse.json(
        { success: false, error: "Business not found" },
        { status: 404 }
      );
    }

    const newVerificationStatus: VerificationStatus = body.action === "approve" ? "verified" : "rejected";

    await db.update(businesses)
      .set({
        verificationStatus: newVerificationStatus,
        status: body.action === "approve" ? "published" : "draft",
        updatedAt: new Date(),
      })
      .where(eq(businesses.id, body.businessId));

    if (body.action === "approve" && business.email) {
      await sendApprovalNotification(business.email, {
        businessName: business.name || undefined,
      });
    } else if (body.action === "reject" && business.email) {
      await sendRejectionNotification(business.email, body.reason!);
    }

    await audit("businesses.restApprove", { businessId: body.businessId, action: body.action, reason: body.reason, verificationStatus: newVerificationStatus });
    console.log(`Business ${body.action}ed: ${body.businessId}`);

    return NextResponse.json(
      {
        success: true,
        message: `Business ${body.action === "approve" ? "verified" : "rejected"} successfully`,
        businessId: body.businessId,
        verificationStatus: newVerificationStatus,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in business approval:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
