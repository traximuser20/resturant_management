export interface NotificationTemplateData {
  restaurantId?: string;
  to?: string;
  type?: string;
  title?: string;
  body?: string;
  orderNumber?: number;
  status?: string;
  customerName?: string;
  [key: string]: unknown;
}

export interface NotificationTemplate {
  subject: string;
  html: string;
  text: string;
}

export function renderNotificationTemplate(
  type: string,
  data: NotificationTemplateData,
): NotificationTemplate {
  switch (type) {
    case 'order-status': {
      const orderNumber = data.orderNumber ?? 0;
      const status = data.status ?? '';
      const subject = `Order #${orderNumber} is now ${status}`;
      const text = `Your order #${orderNumber} status is now: ${status}. ${data.body ?? ''}`.trim();
      const html =
        `<p>Your order <strong>#${orderNumber}</strong> status is now: ` +
        `<strong>${status}</strong>.</p><p>${data.body ?? ''}</p>`;
      return { subject, html, text };
    }
    case 'reservation-confirmed': {
      const customerName = data.customerName ?? 'there';
      const subject = `Reservation confirmed — ${customerName}`;
      const text = `Your reservation for ${customerName} is confirmed. ${data.body ?? ''}`.trim();
      const html = `<p>Your reservation for <strong>${customerName}</strong> is confirmed.</p><p>${data.body ?? ''}</p>`;
      return { subject, html, text };
    }
    case 'low-stock': {
      const ingredient = String(data.body ?? 'An ingredient is running low');
      const subject = `Low stock alert: ${ingredient}`;
      const text = `Low stock alert: ${ingredient}. Please reorder soon.`;
      const html = `<p>Low stock alert: <strong>${ingredient}</strong>. Please reorder soon.</p>`;
      return { subject, html, text };
    }
    default: {
      const subject = data.title ?? 'Notification';
      const text = data.body ?? '';
      const html = `<p>${data.body ?? ''}</p>`;
      return { subject, html, text };
    }
  }
}
