const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting DB seeding...');

  // 1. Clear existing database values
  await prisma.notification.deleteMany();
  await prisma.driverLocation.deleteMany();
  await prisma.orderStatusHistory.deleteMany();
  await prisma.order.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Database cleared.');

  // 2. Create standard password
  const passwordHash = await bcrypt.hash('password123', 12);

  // 3. Create demo users
  const customer = await prisma.user.create({
    data: {
      name: 'Jane Customer',
      email: 'customer@demo.com',
      passwordHash,
      role: 'CUSTOMER',
      phone: '+91 99999 11111',
    },
  });

  const driver1 = await prisma.user.create({
    data: {
      name: 'Ramesh Express',
      email: 'driver@demo.com',
      passwordHash,
      role: 'DRIVER',
      phone: '+91 88888 22222',
    },
  });

  const driver2 = await prisma.user.create({
    data: {
      name: 'Suresh Quick',
      email: 'driver2@demo.com',
      passwordHash,
      role: 'DRIVER',
      phone: '+91 77777 33333',
    },
  });

  const admin = await prisma.user.create({
    data: {
      name: 'Operations Manager',
      email: 'admin@demo.com',
      passwordHash,
      role: 'ADMIN',
      phone: '+91 66666 44444',
    },
  });

  console.log('👥 Created mock users:');
  console.log(`- Customer: ${customer.email} (password123)`);
  console.log(`- Driver 1: ${driver1.email} (password123)`);
  console.log(`- Driver 2: ${driver2.email} (password123)`);
  console.log(`- Admin:    ${admin.email} (password123)`);

  // 4. Create one sample pending order
  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      pickupAddress: 'Indiranagar Metro Station, Bengaluru',
      pickupLat: 12.9783,
      pickupLng: 77.6408,
      deliveryAddress: 'Koromangala Club, Bengaluru',
      deliveryLat: 12.9348,
      deliveryLng: 77.6189,
      description: 'Urgent delivery. Please call when outside.',
      totalAmount: 250,
      status: 'PENDING',
      statusHistory: {
        create: {
          status: 'PENDING',
          note: 'Seed: Order placed initial status',
        },
      },
    },
  });

  console.log(`📦 Seeded sample order: #${order.id.slice(-6).toUpperCase()}`);
  console.log('🌱 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
