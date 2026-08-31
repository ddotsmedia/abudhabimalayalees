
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
          <p>Your registration has been received. Admin will review and add you to the WhatsApp group shortly.</p>

          <div style="background: white; padding: 15px; border-left: 4px solid #4cc9f0; margin: 20px 0;">
            <h3 style="margin-top: 0;">Your Details</h3>
            <p><strong>Location (Abu Dhabi):</strong> ${memberData.abuDhabiLocation}</p>
            <p><strong>Location (Kerala):</strong> ${memberData.keralaLocation}</p>
            <p><strong>Profession:</strong> ${memberData.profession}</p>
          </div>

          <p style="color: #666; font-size: 14px;">If you have any questions, contact us at support@abudhabimalayalees.com</p>
        </div>
        <div style="text-align: center; padding: 20px; color: #999; font-size: 12px; border-top: 1px solid #ddd;">
          <p>&copy; 2026 Abu Dhabi Malayalees. All rights reserved.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: process.env.SMTP_USER || 'noreply@abudhabimalayalees.com',
      to: email,
      subject: 'Welcome to Abu Dhabi Malayalees Community!',
      html,
    });

    console.log(`✓ Community registration confirmation sent to ${email}`);
  } catch (error) {
    console.error('Failed to send community registration confirmation:', error);
  }
}

export async function notifyAdminNewRegistration(
  adminEmail: string,
  memberData: {
    id: string;
    name: string;
    email: string;
    phone: string;
    abuDhabiLocation: string;
    keralaLocation: string;
    profession: string;
    company?: string;
  }
) {
  try {
    const adminUrl = 'https://abudhabimalayalees.com/admin/community-registrations';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #333; padding: 20px; text-align: center; color: white;">
          <h1>New Community Registration</h1>
          <p>Action Required: Review and Approve</p>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>New registration received!</h2>

          <div style="background: white; padding: 15px; border-left: 4px solid #f72585; margin: 20px 0;">
            <h3 style="margin-top: 0;">Member Details</h3>
            <p><strong>Name:</strong> ${memberData.name}</p>
            <p><strong>Email:</strong> ${memberData.email}</p>
            <p><strong>Phone:</strong> ${memberData.phone}</p>
            <p><strong>Abu Dhabi Location:</strong> ${memberData.abuDhabiLocation}</p>
            <p><strong>Kerala Location:</strong> ${memberData.keralaLocation}</p>
            <p><strong>Profession:</strong> ${memberData.profession}</p>
            ${memberData.company ? `<p><strong>Company:</strong> ${memberData.company}</p>` : ''}
          </div>

          <h3>Action Required:</h3>
          <div style="text-align: center; margin: 20px 0;">
            <a href="${adminUrl}" style="background: #4cc9f0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Visit admin panel</a>
          </div>
          <p style="color: #666; font-size: 14px;">Click Approve or Reject to proceed.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: process.env.SMTP_USER || 'noreply@abudhabimalayalees.com',
      to: adminEmail,
      subject: `New Community Registration - ${memberData.name}`,
      html,
    });

    console.log(`✓ Admin registration notification sent to ${adminEmail}`);
  } catch (error) {
    console.error('Failed to send admin registration notification:', error);
  }
}

export async function sendApprovalNotification(
  email: string,
  memberData: {
    name: string;
    abuDhabiLocation: string;
  }
) {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #4cc9f0 0%, #4361ee 100%); padding: 20px; text-align: center; color: white;">
          <h1>Abu Dhabi Malayalees</h1>
          <p>Welcome to Our Community!</p>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>Hi ${memberData.name},</h2>

          <p>Congratulations! You've been approved to join Abu Dhabi Malayalees WhatsApp community.</p>
          <p>Admin will send you a WhatsApp invitation shortly.</p>

          <div style="background: #e8f5e9; padding: 15px; border-left: 4px solid #4cc9f0; margin: 20px 0;">
            <p style="margin: 0; color: #2e7d32;"><strong>✓ Your registration has been approved!</strong></p>
          </div>

          <p style="color: #666; font-size: 14px;">If you have any questions, contact us at support@abudhabimalayalees.com</p>
        </div>
        <div style="text-align: center; padding: 20px; color: #999; font-size: 12px; border-top: 1px solid #ddd;">
          <p>&copy; 2026 Abu Dhabi Malayalees. All rights reserved.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: process.env.SMTP_USER || 'noreply@abudhabimalayalees.com',
      to: email,
      subject: 'Welcome to Abu Dhabi Malayalees WhatsApp Group!',
      html,
    });

    console.log(`✓ Approval notification sent to ${email}`);
  } catch (error) {
    console.error('Failed to send approval notification:', error);
  }
}

export async function sendRejectionNotification(
  email: string,
  reason: string
) {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #f5f5f5; padding: 20px; text-align: center;">
          <h1>Abu Dhabi Malayalees</h1>
          <p>Registration Status Update</p>
        </div>
        <div style="padding: 20px; background: #f9f9f9;">
          <h2>Hi,</h2>

          <p>Thank you for your interest in joining Abu Dhabi Malayalees community.</p>

          <div style="background: #ffebee; padding: 15px; border-left: 4px solid #f72585; margin: 20px 0;">
            <p style="margin: 0; color: #c62828;"><strong>Registration Status: Not Approved</strong></p>
            <p style="margin: 10px 0 0 0; color: #666;"><strong>Reason:</strong> ${reason}</p>
          </div>

          <p>Feel free to reach out to us on WhatsApp for more information.</p>

          <p style="color: #666; font-size: 14px;">If you have any questions, contact us at support@abudhabimalayalees.com</p>
        </div>
        <div style="text-align: center; padding: 20px; color: #999; font-size: 12px; border-top: 1px solid #ddd;">
          <p>&copy; 2026 Abu Dhabi Malayalees. All rights reserved.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: process.env.SMTP_USER || 'noreply@abudhabimalayalees.com',
      to: email,
      subject: 'Registration Status - Abu Dhabi Malayalees',
      html,
    });

    console.log(`✓ Rejection notification sent to ${email}`);
  } catch (error) {
    console.error('Failed to send rejection notification:', error);
  }
}
