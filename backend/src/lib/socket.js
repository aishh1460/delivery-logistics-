const { Server } = require('socket.io');

let io;

/**
 * Initialize Socket.io with HTTP server
 * @param {import('http').Server} httpServer
 */
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Customer / admin subscribes to a specific order's live feed
    socket.on('JOIN_ORDER_ROOM', (orderId) => {
      socket.join(`order:${orderId}`);
      console.log(`[Socket.io] Socket ${socket.id} joined order:${orderId}`);
    });

    socket.on('LEAVE_ORDER_ROOM', (orderId) => {
      socket.leave(`order:${orderId}`);
    });

    // Admin subscribes to all fleet events
    socket.on('JOIN_ADMIN_ROOM', () => {
      socket.join('admin');
      console.log(`[Socket.io] Admin socket ${socket.id} joined admin room`);
    });

    // Driver subscribes to their own channel for new assignments
    socket.on('JOIN_DRIVER_ROOM', (driverId) => {
      socket.join(`driver:${driverId}`);
      console.log(`[Socket.io] Driver ${driverId} joined their room`);
    });

    // Internal worker events — BullMQ worker connects and emits these
    socket.on('EMIT_TO_ORDER', ({ orderId, event, data }) => {
      io.to(`order:${orderId}`).emit(event, data);
      io.to('admin').emit(event, { orderId, ...data });
    });

    socket.on('EMIT_TO_ADMIN', ({ event, data }) => {
      io.to('admin').emit(event, data);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

/**
 * Emit driver location update to the order's room and admin room
 */
function emitToOrder(orderId, event, data) {
  if (!io) return;
  io.to(`order:${orderId}`).emit(event, data);
  io.to('admin').emit(event, { orderId, ...data });
}

/**
 * Emit to a specific driver's room
 */
function emitToDriver(driverId, event, data) {
  if (!io) return;
  io.to(`driver:${driverId}`).emit(event, data);
}

/**
 * Emit to admin room only
 */
function emitToAdmin(event, data) {
  if (!io) return;
  io.to('admin').emit(event, data);
}

/**
 * Broadcast to all connected clients (for system-wide events)
 */
function broadcast(event, data) {
  if (!io) return;
  io.emit(event, data);
}

module.exports = { initSocket, emitToOrder, emitToDriver, emitToAdmin, broadcast };
