import { NotificationsService } from './notifications.service.js';
import { Queue } from 'bullmq';

function makeQueue(): Queue {
  return { add: vi.fn().mockResolvedValue({}) } as unknown as Queue;
}

describe('NotificationsService', () => {
  let service: NotificationsService;
  let queue: Queue;

  beforeEach(() => {
    queue = makeQueue();
    service = new NotificationsService({} as any, queue);
  });

  describe('enqueue', () => {
    it('adds a notification.send job to the notifications queue', async () => {
      await service.enqueue({
        restaurantId: 'r1',
        to: 'guest@example.com',
        type: 'order-status',
        title: 'Order #5 is now PAID',
        body: 'The kitchen fired the grill.',
      });

      expect(queue.add).toHaveBeenCalledTimes(1);
      expect(queue.add).toHaveBeenCalledWith(
        'notification.send',
        expect.objectContaining({
          restaurantId: 'r1',
          to: 'guest@example.com',
          type: 'order-status',
          title: 'Order #5 is now PAID',
          body: 'The kitchen fired the grill.',
        }),
      );
    });
  });
});
