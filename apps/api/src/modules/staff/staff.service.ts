import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface StaffMetric {
  userId: string;
  name: string;
  role: string;
  orders: number;
  revenue: number;
  avgOrder: number;
  hoursWorked: number;
  shiftsWorked: number;
}

@Injectable()
export class StaffService {
  constructor(private prisma: PrismaService) {}

  listShifts(restaurantId: string) {
    return this.prisma.shift.findMany({
      where: { restaurantId },
      include: { user: true },
      orderBy: { startTime: 'asc' },
    });
  }
  createShift(restaurantId: string, data: any) {
    return this.prisma.shift.create({
      data: {
        ...data,
        restaurantId,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
      },
    });
  }
  async updateShift(restaurantId: string, id: string, data: any) {
    const s = await this.prisma.shift.findFirst({
      where: { id, restaurantId },
    });
    if (!s) throw new NotFoundException();
    return this.prisma.shift.update({
      where: { id },
      data: {
        ...data,
        ...(data.startTime ? { startTime: new Date(data.startTime) } : {}),
        ...(data.endTime ? { endTime: new Date(data.endTime) } : {}),
      },
    });
  }

  listAttendance(restaurantId: string) {
    return this.prisma.attendance.findMany({
      where: { restaurantId },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async clockIn(restaurantId: string, userId: string, shiftId?: string) {
    const open = await this.prisma.attendance.findFirst({
      where: { restaurantId, userId, clockOut: null },
    });
    if (open) throw new ConflictException('Already clocked in; clock out first');
    return this.prisma.attendance.create({
      data: {
        restaurantId,
        userId,
        shiftId,
        clockIn: new Date(),
        status: 'PRESENT',
      },
    });
  }

  async clockOut(restaurantId: string, id: string) {
    const a = await this.prisma.attendance.findFirst({
      where: { id, restaurantId },
    });
    if (!a) throw new NotFoundException();
    return this.prisma.attendance.update({
      where: { id },
      data: { clockOut: new Date() },
    });
  }

  listPayroll(restaurantId: string) {
    return this.prisma.payrollRecord.findMany({
      where: { restaurantId },
      include: { user: true },
    });
  }
  createPayroll(restaurantId: string, data: any) {
    return this.prisma.payrollRecord.create({
      data: {
        restaurantId,
        userId: data.userId,
        periodStart: new Date(data.periodStart),
        periodEnd: new Date(data.periodEnd),
        hoursWorked: data.hoursWorked,
        hourlyRate: data.hourlyRate,
        totalPay: Math.round(data.hoursWorked * data.hourlyRate),
      },
    });
  }

  /**
   * Per-staff performance for the (optional) date range: orders handled,
   * revenue attributed via waiterId, and attendance hours.
   */
  async metrics(restaurantId: string, from?: string, to?: string): Promise<StaffMetric[]> {
    const range = from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(to) } : {}),
        }
      : undefined;

    const [orderStats, attendance, users] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['waiterId'],
        where: {
          restaurantId,
          waiterId: { not: null },
          ...(range ? { createdAt: range } : {}),
        },
        _count: { _all: true },
        _sum: { total: true },
      }),
      this.prisma.attendance.findMany({
        where: { restaurantId, ...(range ? { clockIn: range } : {}) },
        select: { userId: true, clockIn: true, clockOut: true },
      }),
      this.prisma.user.findMany({
        where: { restaurantId, isActive: true },
        select: { id: true, firstName: true, lastName: true, role: true },
      }),
    ]);

    const now = Date.now();
    const hoursByUser = new Map<string, { hours: number; shifts: number }>();
    for (const a of attendance) {
      if (!a.clockIn) continue;
      const end = a.clockOut ? a.clockOut.getTime() : now;
      const ms = Math.max(0, end - a.clockIn.getTime());
      const cur = hoursByUser.get(a.userId) ?? { hours: 0, shifts: 0 };
      cur.hours += ms / 3_600_000;
      cur.shifts += 1;
      hoursByUser.set(a.userId, cur);
    }

    const statsByUser = new Map(
      orderStats
        .filter((s) => s.waiterId)
        .map((s) => [
          s.waiterId as string,
          { orders: s._count._all, revenue: s._sum.total ?? 0 },
        ]),
    );

    return users
      .map((u) => {
        const stats = statsByUser.get(u.id) ?? { orders: 0, revenue: 0 };
        const hours = hoursByUser.get(u.id) ?? { hours: 0, shifts: 0 };
        return {
          userId: u.id,
          name: `${u.firstName} ${u.lastName}`.trim(),
          role: u.role,
          orders: stats.orders,
          revenue: stats.revenue,
          avgOrder: stats.orders > 0 ? Math.round(stats.revenue / stats.orders) : 0,
          hoursWorked: Math.round(hours.hours * 100) / 100,
          shiftsWorked: hours.shifts,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
  }
}
