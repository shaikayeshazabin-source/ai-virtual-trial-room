# AI Virtual Trial Room — Node.js, Express & MongoDB Backend

MVC REST API backend built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, **bcryptjs**, **Zod**, **Multer**, and **Sharp**.

## Directory Structure

```
backend/
├── config/
│   ├── db.js                 # MongoDB Mongoose connection
│   └── env.js                # Environment variable configuration
├── controllers/              # MVC route handlers (auth, user, product, measurement, tryon, size, wishlist, order, admin)
├── models/                   # Mongoose schemas (User, Product, Measurement, TryOnSession, Wishlist, Order, UploadedImage)
├── routes/                   # Express REST routers mounted under /api
├── middleware/               # JWT auth, admin RBAC, Zod validation, Multer/Sharp image validation, global error handler
├── services/                 # Business logic (JWT, sizing engine, outfit pairing, Sharp CV try-on, silhouette scan, order pricing)
├── utils/                    # ApiError, asyncHandler, Zod validators, seedData
├── tests/                    # Automated verification tests
├── server.js                 # Express app entrypoint
└── .env.example
```

## Setup & Run Instructions

### 1. Start MongoDB
Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `.env` for MongoDB Atlas).

### 2. Configure Environment Variables
```powershell
cd backend
copy .env.example .env
npm install
```

### 3. Seed Sample Data
```powershell
npm run seed
```
Demo accounts:
- **Member:** `aria.vance@atelier.ai` / `Fashion2026!`
- **Admin:** `admin@atelier.ai` / `Admin2026!`

### 4. Start the Server
```powershell
npm run dev
```
Server runs on `http://localhost:5000` (`GET /health`).

### 5. Run Automated Tests
```powershell
npm test
```

## REST API Endpoints Summary
- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `GET /me`
- **User & Images (`/api/users`)**: `GET /profile`, `PUT /profile`, `POST /change-password`, `POST /images`, `GET /images`, `DELETE /images/:id`
- **Products (`/api/products`)**: `GET /`, `GET /:id`, `POST /` (Admin), `PUT /:id` (Admin), `DELETE /:id` (Admin)
- **Measurements (`/api/measurements`)**: `GET /`, `PUT /`, `POST /scan-photo`
- **Virtual Try-On (`/api/try-on`)**: `POST /`, `GET /history`, `DELETE /:id`
- **Size & Outfit AI (`/api/size-recommendation`)**: `POST /`, `GET /:productId`, `POST /outfits`
- **Wishlist (`/api/wishlist`)**: `GET /`, `POST /toggle`, `DELETE /:productId`
- **Orders (`/api/orders`)**: `POST /`, `GET /my-orders`, `GET /:id`, `PATCH /:id/cancel`
- **Admin (`/api/admin`)**: `GET /analytics`, `GET /users`, `PATCH /users/:id`, `GET /orders`, `PATCH /orders/:id/status`
