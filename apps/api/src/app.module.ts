import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from './config/config.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { MenuModule } from './modules/menu/menu.module.js';
import { TablesModule } from './modules/tables/tables.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { KdsModule } from './modules/kds/kds.module.js';
import { ReservationsModule } from './modules/reservations/reservations.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { StaffModule } from './modules/staff/staff.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { CrmModule } from './modules/crm/crm.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MetricsModule } from './common/metrics/metrics.module.js';
import { AuditModule } from './common/audit/audit.module.js';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    MenuModule,
    TablesModule,
    OrdersModule,
    KdsModule,
    ReservationsModule,
    InventoryModule,
    BillingModule,
    StaffModule,
    ReportsModule,
    CrmModule,
    NotificationsModule,
    HealthModule,
    MetricsModule,
    AuditModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
