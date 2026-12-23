# 🚚 Delivery Logistics System

A real-time delivery management and tracking platform that manages orders from placement to final delivery. Customers can create and track orders, drivers can manage assigned deliveries and share live location, while administrators monitor orders and the delivery fleet.

Inspired by delivery workflows used by platforms such as Zomato and Uber.

## ✨ Features

### Customer
- Register and log in
- Create delivery orders with pickup and destination addresses and map coordinates
- View orders and their delivery progress
- Track assigned drivers live on a map
- Receive order-related notifications

### Driver
- View assigned deliveries
- Update delivery status through the delivery workflow
- Share live GPS location, heading, and speed
- View delivery information in the driver dashboard

### Admin
- Admin dashboard for delivery operations
- View and manage orders
- Assign drivers to orders
- Monitor driver locations on a fleet map
- Access background job queue monitoring

### Real-time and background processing
- Live events through Socket.IO
- Redis-backed background processing with BullMQ
- Persist driver location updates
- Geofence-based automatic delivery confirmation when an in-transit driver reaches the configured destination radius
- Notification records for order events

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, App Router |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Maps | Google Maps JavaScript API |
| Real-time communication | Socket.IO |
| Queue / background jobs | BullMQ |
| Queue storage | Redis |
| Authentication | JWT, bcrypt |
| UI notifications | react-hot-toast |
| Infrastructure | Docker Compose |

## 🏗️ Project Structure

```text
delivery-logistics/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   └── src/
│       ├── config/       # Database configuration
│       ├── lib/          # Queue and Socket.IO setup
│       ├── middleware/   # Authentication middleware
│       ├── routes/       # Auth, orders, drivers, admin, notifications
│       └── index.js      # Express server
├── worker/
│   └── index.js          # BullMQ location update worker
├── frontend/
│   ├── app/              # Next.js pages and dashboards
│   ├── components/       # Maps, status timeline, assignment modal, etc.
│   ├── context/          # Auth and notification contexts
│   └── lib/              # API and Socket.IO clients
├── docker-compose.yml    # PostgreSQL and Redis services
├── .env.example
└── package.json          # Workspace scripts
```

## ⚙️ Prerequisites

Install the following before running the project:

- Node.js (LTS recommended)
- npm
- Docker Desktop / Docker Engine
- Google Maps API key with the required Maps JavaScript API enabled

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd delivery-logistics
```

### 2. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

On Windows Command Prompt:

```cmd
copy .env.example .env
```

Update `.env` with your local configuration and Google Maps API key.

Example variables:

```env
DATABASE_URL="postgresql://delivery_user:delivery_pass@localhost:5432/delivery_db"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="replace-this-with-a-secure-secret"
JWT_EXPIRES_IN="7d"
PORT=4000
CLIENT_ORIGIN="http://localhost:3000"
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
DELIVERY_GEOFENCE_RADIUS=50
```

**Security:** Do not commit your real `.env` file or production secrets. Use a strong JWT secret outside local development.

### 3. Start PostgreSQL and Redis

```bash
docker compose up -d
```

This starts PostgreSQL on port `5432` and Redis on port `6379`.

### 4. Install dependencies

From the repository root:

```bash
npm install
```

### 5. Generate Prisma Client and run database migrations

```bash
npm run db:generate
npm run db:migrate
```

If your Prisma seed is configured and you want to load sample data, run:

```bash
cd backend
npx prisma db seed
cd ..
```

### 6. Run the application

Start the backend, worker, and frontend together from the root:

```bash
npm run dev
```

Default local URLs:

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000 |
| Backend health check | http://localhost:4000/health |
| Bull Board queue dashboard | http://localhost:4000/admin/queues |

## 🔄 Delivery Workflow

```text
Customer places order
        ↓
Order created (PENDING)
        ↓
Admin assigns a driver
        ↓
Driver accepts and picks up order
        ↓
Order moves to IN_TRANSIT
        ↓
Driver location updates are queued in Redis/BullMQ
        ↓
Worker saves location and broadcasts live updates via Socket.IO
        ↓
Customer and Admin see driver location on map
        ↓
Geofence detects arrival near destination
        ↓
Order marked DELIVERED + customer notification
```

Order statuses supported by the database:

`PENDING` → `ACCEPTED` → `PICKED_UP` → `IN_TRANSIT` → `DELIVERED`

Orders may also be `CANCELLED`.

## 🗃️ Main Database Models

- **User** — customer, driver, and admin accounts
- **Order** — pickup/delivery addresses, coordinates, assigned driver, status, and order details
- **OrderStatusHistory** — status change history and notes
- **DriverLocation** — latest driver coordinates, heading, speed, and update time
- **Notification** — user notifications linked to orders

## 🔌 Backend API Areas

The Express server mounts API routes under:

- `/api/auth` — authentication
- `/api/orders` — order operations and status tracking
- `/api/drivers` — driver operations and location updates
- `/api/admin` — administrative operations
- `/api/notifications` — notifications

A health endpoint is available at `GET /health`. Refer to the route files for the exact endpoints, request bodies, and authorization requirements.

## 🧠 Planned AI Enhancements

The project concept includes possible AI-assisted features such as:

- Route optimization
- ETA prediction
- Delivery demand forecasting

These are future enhancements and should not be considered implemented unless added to the codebase.

