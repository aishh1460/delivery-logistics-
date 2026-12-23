require('dotenv').config({ path: '../.env' });

const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const { PrismaClient } = require('@prisma/client');
const { io: socketClient } = require('socket.io-client');

const prisma = new PrismaClient();

// Connect to Redis
const redisConnection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

// Connect to the backend Socket.io server as a privileged internal client
const backendSocket = socketClient(
  process.env.BACKEND_URL || 'http://localhost:4000',
  { auth: { internal: true } }
);

backendSocket.on('connect', () => console.log('[Worker] Connected to backend Socket.io'));
backendSocket.on('connect_error', (e) => console.warn('[Worker] Socket connect error:', e.message));

/**
 * Haversine formula — distance between two lat/lng points in meters
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Location Update Worker ──────────────────────────────────
const locationWorker = new Worker(
  'location-update',
  async (job) => {
    const { driverId, driverName, lat, lng, heading, speed, orderId } = job.data;

    // 1. Upsert driver location in DB
    await prisma.driverLocation.upsert({
      where: { driverId },
      update: { lat, lng, heading, speed, updatedAt: new Date() },
      create: { driverId, lat, lng, heading, speed },
    });

    // 2. Emit live location to order room via backend socket
    if (orderId) {
      backendSocket.emit('EMIT_TO_ORDER', {
        orderId,
        event: 'DRIVER_LOCATION_UPDATE',
        data: { driverId, driverName, lat, lng, heading, speed, timestamp: Date.now() },
      });

      // 3. Also emit to admin fleet map
      backendSocket.emit('EMIT_TO_ADMIN', {
        event: 'DRIVER_LOCATION_UPDATE',
        data: { driverId, driverName, lat, lng, orderId, timestamp: Date.now() },
      });

      // 4. Geofence check — auto-deliver if within radius of destination
      const geofenceRadius = parseInt(process.env.DELIVERY_GEOFENCE_RADIUS || '50');
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true, deliveryLat: true, deliveryLng: true, customerId: true },
      });

      if (order && order.status === 'IN_TRANSIT') {
        const dist = haversineDistance(lat, lng, order.deliveryLat, order.deliveryLng);
        if (dist <= geofenceRadius) {
          console.log(`[Worker] Geofence triggered for order ${orderId} (${dist.toFixed(1)}m)`);

          await prisma.order.update({
            where: { id: orderId },
            data: {
              status: 'DELIVERED',
              deliveredAt: new Date(),
              statusHistory: {
                create: { status: 'DELIVERED', note: 'Auto-delivered via geofence' },
              },
            },
          });

          await prisma.notification.create({
            data: {
              userId: order.customerId,
              orderId,
              type: 'DELIVERED',
              message: '🎉 Your order has been delivered!',
            },
          });

          backendSocket.emit('EMIT_TO_ORDER', {
            orderId,
            event: 'ORDER_STATUS_UPDATE',
            data: { orderId, status: 'DELIVERED', timestamp: Date.now() },
          });
        }
      }
    }
  },
  {
    connection: redisConnection,
    concurrency: 10,
    limiter: { max: 100, duration: 1000 }, // 100 jobs/sec max
  }
);

locationWorker.on('completed', (job) => {
  console.log(`[Worker] Location job ${job.id} completed for driver ${job.data.driverId}`);
});

locationWorker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job.id} failed:`, err.message);
});

console.log('🔄 BullMQ Location Worker running...');

// Graceful shutdown
process.on('SIGTERM', async () => {
  await locationWorker.close();
  await prisma.$disconnect();
  process.exit(0);
});
