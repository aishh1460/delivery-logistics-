const router = require('express').Router();
const prisma = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

// All admin routes require authentication + ADMIN role
router.use(authenticate, authorize('ADMIN'));

// GET /api/admin/stats — KPIs
router.get('/stats', async (req, res) => {
  const [
    totalOrders,
    activeDeliveries,
    delivered,
    pending,
    totalDrivers,
    activeDrivers,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'] } } }),
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.user.count({ where: { role: 'DRIVER' } }),
    prisma.driverLocation.count(),
  ]);

  // Average delivery time (only for delivered orders with timestamps)
  const deliveredOrders = await prisma.order.findMany({
    where: { status: 'DELIVERED', deliveredAt: { not: null } },
    select: { createdAt: true, deliveredAt: true },
  });

  let avgDeliveryMinutes = 0;
  if (deliveredOrders.length > 0) {
    const totalMs = deliveredOrders.reduce((sum, o) =>
      sum + (o.deliveredAt - o.createdAt), 0);
    avgDeliveryMinutes = Math.round(totalMs / deliveredOrders.length / 60000);
  }

  res.json({
    totalOrders, activeDeliveries, delivered, pending,
    totalDrivers, activeDrivers, avgDeliveryMinutes,
  });
});

// GET /api/admin/orders — All orders with filters
router.get('/orders', async (req, res) => {
  const { status, driverId, customerId, page = 1, limit = 20 } = req.query;
  const where = {};
  if (status) where.status = status;
  if (driverId) where.driverId = driverId;
  if (customerId) where.customerId = customerId;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        driver: { select: { id: true, name: true, phone: true } },
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ orders, total, page: parseInt(page), limit: parseInt(limit) });
});

// GET /api/admin/drivers — All drivers + location
router.get('/drivers', async (req, res) => {
  const drivers = await prisma.user.findMany({
    where: { role: 'DRIVER' },
    select: {
      id: true, name: true, email: true, phone: true,
      driverLocation: true,
      ordersAsDriver: {
        where: { status: { in: ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'] } },
        select: { id: true, status: true, deliveryAddress: true, pickupAddress: true },
      },
    },
    orderBy: { name: 'asc' },
  });
  res.json(drivers);
});

// GET /api/admin/customers — All customers
router.get('/customers', async (req, res) => {
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    select: {
      id: true, name: true, email: true, phone: true, createdAt: true,
      _count: { select: { ordersAsCustomer: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(customers);
});

module.exports = router;
