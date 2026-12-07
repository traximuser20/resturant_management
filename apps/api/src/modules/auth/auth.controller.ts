import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ForgotRestaurantIdDto } from './dto/forgot-restaurant-id.dto.js';
import { ForgotEmailDto } from './dto/forgot-email.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.auth.refresh(refreshToken);
  }

  @Post('forgot/restaurant-id')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Recover the restaurant ID(s) tied to an email address',
  })
  forgotRestaurantId(@Body() dto: ForgotRestaurantIdDto) {
    return this.auth.recoverRestaurantIds(dto.email);
  }

  @Post('forgot/email')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Recover the login email(s) of a restaurant staff member by name',
  })
  forgotEmail(@Body() dto: ForgotEmailDto) {
    return this.auth.recoverEmails(dto);
  }

  @Post('forgot/password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Request a one-time password reset token' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.requestPasswordReset(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Set a new password with a one-time reset token' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout' })
  logout(@Request() req: any) {
    return this.auth.logout(req.user?.refreshToken || '');
  }
}
