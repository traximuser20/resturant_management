import { NotificationsProcessor } from './notifications.processor.js';
import { Job } from 'bullmq';

function makeJob(data: Record<string, unknown>): Job {
  return { data } as unknown as Job;
}

describe('NotificationsProcessor', () => {
  let processor: NotificationsProcessor;
  let emailService: { send: ReturnType<typeof vi.fn> };
  let notificationsService: { create: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    notificationsService = { create: vi.fn().mockResolvedValue({}) };
    processor = new NotificationsProcessor(
      notificationsService as any,
      emailService as any,
    );
  });

  it('persists the notification and sends the templated email', async () => {
    await processor.handleSend(
      makeJob({
        restaurantId: 'r1',
        to: 'guest@example.com',
        type: 'order-status',
        title: 'Order #5 is now PAID',
        body: 'The kitchen fired the grill.',
        orderNumber: 5,
        status: 'PAID',
      }),
    );

    expect(notificationsService.create).toHaveBeenCalledTimes(1);
    expect(emailService.send).toHaveBeenCalledTimes(1);
    expect(emailService.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'guest@example.com',
        subject: expect.stringContaining('Order #5'),
      }),
    );
  });

  it('propagates delivery failures so the worker retries', async () => {
    emailService.send.mockRejectedValue(new Error('SMTP down'));

    await expect(
      processor.handleSend(
        makeJob({
          restaurantId: 'r1',
          to: 'guest@example.com',
          type: 'order-status',
          title: 'Order #5 is now PAID',
          body: 'The kitchen fired the grill.',
          orderNumber: 5,
          status: 'PAID',
        }),
      ),
    ).rejects.toThrow('SMTP down');
  });
});
