import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASSWORD || "",
  },
});

export async function sendApprovalNotification(
  email: string,
  memberData: {
    businessName?: string;
    ownerName?: string;
  }
) {
  try {
    const businessName = memberData.businessName || "Your Business";
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Business Verified - Abu Dhabi Malayalees</h2>
        <p>Your business ${businessName} has been verified and is now live in our directory.</p>
        <p>Thank you for registering with Abu Dhabi Malayalees!</p>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: email,
      subject: "Business Verified - Abu Dhabi Malayalees",
      html,
    });
  } catch (error) {
    console.error("Error sending approval notification:", error);
  }
}

export async function sendRejectionNotification(
  email: string,
  reason: string
) {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Business Registration - Further Review Needed</h2>
        <p>Thank you for registering. Reason: ${reason}</p>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: email,
      subject: "Business Registration - Further Review Needed",
      html,
    });
  } catch (error) {
    console.error("Error sending rejection notification:", error);
  }
}

export async function sendCommunityRegistrationConfirmation(
  email: string,
  memberData: {
    name: string;
    abuDhabiLocation: string;
    keralaLocation: string;
    profession: string;
  }
) {
  try {
    const html = `
      <div style="font-family: Arial; max-width: 600px;">
        <h2>Abu Dhabi Malayalees - Registration Received</h2>
        <p>Hi ${memberData.name},</p>
        <p>Thank you for registering with Abu Dhabi Malayalees Community.</p>
        <p>Your details:<br>
        Abu Dhabi Location: ${memberData.abuDhabiLocation}<br>
        Kerala Location: ${memberData.keralaLocation}<br>
        Profession: ${memberData.profession}</p>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: email,
      subject: "Abu Dhabi Malayalees - Registration Received",
      html,
    });
  } catch (error) {
    console.error("Error sending registration confirmation:", error);
  }
}

export async function notifyAdminNewRegistration(
  adminEmail: string,
  memberData: {
    name: string;
    email: string;
    phone: string;
    abuDhabiLocation: string;
    keralaLocation: string;
    profession: string;
  }
) {
  try {
    const html = `
      <div style="font-family: Arial; max-width: 600px;">
        <h2>New Community Registration</h2>
        <p>Name: ${memberData.name}</p>
        <p>Email: ${memberData.email}</p>
        <p>Phone: ${memberData.phone}</p>
        <p>Abu Dhabi Location: ${memberData.abuDhabiLocation}</p>
        <p>Kerala Location: ${memberData.keralaLocation}</p>
        <p>Profession: ${memberData.profession}</p>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: adminEmail,
      subject: "New Community Member Registration",
      html,
    });
  } catch (error) {
    console.error("Error sending admin notification:", error);
  }
}
