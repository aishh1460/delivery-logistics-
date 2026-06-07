const { Queue } = require('bullmq');
const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');
const IORedis = require('ioredis');

const redisConnection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

const locationQueue = new Queue('location-update', { connection: redisConnection });
const notificationQueue = new Queue('notifications', { connection: redisConnection });

// Bull Board setup
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [
    new BullMQAdapter(locationQueue),
    new BullMQAdapter(notificationQueue),
  ],
  serverAdapter,
});

module.exports = { locationQueue, notificationQueue, serverAdapter, redisConnection };
