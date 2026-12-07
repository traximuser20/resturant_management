import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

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
    return this.prisma.shift.create({ data: { ...data, restaurantId } });
  }
  async updateShift(restaurantId: string, id: string, data: any) {
    const s = await this.prisma.shift.findFirst({
      where: { id, restaurantId },
    });
    if (!s) throw new NotFoundException();
    return this.prisma.shift.update({ where: { id }, data });
  }

  listAttendance(restaurantId: string) {
    return this.prisma.attendance.findMany({
      where: { restaurantId },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
  }
  clockIn(restaurantId: string, userId: string, shiftId?: string) {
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
      data: { ...data, restaurantId },
    });
  }
}
