const router = require('express').Router();
const prisma = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { locationQueue } = require('../lib/queue');

// GET /api/drivers — List available drivers (Admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  const drivers = await prisma.user.findMany({
    where: { role: 'DRIVER' },
    select: {
      id: true, name: true, email: true, phone: true,
      driverLocation: true,
      ordersAsDriver: {
        where: { status: { in: ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'] } },
        select: { id: true, status: true, deliveryAddress: true },
      },
    },
  });
  res.json(drivers);
});

// GET /api/drivers/active-orders — Driver sees their current active order
router.get('/active-orders', authenticate, authorize('DRIVER'), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: {
      driverId: req.user.id,
      status: { in: ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'] },
    },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

// POST /api/drivers/location — Driver pushes GPS location → BullMQ
router.post('/location', authenticate, authorize('DRIVER'), async (req, res) => {
  const { lat, lng, heading, speed, orderId } = req.body;
  if (lat == null || lng == null) {
    return res.status(400).json({ error: 'lat and lng are required' });
  }

  await locationQueue.add('location-update', {
    driverId: req.user.id,
    driverName: req.user.name,
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    heading: heading ? parseFloat(heading) : null,
    speed: speed ? parseFloat(speed) : null,
    orderId: orderId || null,
    timestamp: Date.now(),
  }, {
    removeOnComplete: 100,
    removeOnFail: 50,
  });

  res.json({ queued: true });
});

// GET /api/drivers/:id/location — Get current driver location
router.get('/:id/location', authenticate, async (req, res) => {
  const location = await prisma.driverLocation.findUnique({
    where: { driverId: req.params.id },
  });
  if (!location) return res.status(404).json({ error: 'Location not available' });
  res.json(location);
});

module.exports = router;
