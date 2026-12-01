import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'demo' },
    update: {},
    create: { name: 'Demo Restaurant', slug: 'demo', currency: 'USD', timezone: 'UTC' },
  });

  const adminEmail = 'admin@demo.com';
  const existing = await prisma.user.findUnique({ where: { restaurantId_email: { restaurantId: restaurant.id, email: adminEmail } } });
  if (!existing) {
    const passwordHash = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
      data: { restaurantId: restaurant.id, email: adminEmail, passwordHash, firstName: 'Admin', lastName: 'User', role: 'ADMIN' },
    });
  }

  // sample categories/items
  const cat = await prisma.category.upsert({
    where: { id: 'cat-mains' },
    update: {},
    create: { id: 'cat-mains', restaurantId: restaurant.id, name: 'Mains', sortOrder: 1 },
  });
  await prisma.menuItem.upsert({
    where: { id: 'item-burger' },
    update: {},
    create: { id: 'item-burger', restaurantId: restaurant.id, categoryId: cat.id, name: 'Burger', price: 1200, isAvailable: true, station: 'grill' },
  });

  // tables
  for (let i = 1; i <= 5; i++) {
    await prisma.table.upsert({
      where: { restaurantId_number: { restaurantId: restaurant.id, number: i } },
      update: {},
      create: { restaurantId: restaurant.id, number: i, seats: 4, status: 'FREE' },
    });
  }

  // kitchen stations
  for (const code of ['grill', 'bar', 'dessert']) {
    await prisma.kitchenStation.upsert({
      where: { restaurantId_code: { restaurantId: restaurant.id, code } },
      update: {},
      create: { restaurantId: restaurant.id, name: code, code },
    });
  }

  console.log('Seed complete');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
