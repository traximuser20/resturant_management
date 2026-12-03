import { Module } from '@nestjs/common';
import { KdsService } from './kds.service.js';
import { KdsController } from './kds.controller.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [KdsController],
  providers: [KdsService],
})
export class KdsModule {}
