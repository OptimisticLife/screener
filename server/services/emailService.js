import nodemailer from 'nodemailer';

let cachedTransporter = null;

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  return cachedTransporter;
}

export async function sendVerificationEmail({ to, displayName, code, purpose = 'register' }) {
  const isPasswordChange = purpose === 'password_change';
  const subject = isPasswordChange
    ? 'BreezyTrade — Verify your password change'
    : 'BreezyTrade — Verify your email address';

  const heading = isPasswordChange ? 'Confirm password change' : 'Welcome to BreezyTrade';
  const intro = isPasswordChange
    ? `Hi ${displayName}, enter the verification code below to confirm your password update.`
    : `Hi ${displayName}, use the 6-digit code below to verify your email and activate your BreezyTrade account.`;

  const html = `
    <div style="background:#f6f3ee;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#181110;">
      <div style="max-width:460px;margin:0 auto;background:#ffffff;border:1px solid rgba(24,17,16,0.08);border-radius:20px;padding:32px;">
        <div style="font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#8f4a32;margin-bottom:12px;">BreezyTrade</div>
        <h1 style="margin:0 0 12px;font-size:22px;font-weight:400;color:#181110;">${heading}</h1>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.55;color:#5a4d47;">${intro}</p>
        <div style="background:#f6f3ee;border:1px solid rgba(24,17,16,0.08);border-radius:14px;padding:18px;text-align:center;margin-bottom:24px;">
          <div style="font-size:28px;letter-spacing:0.28em;font-variant-numeric:tabular-nums;color:#181110;">${code}</div>
        </div>
        <p style="margin:0;font-size:12px;color:#8c7d75;line-height:1.5;">
          This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`📧 [EMAIL PREVIEW - SMTP not configured] To: ${to} | Purpose: ${purpose} | Code: ${code}`);
    return { sent: false, configured: false };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"BreezyTrade" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text: `${intro}\n\nVerification code: ${code}\n\nExpires in 10 minutes.`,
    html
  });

  return { sent: true, configured: true };
}
