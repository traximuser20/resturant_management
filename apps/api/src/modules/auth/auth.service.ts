import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ForgotEmailDto } from './dto/forgot-email.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

/** bcrypt hashes every password as `$2b$<cost>$<22-char salt>…`, so the first 29
 * characters are the per-password salt. Embedding that prefix in a reset token
 * makes it single-use: a successful reset re-hashes the password, and the salt of
 * the new hash no longer matches the token. */
const BCRYPT_SALT_PREFIX_LEN = 29;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: {
        restaurantId_email: {
          restaurantId: dto.restaurantId,
          email: dto.email,
        },
      },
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
      where: {
        restaurantId_email: {
          restaurantId: dto.restaurantId,
          email: dto.email,
        },
      },
    });
    if (!user || !user.isActive)
      throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    await this.prisma.auditLog.create({
      data: {
        restaurantId: user.restaurantId,
        userId: user.id,
        action: 'LOGIN',
        entity: 'User',
        entityId: user.id,
      },
    });
    return this.issueTokens(user.id, user.restaurantId, user.role);
  }

  // ---------- Account recovery (forgot email / password / restaurant id) ----------

  private get resetSecret() {
    return (
      process.env.JWT_RESET_SECRET ||
      process.env.JWT_SECRET ||
      'dev-secret-change-me'
    );
  }

  /** Look up the restaurant(s) an account belongs to by email address. */
  async recoverRestaurantIds(email: string) {
    const users = await this.prisma.user.findMany({
      where: { email },
      select: {
        id: true,
        restaurantId: true,
        restaurant: { select: { name: true } },
      },
      distinct: ['restaurantId'],
    });
    for (const u of users) {
      await this.prisma.auditLog.create({
        data: {
          restaurantId: u.restaurantId,
          userId: u.id,
          action: 'FORGOT_RESTAURANT_ID',
          entity: 'User',
          entityId: u.id,
        },
      });
    }
    return {
      restaurants: users.map((u) => ({
        id: u.restaurantId,
        name: u.restaurant?.name ?? '',
      })),
    };
  }

  /** Look up the login email(s) of a restaurant's staff by first + last name. */
  async recoverEmails(dto: ForgotEmailDto) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: dto.restaurantId },
    });
    if (!restaurant) return { emails: [] as string[] };
    const users = await this.prisma.user.findMany({
      where: {
        restaurantId: dto.restaurantId,
        firstName: { equals: dto.firstName, mode: 'insensitive' },
        lastName: { equals: dto.lastName, mode: 'insensitive' },
      },
      select: { id: true, email: true },
    });
    if (users.length) {
      await this.prisma.auditLog.create({
        data: {
          restaurantId: dto.restaurantId,
          action: 'FORGOT_EMAIL',
          entity: 'User',
          metadata: { firstName: dto.firstName, lastName: dto.lastName },
        },
      });
    }
    return { emails: users.map((u) => u.email) };
  }

  /** Issue a short-lived, single-use password reset token.
   *
   * No mail/SMS provider is configured in this deployment (see ADR-0005), so the
   * token is returned to the caller and shown once in the UI instead of being
   * delivered out of band. Swap the return value for a @nestjs/mail send when a
   * provider exists. */
  async requestPasswordReset(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        restaurantId_email: {
          restaurantId: dto.restaurantId,
          email: dto.email,
        },
      },
    });
    if (!user || !user.isActive)
      throw new NotFoundException(
        'No account matches that email in this restaurant',
      );
    const token = await this.jwt.signAsync(
      {
        sub: user.id,
        restaurantId: user.restaurantId,
        email: user.email,
        ph: user.passwordHash.slice(0, BCRYPT_SALT_PREFIX_LEN),
      },
      { secret: this.resetSecret, expiresIn: '15m' },
    );
    await this.prisma.auditLog.create({
      data: {
        restaurantId: user.restaurantId,
        userId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        entity: 'User',
        entityId: user.id,
      },
    });
    return { token, expiresInMinutes: 15, delivery: 'display' as const };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        restaurantId_email: {
          restaurantId: dto.restaurantId,
          email: dto.email,
        },
      },
    });
    if (!user || !user.isActive)
      throw new NotFoundException(
        'No account matches that email in this restaurant',
      );
    let payload: { sub?: string; ph?: string };
    try {
      const decoded = this.jwt.verify(dto.token, { secret: this.resetSecret });
      if (typeof decoded === 'string')
        throw new Error('unexpected string token');
      payload = decoded;
    } catch {
      throw new BadRequestException('Reset token is invalid or has expired');
    }
    if (
      payload.sub !== user.id ||
      payload.ph !== user.passwordHash.slice(0, BCRYPT_SALT_PREFIX_LEN)
    ) {
      throw new BadRequestException(
        'Reset token has already been used or does not match this account',
      );
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    // Every session opened with the old password is dropped.
    await this.prisma.refreshToken.updateMany({
      where: { userId: user.id, revoked: false },
      data: { revoked: true },
    });
    await this.prisma.auditLog.create({
      data: {
        restaurantId: user.restaurantId,
        userId: user.id,
        action: 'PASSWORD_RESET',
        entity: 'User',
        entityId: user.id,
      },
    });
    return { ok: true };
  }

  private async issueTokens(
    userId: string,
    restaurantId: string,
    role: string,
  ) {
    const payload = { sub: userId, restaurantId, role };
    const accessToken = await this.jwt.signAsync(payload, { expiresIn: '15m' });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    return {
      accessToken,
      refreshToken,
      user: { id: userId, restaurantId, role },
    };
  }

  async refresh(token: string) {
    try {
      const payload: any = this.jwt.verify(token, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
      const tokens = await this.prisma.refreshToken.findMany({
        where: { userId: payload.sub, revoked: false },
      });
      let matched: any = null;
      for (const t of tokens) {
        if (await bcrypt.compare(token, t.tokenHash)) {
          matched = t;
          break;
        }
      }
      if (!matched) throw new UnauthorizedException('Invalid refresh token');
      await this.prisma.refreshToken.update({
        where: { id: matched.id },
        data: { revoked: true },
      });
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (!user) throw new UnauthorizedException();
      return this.issueTokens(user.id, user.restaurantId, user.role);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(token: string) {
    try {
      const payload: any = this.jwt.verify(token, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
      await this.prisma.refreshToken.updateMany({
        where: { userId: payload.sub, revoked: false },
        data: { revoked: true },
      });
    } catch {}
    return { ok: true };
  }
}
