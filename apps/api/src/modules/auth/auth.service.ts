import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { restaurantId_email: { restaurantId: dto.restaurantId, email: dto.email } },
    });
    if (existing) throw new ConflictException('Email already registered');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        restaurantId: dto.restaurantId,
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: (dto.role as any) || 'WAITER',
      },
    });
    return this.issueTokens(user.id, user.restaurantId, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { restaurantId_email: { restaurantId: dto.restaurantId, email: dto.email } },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    await this.prisma.auditLog.create({ data: { restaurantId: user.restaurantId, userId: user.id, action: 'LOGIN', entity: 'User', entityId: user.id } });
    return this.issueTokens(user.id, user.restaurantId, user.role);
  }

  private async issueTokens(userId: string, restaurantId: string, role: string) {
    const payload = { sub: userId, restaurantId, role };
    const accessToken = await this.jwt.signAsync(payload, { expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync(payload, { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' });
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });
    return { accessToken, refreshToken, user: { id: userId, restaurantId, role } };
  }

  async refresh(token: string) {
    try {
      const payload: any = this.jwt.verify(token, { secret: process.env.JWT_REFRESH_SECRET });
      const tokens = await this.prisma.refreshToken.findMany({ where: { userId: payload.sub, revoked: false } });
      let matched: any = null;
      for (const t of tokens) {
        if (await bcrypt.compare(token, t.tokenHash)) { matched = t; break; }
      }
      if (!matched) throw new UnauthorizedException('Invalid refresh token');
      await this.prisma.refreshToken.update({ where: { id: matched.id }, data: { revoked: true } });
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user) throw new UnauthorizedException();
      return this.issueTokens(user.id, user.restaurantId, user.role);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(token: string) {
    try {
      const payload: any = this.jwt.verify(token, { secret: process.env.JWT_REFRESH_SECRET });
      await this.prisma.refreshToken.updateMany({ where: { userId: payload.sub, revoked: false }, data: { revoked: true } });
    } catch {}
    return { ok: true };
  }
}
