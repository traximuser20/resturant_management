import { Module } from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { MenuService } from './menu.service.js';
import { MenuController } from './menu.controller.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [MenuController],
  providers: [
    MenuService,
    {
      provide: S3Client,
      useFactory: (config: ConfigService) =>
        new S3Client({
          region: config.get<string>('S3_REGION') || 'us-east-1',
          endpoint: config.get<string>('S3_ENDPOINT') || 'http://localhost:9000',
          credentials: {
            accessKeyId: config.get<string>('S3_ACCESS_KEY') || 'minioadmin',
            secretAccessKey: config.get<string>('S3_SECRET_KEY') || 'minioadmin',
          },
          forcePathStyle: true,
        }),
      inject: [ConfigService],
    },
  ],
})
export class MenuModule {}
