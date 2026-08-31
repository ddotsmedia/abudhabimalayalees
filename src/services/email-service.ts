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
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #f72585 0%, #4cc9f0 100%); padding: 20px; text-align: center; color: white;">
          <h1>Abu Dhabi Malayalees</h1>
          <p>Community Registration Received</p>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>Hi ${memberData.name},</h2>
          <p>Welcome to Abu Dhabi Malayalees Community!</p>
          <p>Your registration has been received. Admin will review and add you shortly.</p>
          <div style="background: white; padding: 15px; border-left: 4px solid #4cc9f0; margin: 20px 0;">
            <h3 style="margin-top: 0;">Your Details</h3>
            <p><strong>Location (Abu Dhabi):</strong> ${memberData.abuDhabiLocation}</p>
            <p><strong>Location (Kerala):</strong> ${memberData.keralaLocation}</p>
            <p><strong>Profession:</strong> ${memberData.profession}</p>
          </div>
          <p style="color: #666; font-size: 14px;">Contact: support@abudhabimalayalees.com</p>
        </div>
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
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #f72585 0%, #4cc9f0 100%); padding: 20px; text-align: center; color: white;">
          <h1>New Community Registration</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <p><strong>Name:</strong> ${memberData.name}</p>
          <p><strong>Email:</strong> ${memberData.email}</p>
          <p><strong>Phone:</strong> ${memberData.phone}</p>
          <p><strong>Abu Dhabi Location:</strong> ${memberData.abuDhabiLocation}</p>
          <p><strong>Kerala Location:</strong> ${memberData.keralaLocation}</p>
          <p><strong>Profession:</strong> ${memberData.profession}</p>
        </div>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: adminEmail,
      subject: "New Community Member Registration - Action Required",
      html,
    });
  } catch (error) {
    console.error("Error sending admin notification:", error);
  }
}

export async function sendApprovalNotification(
  email: string,
  memberData: {
    businessName?: string;
    ownerName?: string;
  }
) {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #4cc9f0 0%, #06ffa5 100%); padding: 20px; text-align: center; color: white;">
          <h1>Registration Approved!</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>Hi ${memberData.ownerName || "there"},</h2>
          <p style="font-size: 18px; color: #06ffa5;"><strong>Your registration has been approved!</strong></p>
          <p>Your business or profile is now visible on Abu Dhabi Malayalees platform.</p>
          <p style="color: #666; font-size: 14px;">Thank you for joining our community!</p>
        </div>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: email,
      subject: "Abu Dhabi Malayalees - Registration Approved",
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
        <div style="background: linear-gradient(135deg, #f72585 0%, #4cc9f0 100%); padding: 20px; text-align: center; color: white;">
          <h1>Registration Update</h1>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>Hello,</h2>
          <p>Thank you for your registration. Unfortunately, we had to reject your application for the following reason:</p>
          <div style="background: white; padding: 15px; border-left: 4px solid #f72585; margin: 20px 0;">
            <p><strong>Reason:</strong> ${reason}</p>
          </div>
          <p>Please feel free to submit a new application with the necessary corrections.</p>
          <p style="color: #666; font-size: 14px;">Contact: support@abudhabimalayalees.com</p>
        </div>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.SMTP_USER || "noreply@abudhabimalayalees.com",
      to: email,
      subject: "Abu Dhabi Malayalees - Registration Update",
      html,
    });
  } catch (error) {
    console.error("Error sending rejection notification:", error);
  }
}
