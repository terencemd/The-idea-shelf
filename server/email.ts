/**
 * Transactional email helper via Resend REST API.
 * Gracefully no-ops and logs the payload when RESEND_API_KEY or EMAIL_FROM is unset.
 */

export interface TransactionalEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  sent: boolean;
  dryRun: boolean;
  id?: string;
  reason?: string;
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload,
): Promise<EmailSendResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.EMAIL_FROM || '').trim();

  if (!apiKey || !from) {
    console.info(
      '[email:dry-run] RESEND_API_KEY or EMAIL_FROM not configured. Would have sent:',
      JSON.stringify({
        from: from || 'noreply@theideashelfph.com (unset)',
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
      }),
    );
    return {
      sent: false,
      dryRun: true,
      reason: 'RESEND_API_KEY or EMAIL_FROM not configured',
    };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      console.warn('[email:error] Resend API returned', resp.status, errBody.slice(0, 300));
      return { sent: false, dryRun: false, reason: `HTTP ${resp.status}` };
    }

    const data = (await resp.json().catch(() => ({}))) as { id?: string };
    return { sent: true, dryRun: false, id: data.id };
  } catch (err) {
    console.warn('[email:error] Network error sending email:', err instanceof Error ? err.message : err);
    return { sent: false, dryRun: false, reason: 'network_error' };
  }
}

export function sendOrderSubmittedEmail(params: {
  to: string;
  referenceCode: string;
  itemLabel: string;
  amountPhp: number;
  statusUrl: string;
}): Promise<EmailSendResult> {
  const safeRef = params.referenceCode.trim();
  const subject = `Payment Reference Received (${safeRef}) — The Idea Shelf PH`;
  const text = [
    `Hi,`,
    ``,
    `We received your payment reference for ${params.itemLabel} (PHP ${params.amountPhp.toLocaleString()}).`,
    `Reference Number: ${safeRef}`,
    `Expected Verification Window: Usually verified within 1–4 hours (8:00 AM – 10:00 PM PHT).`,
    ``,
    `Track your live verification status anytime here:`,
    params.statusUrl,
    ``,
    `Thank you for supporting The Idea Shelf PH.`,
  ].join('\n');

  const html = `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.6">
      <h2 style="margin:0 0 12px">Payment Reference Received</h2>
      <p>We received your QR Ph / PayPal payment reference for <strong>${params.itemLabel}</strong> (PHP ${params.amountPhp.toLocaleString()}).</p>
      <p style="background:#FAF9F6;border:1px solid #E5E7EB;padding:12px 14px;border-radius:6px">
        <strong>Reference Number:</strong> <code>${safeRef}</code><br/>
        <strong>Status:</strong> Pending manual owner verification<br/>
        <strong>Expected Window:</strong> Usually verified within 1–4 hours (8:00 AM – 10:00 PM PHT)
      </p>
      <p>Check your order status anytime without emailing us:<br/>
        <a href="${params.statusUrl}" style="color:#111827;font-weight:600">${params.statusUrl}</a>
      </p>
      <p style="color:#6B7280;font-size:12px">— The Idea Shelf PH</p>
    </div>
  `;

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}

export function sendOrderVerifiedEmail(params: {
  to: string;
  referenceCode: string;
  itemLabel: string;
  creditsAdded?: number;
  statusUrl: string;
}): Promise<EmailSendResult> {
  const safeRef = params.referenceCode.trim();
  const unlockText =
    params.creditsAdded && params.creditsAdded > 0
      ? `${params.creditsAdded} non-expiring credits have been added to your account.`
      : `Your license / digital product (${params.itemLabel}) is now unlocked in My Shelf.`;

  const subject = `Payment Verified & Unlocked (${safeRef}) — The Idea Shelf PH`;
  const text = [
    `Hi,`,
    ``,
    `Good news! Your payment reference (${safeRef}) for ${params.itemLabel} has been verified.`,
    unlockText,
    ``,
    `View your order status or open My Shelf:`,
    params.statusUrl,
    ``,
    `Thank you for using The Idea Shelf PH!`,
  ].join('\n');

  const html = `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.6">
      <h2 style="margin:0 0 12px;color:#15803D">Payment Verified &amp; Unlocked</h2>
      <p>Your payment reference <code>${safeRef}</code> for <strong>${params.itemLabel}</strong> has been verified.</p>
      <p>${unlockText}</p>
      <p><a href="${params.statusUrl}" style="display:inline-block;background:#111827;color:#FFFFFF;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:600">View Order Status &amp; My Shelf</a></p>
      <p style="color:#6B7280;font-size:12px">— The Idea Shelf PH</p>
    </div>
  `;

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}
