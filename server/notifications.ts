import nodemailer from 'nodemailer';

export interface OrderNotificationPayload {
  orderId: string;
  gateway: string;
  status: string;
  currency: string;
  subtotalBND: number;
  discountBND: number;
  shippingFeeBND: number;
  totalBND: number;
  totalInCurrency: number;
  appliedVoucherCode: string | null;
  shippingOption: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerEmail?: string;
  lineItems: Array<{
    id: string;
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceBND: number;
  }>;
}

export interface NotificationDeliveryResult {
  emailConfigured: boolean;
  orderEmailSent: boolean;
  paymentEmailSent: boolean;
  whatsappApiConfigured: boolean;
  whatsappPushSent: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getNotificationConfigStatus() {
  const gmailPass = process.env.GMAIL_APP_PASSWORD || '';
  const resendKey = process.env.RESEND_API_KEY || '';
  const whatsappToken = process.env.FONNTE_TOKEN || process.env.WHATSAPP_API_TOKEN || '';
  return {
    emailConfigured: Boolean(gmailPass || resendKey),
    emailProvider: gmailPass ? 'gmail-smtp' : resendKey ? 'resend' : 'not-configured',
    orderNotifyEmail: process.env.ORDER_NOTIFY_EMAIL || 'umrannext@gmail.com',
    paymentNotifyEmail: process.env.PAYMENT_NOTIFY_EMAIL || 'umranpay@gmail.com',
    whatsappTarget: process.env.ORDER_NOTIFY_WHATSAPP || '6738956139',
    whatsappApiConfigured: Boolean(whatsappToken),
  };
}

async function sendEmailMessage(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const gmailPass = process.env.GMAIL_APP_PASSWORD || '';
  const gmailUser = process.env.GMAIL_USER || 'umrannext@gmail.com';
  const resendKey = process.env.RESEND_API_KEY || '';
  const emailFrom = process.env.EMAIL_FROM || `UmranStore <${gmailUser}>`;

  if (gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.sendMail({
        from: `UmranStore Brunei <${gmailUser}>`,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      return true;
    } catch (err) {
      console.error('Gmail SMTP send error:', err);
      return false;
    }
  }

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      if (!res.ok) {
        console.error('Resend API error:', res.status, await res.text());
        return false;
      }
      return true;
    } catch (err) {
      console.error('Resend send error:', err);
      return false;
    }
  }

  return false;
}

async function sendWhatsAppPush(messageText: string): Promise<boolean> {
  const target = (process.env.ORDER_NOTIFY_WHATSAPP || '6738956139').replace(/[^\d]/g, '');
  const fonnteToken = process.env.FONNTE_TOKEN || '';
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL || '';
  const webhookToken = process.env.WHATSAPP_API_TOKEN || '';

  if (fonnteToken) {
    try {
      const res = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          Authorization: fonnteToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target,
          message: messageText,
        }),
      });
      return res.ok;
    } catch (err) {
      console.error('Fonnte WhatsApp send error:', err);
      return false;
    }
  }

  if (webhookUrl && webhookToken) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${webhookToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: target,
          message: messageText,
        }),
      });
      return res.ok;
    } catch (err) {
      console.error('WhatsApp webhook error:', err);
      return false;
    }
  }

  return false;
}

function buildItemsText(items: OrderNotificationPayload['lineItems']): string {
  return items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.name} (${i.size}, ${i.color}) — BND ${(i.unitPriceBND * i.quantity).toFixed(2)}`
    )
    .join('\n');
}

export async function sendOrderAndPaymentNotifications(
  payload: OrderNotificationPayload
): Promise<NotificationDeliveryResult> {
  const cfg = getNotificationConfigStatus();
  const itemsText = buildItemsText(payload.lineItems);
  const itemsHtml = payload.lineItems
    .map(
      (i) =>
        `<li>${i.quantity}x <strong>${escapeHtml(i.name)}</strong> (${escapeHtml(i.size)}, ${escapeHtml(i.color)}) — BND ${(i.unitPriceBND * i.quantity).toFixed(2)}</li>`
    )
    .join('');

  const orderText = [
    `PESANAN BAHARU UMRANSTORE #${payload.orderId}`,
    `Pelanggan: ${payload.customerName}`,
    `Emel: ${payload.customerEmail || '-'}`,
    `WhatsApp: ${payload.customerPhone}`,
    `Kaedah Serahan: ${payload.shippingOption}`,
    `Alamat: ${payload.customerAddress || 'Self-Pickup Warehouse Beribi'}`,
    '',
    'Item Ditempah:',
    itemsText,
    '',
    `Subtotal: BND ${payload.subtotalBND.toFixed(2)}`,
    `Diskaun: BND ${payload.discountBND.toFixed(2)} ${payload.appliedVoucherCode ? `(${payload.appliedVoucherCode})` : ''}`,
    `Penghantaran: BND ${payload.shippingFeeBND.toFixed(2)}`,
    `JUMLAH BERSIH: BND ${payload.totalBND.toFixed(2)} (${payload.currency} ${payload.totalInCurrency})`,
    `Pembayaran: ${payload.gateway.toUpperCase()} · Status: ${payload.status.toUpperCase()}`,
  ].join('\n');

  const orderHtml = `
    <div style="font-family:monospace,sans-serif;max-width:600px;border:1px solid #181715;padding:20px;background:#FAF9F6;color:#181715;">
      <h2 style="margin:0 0 8px 0;text-transform:uppercase;">Pesanan Baharu #${escapeHtml(payload.orderId)}</h2>
      <p style="margin:0 0 14px 0;color:#4A3B32;">UmranStore Brunei · Konsol Operasi</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:14px;">
        <tr><td style="padding:4px 0;"><strong>Pelanggan:</strong></td><td>${escapeHtml(payload.customerName)}</td></tr>
        <tr><td style="padding:4px 0;"><strong>Emel:</strong></td><td>${escapeHtml(payload.customerEmail || '-')}</td></tr>
        <tr><td style="padding:4px 0;"><strong>WhatsApp:</strong></td><td>${escapeHtml(payload.customerPhone)}</td></tr>
        <tr><td style="padding:4px 0;"><strong>Serahan:</strong></td><td>${escapeHtml(payload.shippingOption)}</td></tr>
        <tr><td style="padding:4px 0;"><strong>Alamat:</strong></td><td>${escapeHtml(payload.customerAddress || 'Self-Pickup Warehouse Beribi')}</td></tr>
      </table>
      <h3 style="margin:12px 0 6px 0;font-size:13px;text-transform:uppercase;">Item Pesanan</h3>
      <ul style="padding-left:18px;margin:0 0 14px 0;font-size:13px;">${itemsHtml}</ul>
      <div style="border-top:1px solid #181715;padding-top:10px;font-size:13px;">
        <div>Jumlah Bersih: <strong>BND ${payload.totalBND.toFixed(2)}</strong> (${escapeHtml(payload.currency)} ${payload.totalInCurrency})</div>
        <div>Kaedah Bayaran: <strong>${escapeHtml(payload.gateway.toUpperCase())}</strong> · Status: <strong>${escapeHtml(payload.status.toUpperCase())}</strong></div>
      </div>
    </div>
  `;

  const paymentText = [
    `NOTIFIKASI PEMBAYARAN UMRANSTORE`,
    `Order ID: #${payload.orderId}`,
    `Status Bayaran: ${payload.status.toUpperCase()}`,
    `Kaedah Bayaran: ${payload.gateway.toUpperCase()}`,
    `Jumlah Bayaran: BND ${payload.totalBND.toFixed(2)} (${payload.currency} ${payload.totalInCurrency})`,
    `Pembayar: ${payload.customerName} (${payload.customerPhone})`,
    `Emel Akaun: ${payload.customerEmail || '-'}`,
  ].join('\n');

  const paymentHtml = `
    <div style="font-family:monospace,sans-serif;max-width:560px;border:1px solid #181715;padding:20px;background:#F3EFEA;color:#181715;">
      <h2 style="margin:0 0 8px 0;text-transform:uppercase;">Notifikasi Pembayaran #${escapeHtml(payload.orderId)}</h2>
      <p style="margin:0 0 14px 0;">Rekod transaksi dari storefront UmranStore:</p>
      <table style="width:100%;font-size:13px;border-collapse:collapse;">
        <tr><td style="padding:4px 0;"><strong>Order ID:</strong></td><td>#${escapeHtml(payload.orderId)}</td></tr>
        <tr><td style="padding:4px 0;"><strong>Status:</strong></td><td><strong>${escapeHtml(payload.status.toUpperCase())}</strong></td></tr>
        <tr><td style="padding:4px 0;"><strong>Kaedah:</strong></td><td>${escapeHtml(payload.gateway.toUpperCase())}</td></tr>
        <tr><td style="padding:4px 0;"><strong>Jumlah:</strong></td><td><strong>BND ${payload.totalBND.toFixed(2)}</strong> (${escapeHtml(payload.currency)} ${payload.totalInCurrency})</td></tr>
        <tr><td style="padding:4px 0;"><strong>Pelanggan:</strong></td><td>${escapeHtml(payload.customerName)} · ${escapeHtml(payload.customerPhone)}</td></tr>
      </table>
    </div>
  `;

  const [orderEmailSent, paymentEmailSent, whatsappPushSent] = await Promise.all([
    sendEmailMessage({
      to: cfg.orderNotifyEmail,
      subject: `[UmranStore] Pesanan Baharu #${payload.orderId} — BND ${payload.totalBND.toFixed(2)}`,
      text: orderText,
      html: orderHtml,
    }),
    sendEmailMessage({
      to: cfg.paymentNotifyEmail,
      subject: `[UmranPay] Notifikasi Pembayaran #${payload.orderId} (${payload.status.toUpperCase()}) — BND ${payload.totalBND.toFixed(2)}`,
      text: paymentText,
      html: paymentHtml,
    }),
    sendWhatsAppPush(orderText),
  ]);

  return {
    emailConfigured: cfg.emailConfigured,
    orderEmailSent,
    paymentEmailSent,
    whatsappApiConfigured: cfg.whatsappApiConfigured,
    whatsappPushSent,
  };
}

export async function sendPaymentStatusUpdateNotification(params: {
  orderId: string;
  status: string;
  totalBND: number;
  gateway: string;
  customerName: string;
  customerPhone: string;
}): Promise<boolean> {
  const cfg = getNotificationConfigStatus();
  if (!cfg.emailConfigured) return false;

  const text = `KEMASKINI STATUS PEMBAYARAN #${params.orderId}\nStatus Baharu: ${params.status.toUpperCase()}\nJumlah: BND ${params.totalBND.toFixed(2)}\nKaedah: ${params.gateway.toUpperCase()}\nPelanggan: ${params.customerName} (${params.customerPhone})`;
  const html = `<div style="font-family:monospace,sans-serif;border:1px solid #181715;padding:16px;background:#FAF9F6;"><h3>Kemaskini Status Pembayaran #${escapeHtml(params.orderId)}</h3><p>Status Baharu: <strong>${escapeHtml(params.status.toUpperCase())}</strong><br/>Jumlah: <strong>BND ${params.totalBND.toFixed(2)}</strong><br/>Kaedah: ${escapeHtml(params.gateway.toUpperCase())}<br/>Pelanggan: ${escapeHtml(params.customerName)} (${escapeHtml(params.customerPhone)})</p></div>`;

  return sendEmailMessage({
    to: cfg.paymentNotifyEmail,
    subject: `[UmranPay] Status #${params.orderId} → ${params.status.toUpperCase()}`,
    text,
    html,
  });
}
