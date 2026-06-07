const router = require('express').Router();
const prisma = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { emitToOrder, emitToDriver, emitToAdmin } = require('../lib/socket');

// Helper: create notification
async function createNotification(userId, orderId, type, message) {
  await prisma.notification.create({ data: { userId, orderId, type, message } });
}

// POST /api/orders — Customer places new order
router.post('/', authenticate, authorize('CUSTOMER'), async (req, res) => {
  const {
    pickupAddress, deliveryAddress,
    pickupLat, pickupLng, deliveryLat, deliveryLng,
    description, totalAmount,
  } = req.body;

  if (!pickupAddress || !deliveryAddress || pickupLat == null || pickupLng == null
    || deliveryLat == null || deliveryLng == null) {
    return res.status(400).json({ error: 'All address and coordinate fields are required' });
  }

  const order = await prisma.order.create({
    data: {
      customerId: req.user.id,
      pickupAddress, deliveryAddress,
      pickupLat: parseFloat(pickupLat), pickupLng: parseFloat(pickupLng),
      deliveryLat: parseFloat(deliveryLat), deliveryLng: parseFloat(deliveryLng),
      description, totalAmount: totalAmount ? parseFloat(totalAmount) : null,
      statusHistory: { create: { status: 'PENDING', note: 'Order placed' } },
    },
    include: { statusHistory: true },
  });

  await createNotification(req.user.id, order.id, 'ORDER_PLACED',
    `Your order #${order.id.slice(-6).toUpperCase()} has been placed and is awaiting a driver.`);
  emitToAdmin('NEW_ORDER', order);

  res.status(201).json(order);
});

// GET /api/orders/customer/me — Customer order history
router.get('/customer/me', authenticate, authorize('CUSTOMER'), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { customerId: req.user.id },
    include: {
      driver: { select: { id: true, name: true, phone: true } },
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

// GET /api/orders/:id — Get single order (all roles)
router.get('/:id', authenticate, async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      driver: { select: { id: true, name: true, phone: true } },
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });

  // Customers can only see their own orders
  if (req.user.role === 'CUSTOMER' && order.customerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  res.json(order);
});

// PATCH /api/orders/:id/status — Driver or Admin updates status
router.patch('/:id/status', authenticate, authorize('DRIVER', 'ADMIN'), async (req, res) => {
  const { status, note } = req.body;
  const validStatuses = ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Valid: ${validStatuses.join(', ')}` });
  }

  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ error: 'Order not found' });

  // Driver can only update their own assigned orders
  if (req.user.role === 'DRIVER' && order.driverId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: not your order' });
  }

  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      status,
      deliveredAt: status === 'DELIVERED' ? new Date() : undefined,
      statusHistory: { create: { status, note: note || undefined } },
    },
    include: {
      statusHistory: { orderBy: { changedAt: 'asc' } },
      driver: { select: { id: true, name: true } },
    },
  });

  // Notify customer
  const messages = {
    ACCEPTED: 'A driver has accepted your order.',
    PICKED_UP: 'Your order has been picked up.',
    IN_TRANSIT: 'Your order is on its way!',
    DELIVERED: 'Your order has been delivered. Enjoy!',
    CANCELLED: 'Your order was cancelled.',
  };
  await createNotification(order.customerId, order.id, 'STATUS_UPDATE', messages[status]);

  // Broadcast via Socket.io
  emitToOrder(order.id, 'ORDER_STATUS_UPDATE', {
    orderId: order.id,
    status,
    statusHistory: updated.statusHistory,
    timestamp: new Date().toISOString(),
  });

  res.json(updated);
});

// POST /api/orders/:id/assign — Admin assigns driver
router.post('/:id/assign', authenticate, authorize('ADMIN'), async (req, res) => {
  const { driverId } = req.body;
  if (!driverId) return res.status(400).json({ error: 'driverId is required' });

  const driver = await prisma.user.findFirst({
    where: { id: driverId, role: 'DRIVER' },
  });
  if (!driver) return res.status(404).json({ error: 'Driver not found' });

  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      driverId,
      status: 'ACCEPTED',
      statusHistory: {
        create: { status: 'ACCEPTED', note: `Assigned to driver: ${driver.name}` },
      },
    },
    include: {
      customer: { select: { id: true, name: true } },
      driver: { select: { id: true, name: true, phone: true } },
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
  });

  await createNotification(order.customerId, order.id, 'DRIVER_ASSIGNED',
    `Driver ${driver.name} has been assigned to your order.`);
  emitToOrder(order.id, 'ORDER_STATUS_UPDATE', { orderId: order.id, status: 'ACCEPTED', order });
  emitToDriver(driverId, 'NEW_ASSIGNMENT', order);
  emitToAdmin('ORDER_ASSIGNED', { orderId: order.id, driverId });

  res.json(order);
});

module.exports = router;
