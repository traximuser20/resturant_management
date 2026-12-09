import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Fixed id for the demo restaurant, shared by local dev, Docker and production
// (Neon) so `DEMO_RESTAURANT_ID` means the same restaurant everywhere. Every
// FK to "Restaurant" is ON UPDATE CASCADE, so retargeting an existing row
// moves its menu, orders, tables, … along with it.
const DEMO_RESTAURANT_ID =
  process.env.DEMO_RESTAURANT_ID || 'cmx7o2jv40000iod3fcrage0b';

async function ensureDemoRestaurant(): Promise<string> {
  const byId = await prisma.restaurant.findUnique({
    where: { id: DEMO_RESTAURANT_ID },
  });
  if (byId) return byId.id;

  const bySlug = await prisma.restaurant.findUnique({
    where: { slug: 'demo' },
  });
  if (bySlug) {
    // A seed from before the fixed id existed: rename it in place.
    await prisma.restaurant.update({
      where: { id: bySlug.id },
      data: { id: DEMO_RESTAURANT_ID },
    });
    return DEMO_RESTAURANT_ID;
  }

  const created = await prisma.restaurant.create({
    data: {
      id: DEMO_RESTAURANT_ID,
      name: 'Demo Restaurant',
      slug: 'demo',
      currency: 'USD',
      timezone: 'UTC',
      address: '123 Main St',
      phone: '+1 555 0100',
    },
  });
  return created.id;
}

async function main() {
  const rid = await ensureDemoRestaurant();

  // Demo users are upserted so a re-seed restores the documented seed password
  // (admin123) instead of silently keeping a password changed at runtime.
  const hash = await bcrypt.hash('admin123', 10);
  const demoUsers = [
    ['admin@demo.com', 'Admin', 'User', 'ADMIN'],
    ['manager@demo.com', 'Maria', 'Manager', 'MANAGER'],
    ['waiter@demo.com', 'John', 'Waiter', 'WAITER'],
    ['chef@demo.com', 'Gordon', 'Chef', 'CHEF'],
    ['cashier@demo.com', 'Anna', 'Cashier', 'CASHIER'],
  ] as const;
  for (const [email, first, last, role] of demoUsers) {
    await prisma.user.upsert({
      where: { restaurantId_email: { restaurantId: rid, email } },
      update: { passwordHash: hash, role },
      create: {
        restaurantId: rid,
        email,
        passwordHash: hash,
        firstName: first,
        lastName: last,
        role,
      },
    });
  }

  // Demo notifications so the bell / notification click-through has content.
  const admin = await prisma.user.findUnique({
    where: {
      restaurantId_email: { restaurantId: rid, email: 'admin@demo.com' },
    },
  });
  if (admin) {
    await prisma.notification.deleteMany({ where: { restaurantId: rid } });
    const now = Date.now();
    await prisma.notification.createMany({
      data: [
        {
          restaurantId: rid,
          userId: admin.id,
          type: 'order-status',
          title: 'Order #1042 kitchen update',
          body: 'Kitchen ticket #1042 started prep.',
          isRead: false,
          createdAt: new Date(now - 5 * 60 * 1000),
        },
        {
          restaurantId: rid,
          userId: admin.id,
          type: 'low-stock',
          title: 'Low stock: Tomatoes',
          body: 'Low stock: Tomatoes. Please reorder soon.',
          isRead: false,
          createdAt: new Date(now - 42 * 60 * 1000),
        },
        {
          restaurantId: rid,
          userId: admin.id,
          type: 'reservation-confirmed',
          title: 'Reservation confirmed — Maria',
          body: 'Your reservation for Maria is confirmed.',
          isRead: true,
          createdAt: new Date(now - 3 * 60 * 60 * 1000),
        },
      ],
    });
  }

  // categories
  const cats = [
    { id: 'cat-starters', name: 'Starters', sortOrder: 1 },
    { id: 'cat-mains', name: 'Mains', sortOrder: 2 },
    { id: 'cat-drinks', name: 'Drinks', sortOrder: 3 },
    { id: 'cat-desserts', name: 'Desserts', sortOrder: 4 },
  ];
  for (const c of cats) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: {},
      create: { ...c, restaurantId: rid },
    });
  }

  // menu items
  const items = [
    {
      id: 'item-bruschetta',
      categoryId: 'cat-starters',
      name: 'Bruschetta',
      price: 850,
      station: 'bar',
    },
    {
      id: 'item-soup',
      categoryId: 'cat-starters',
      name: 'Tomato Soup',
      price: 650,
      station: 'bar',
    },
    {
      id: 'item-burger',
      categoryId: 'cat-mains',
      name: 'Classic Burger',
      price: 1200,
      station: 'grill',
    },
    {
      id: 'item-steak',
      categoryId: 'cat-mains',
      name: 'Grilled Steak',
      price: 2400,
      station: 'grill',
    },
    {
      id: 'item-pasta',
      categoryId: 'cat-mains',
      name: 'Pasta Carbonara',
      price: 1400,
      station: 'grill',
    },
    {
      id: 'item-salad',
      categoryId: 'cat-mains',
      name: 'Caesar Salad',
      price: 950,
      station: 'bar',
    },
    {
      id: 'item-coke',
      categoryId: 'cat-drinks',
      name: 'Coke',
      price: 300,
      station: 'bar',
    },
    {
      id: 'item-coffee',
      categoryId: 'cat-drinks',
      name: 'Coffee',
      price: 350,
      station: 'bar',
    },
    {
      id: 'item-cake',
      categoryId: 'cat-desserts',
      name: 'Chocolate Cake',
      price: 750,
      station: 'dessert',
    },
    {
      id: 'item-icecream',
      categoryId: 'cat-desserts',
      name: 'Ice Cream',
      price: 550,
      station: 'dessert',
    },
  ];
  for (const it of items) {
    await prisma.menuItem.upsert({
      where: { id: it.id },
      update: {},
      create: {
        id: it.id,
        restaurantId: rid,
        categoryId: it.categoryId,
        name: it.name,
        price: it.price,
        isAvailable: true,
        station: it.station,
      },
    });
  }

  // tables
  for (let i = 1; i <= 12; i++) {
    await prisma.table.upsert({
      where: { restaurantId_number: { restaurantId: rid, number: i } },
      update: {},
      create: {
        restaurantId: rid,
        number: i,
        seats: i <= 4 ? 2 : i <= 8 ? 4 : 6,
        status: i <= 3 ? 'OCCUPIED' : i <= 5 ? 'RESERVED' : 'FREE',
        section: i <= 6 ? 'Main Hall' : 'Patio',
        posX: (i % 4) * 120,
        posY: Math.floor(i / 4) * 120,
      },
    });
  }

  // kitchen stations
  for (const code of ['grill', 'bar', 'dessert']) {
    await prisma.kitchenStation.upsert({
      where: { restaurantId_code: { restaurantId: rid, code } },
      update: {},
      create: {
        restaurantId: rid,
        name: code.charAt(0).toUpperCase() + code.slice(1),
        code,
      },
    });
  }

  // ingredients
  const ings = [
    {
      id: 'ing-beef',
      name: 'Beef',
      unit: 'kg',
      currentStock: 10,
      minStock: 3,
      costPerUnit: 1500,
    },
    {
      id: 'ing-bun',
      name: 'Burger Bun',
      unit: 'pcs',
      currentStock: 50,
      minStock: 10,
      costPerUnit: 50,
    },
    {
      id: 'ing-tomato',
      name: 'Tomato',
      unit: 'kg',
      currentStock: 5,
      minStock: 2,
      costPerUnit: 400,
    },
    {
      id: 'ing-pasta',
      name: 'Pasta',
      unit: 'kg',
      currentStock: 8,
      minStock: 2,
      costPerUnit: 300,
    },
    {
      id: 'ing-coffee',
      name: 'Coffee Beans',
      unit: 'kg',
      currentStock: 3,
      minStock: 1,
      costPerUnit: 2000,
    },
    {
      id: 'ing-cream',
      name: 'Cream',
      unit: 'l',
      currentStock: 4,
      minStock: 1,
      costPerUnit: 600,
    },
  ];
  for (const ing of ings) {
    await prisma.ingredient.upsert({
      where: { id: ing.id },
      update: {},
      create: { ...ing, restaurantId: rid },
    });
  }

  // recipes
  const recipes = [
    { menuItemId: 'item-burger', ingredientId: 'ing-beef', quantity: 0.2 },
    { menuItemId: 'item-burger', ingredientId: 'ing-bun', quantity: 1 },
    { menuItemId: 'item-pasta', ingredientId: 'ing-pasta', quantity: 0.25 },
    { menuItemId: 'item-pasta', ingredientId: 'ing-cream', quantity: 0.1 },
    { menuItemId: 'item-soup', ingredientId: 'ing-tomato', quantity: 0.3 },
    { menuItemId: 'item-coffee', ingredientId: 'ing-coffee', quantity: 0.02 },
  ];
  for (const r of recipes) {
    await prisma.recipe.upsert({
      where: {
        menuItemId_ingredientId: {
          menuItemId: r.menuItemId,
          ingredientId: r.ingredientId,
        },
      },
      update: {},
      create: { restaurantId: rid, ...r },
    });
  }

  // customers
  const custs = [
    {
      id: 'cust-1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      phone: '+1 555 1001',
      loyaltyPoints: 120,
    },
    {
      id: 'cust-2',
      name: 'Bob Smith',
      email: 'bob@example.com',
      phone: '+1 555 1002',
      loyaltyPoints: 45,
    },
    {
      id: 'cust-3',
      name: 'Carol White',
      email: 'carol@example.com',
      phone: '+1 555 1003',
      loyaltyPoints: 230,
    },
  ];
  for (const c of custs) {
    await prisma.customer.upsert({
      where: { id: c.id },
      update: {},
      create: { ...c, restaurantId: rid },
    });
  }

  // reservations (guarded: no unique constraint, so a plain create duplicates)
  const now = new Date();
  const r1 = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const r2 = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const resCount = await prisma.reservation.count({
    where: { restaurantId: rid },
  });
  if (resCount === 0) {
    await prisma.reservation.create({
      data: {
        restaurantId: rid,
        customerName: 'Alice Johnson',
        partySize: 4,
        startTime: r1,
        endTime: new Date(r1.getTime() + 90 * 60 * 1000),
        status: 'CONFIRMED',
      },
    });
    await prisma.reservation.create({
      data: {
        restaurantId: rid,
        customerName: 'Bob Smith',
        partySize: 2,
        startTime: r2,
        endTime: new Date(r2.getTime() + 60 * 60 * 1000),
        status: 'PENDING',
      },
    });
  }

  // suppliers
  await prisma.supplier.upsert({
    where: { id: 'sup-1' },
    update: {},
    create: {
      id: 'sup-1',
      restaurantId: rid,
      name: 'Fresh Foods Co',
      contactName: 'Jane',
      email: 'jane@fresh.com',
      phone: '+1 555 2000',
    },
  });

  // discounts/coupons
  await prisma.discount.upsert({
    where: { id: 'disc-1' },
    update: {},
    create: {
      id: 'disc-1',
      restaurantId: rid,
      name: '10% Off',
      type: 'percent',
      value: 10,
    },
  });
  await prisma.coupon.upsert({
    where: { restaurantId_code: { restaurantId: rid, code: 'WELCOME10' } },
    update: {},
    create: {
      restaurantId: rid,
      code: 'WELCOME10',
      discountId: 'disc-1',
      maxUses: 100,
      isActive: true,
    },
  });

  // sample orders
  const waiter = await prisma.user.findFirst({
    where: { restaurantId: rid, role: 'WAITER' },
  });
  const table1 = await prisma.table.findFirst({
    where: { restaurantId: rid, number: 1 },
  });
  const burger = await prisma.menuItem.findUnique({
    where: { id: 'item-burger' },
  });
  const coke = await prisma.menuItem.findUnique({ where: { id: 'item-coke' } });
  // Guarded: orderNumber has no unique constraint, so re-running would duplicate
  // the whole sample order set (items, invoices, payments included).
  const orderCount = await prisma.order.count({ where: { restaurantId: rid } });
  if (orderCount === 0) {
    for (let i = 0; i < 8; i++) {
      const o = await prisma.order.create({
        data: {
          restaurantId: rid,
          orderNumber: 100 + i,
          type: (i % 3 === 0 ? 'TAKEAWAY' : 'DINE_IN') as any,
          status: [
            'PENDING',
            'CONFIRMED',
            'PREPARING',
            'READY',
            'SERVED',
            'PAID',
            'PAID',
            'PAID',
          ][i] as any,
          tableId: table1?.id,
          waiterId: waiter?.id,
          subtotal: 0,
          tax: 0,
          total: 0,
        },
      });
      const qty = 1 + (i % 3);
      await prisma.orderItem.create({
        data: {
          restaurantId: rid,
          orderId: o.id,
          menuItemId: 'item-burger',
          quantity: qty,
          unitPrice: burger!.price,
          totalPrice: burger!.price * qty,
        },
      });
      await prisma.orderItem.create({
        data: {
          restaurantId: rid,
          orderId: o.id,
          menuItemId: 'item-coke',
          quantity: 2,
          unitPrice: coke!.price,
          totalPrice: coke!.price * 2,
        },
      });
      const subtotal = burger!.price * qty + coke!.price * 2;
      const tax = Math.round(subtotal * 0.1);
      await prisma.order.update({
        where: { id: o.id },
        data: { subtotal, tax, total: subtotal + tax },
      });
      if (o.status === 'PAID') {
        const inv = await prisma.invoice.create({
          data: {
            restaurantId: rid,
            orderId: o.id,
            invoiceNumber: `INV-10${i}`,
            subtotal,
            tax,
            total: subtotal + tax,
            status: 'PAID',
            paidAt: new Date(),
          },
        });
        await prisma.payment.create({
          data: {
            restaurantId: rid,
            invoiceId: inv.id,
            method: 'CARD',
            amount: subtotal + tax,
            status: 'COMPLETED',
          },
        });
      }
    }
  }

  // reviews
  const reviewCount = await prisma.review.count({
    where: { restaurantId: rid },
  });
  if (reviewCount === 0) {
    await prisma.review.create({
      data: {
        restaurantId: rid,
        customerId: 'cust-1',
        rating: 5,
        comment: 'Amazing burger!',
      },
    });
    await prisma.review.create({
      data: {
        restaurantId: rid,
        customerId: 'cust-2',
        rating: 4,
        comment: 'Great service.',
      },
    });
  }

  // KDS tickets for existing orders
  const allOrders = await prisma.order.findMany({
    where: { restaurantId: rid },
    include: { items: { include: { menuItem: true } } },
  });
  const stations = await prisma.kitchenStation.findMany({
    where: { restaurantId: rid },
  });
  const stationMap = Object.fromEntries(stations.map((s) => [s.code, s.id]));
  for (const o of allOrders) {
    const byStation: Record<string, any[]> = {};
    for (const it of o.items) {
      const code = it.menuItem?.station || 'grill';
      byStation[code] = byStation[code] || [];
      byStation[code].push(it);
    }
    for (const [code, its] of Object.entries(byStation)) {
      if (!stationMap[code]) continue;
      const existing = await prisma.ticket.findFirst({
        where: { orderId: o.id, stationId: stationMap[code] },
      });
      if (existing) continue;
      const t = await prisma.ticket.create({
        data: {
          restaurantId: rid,
          orderId: o.id,
          stationId: stationMap[code],
          status:
            o.status === 'PAID' || o.status === 'SERVED'
              ? 'DONE'
              : o.status === 'PREPARING'
                ? 'IN_PROGRESS'
                : 'NEW',
        },
      });
      for (const it of its) {
        await prisma.ticketItem.create({
          data: { ticketId: t.id, orderItemId: it.id, quantity: it.quantity },
        });
      }
    }
  }

  // notifications (guarded: no unique constraint on title)
  const notifCount = await prisma.notification.count({
    where: { restaurantId: rid },
  });
  if (notifCount === 0) {
    await prisma.notification.create({
      data: {
        restaurantId: rid,
        type: 'INFO',
        title: 'Welcome',
        body: 'Demo restaurant seeded successfully.',
      },
    });
  }

  // shifts
  const chef = await prisma.user.findFirst({
    where: { restaurantId: rid, role: 'CHEF' },
  });
  if (chef) {
    const start = new Date();
    start.setHours(9, 0, 0, 0);
    const end = new Date();
    end.setHours(17, 0, 0, 0);
    const shiftCount = await prisma.shift.count({
      where: { restaurantId: rid },
    });
    if (shiftCount === 0) {
      await prisma.shift.create({
        data: {
          restaurantId: rid,
          userId: chef.id,
          startTime: start,
          endTime: end,
          status: 'SCHEDULED',
        },
      });
    }
  }

  console.log('Seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
