import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service.js';

export const NOTIFICATIONS_QUEUE = 'notifications';
export const NOTIFICATION_JOB_NAME = 'notification.send';

export interface NotificationJobData {
  restaurantId: string;
  to: string;
  type: string;
  title: string;
  body: string;
  orderNumber?: number;
  status?: string;
  customerName?: string;
  [key: string]: unknown;
}

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  list(restaurantId: string, userId?: string) {
    return this.prisma.notification.findMany({
      where: { restaurantId, ...(userId ? { userId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(restaurantId: string, data: any) {
    return this.prisma.notification.create({ data: { ...data, restaurantId } });
  }

  async markRead(restaurantId: string, id: string) {
    const n = await this.prisma.notification.findFirst({
      where: { id, restaurantId },
    });
    if (!n) return null;
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async enqueue(input: NotificationJobData): Promise<void> {
    await this.queue.add(NOTIFICATION_JOB_NAME, input);
  }
}
