# Qissa Arabic Restaurant – QR Digital Menu Platform

A production-grade, QR-based digital restaurant menu and discovery platform for **Qissa Arabic Restaurant**. Designed for mobile-first in-restaurant dining, featuring an AI Food Assistant chatbot with image-first recommendations, table-specific QR routing, and an authenticated management dashboard.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS
- **Icons:** Lucide React
- **Animation:** Framer Motion
- **Maps:** Leaflet + React Leaflet
- **Real-time:** Socket.IO
- **HTTP Client:** Fetch API
- **State:** React Context API (MenuContext)
- **Backend Runtime:** Node.js, Express
- **Database:** MongoDB (Mongoose)
- **Authentication:** JWT middleware, bcrypt password hashing
- **File Upload:** Cloudinary / local storage fallback
- **Styling:** Tailwind CSS (dark gold theme for customer, espresso brown/ivory for admin)

---

## Project Structure

```
Qissa_Arabic_Restraurant_QR_Digital_Menu-main/
├── admin/          # Admin Management Portal
├── backend/        # Shared Backend API
├── customer/       # Customer Digital Menu
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://cluster.mongodb.net/qissa` |
| `JWT_SECRET` | JWT signing secret | `your_jwt_secret_key` |
| `VITE_PUBLIC_MENU_URL` | Customer menu public URL | `https://qissa-arabic-restaurant.vercel.app` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `1234567890` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |

### Customer (`customer/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |

### Admin (`admin/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |

---

## How to Run

### Option 1: Development Mode (Three Separate Terminals)

Open three terminal windows and run each application independently:

#### Terminal 1 – Backend API
```bash
cd backend
npm run dev
```
The backend will start on **`http://localhost:5000`**.

#### Terminal 2 – Customer Digital Menu
```bash
cd customer
npm run dev
```
The customer menu will start on **`http://localhost:3000`**.

#### Terminal 3 – Admin Management Portal
```bash
cd admin
npm run dev
```
The admin portal will start on **`http://localhost:4000`**.

---

## Default Admin Credentials

For first-time login to the admin portal:

| Field | Value |
|---|---|
| Email | `admin@qissa.com` |
| Password | `password123` |

---

## Features

### Customer Digital Menu
- **QR Digital Menu:** Scan table QR codes to access the menu instantly on any mobile device
- **AI Food Assistant:** Intelligent chatbot with image-first recommendations, dish pairing, and voice support
- **Today's Specials:** Featured dishes with custom badges and promotional pricing
- **Popular Dishes:** Guest favourites carousel with left/right navigation arrows
- **Category Carousel:** Auto-scroll, drag/swipe category navigation with fade edges
- **Food Filters:** Dynamic ALL | VEG | NON-VEG filtering
- **Instant Search:** Real-time dish, category, and ingredient keyword lookup
- **Food Detail Modal:** Bottom sheet with multiple image gallery, description, ingredients, and allergen warnings
- **Wishlist:** Save favourite dishes with heart toggle
- **Hero Carousel:** Five-image crossfade carousel with Ken Burns slow-zoom and 4-second autoplay
- **Story Section:** Restaurant ambience showcase
- **Table Banner:** Table-specific welcome message from QR code scan
- **Interactive Map:** Leaflet map with gold location pin and "Get directions" popup
- **Bottom Navigation:** Mobile-optimized navigation bar

### Admin Management Portal
- **Dashboard:** Real-time KPI counters and activity monitoring
- **Menu Management:** Add, edit, delete dishes; toggle availability; manage pricing options and photographs
- **Category Management:** Create, reorder, and safely delete menu categories
- **Table & QR Management:** Add tables, generate unique tokens, preview and print QR codes
- **Today's Specials Scheduler:** Feature dishes with custom badges and promotional pricing
- **Restaurant Settings:** Manage branding, announcement banner, and chatbot settings
- **Activity History:** Audit log of all administrative actions with export (CSV/PDF)
- **AI Assistant Analytics:** Conversation analytics with IST timezone support
- **Responsive Design:** Mobile-friendly drawer navigation and stacked card tables

### Shared Backend
- **RESTful API:** Public and admin API routes with JWT authentication
- **Real-time Events:** Socket.IO for live menu updates and availability changes
- **Database:** MongoDB with Mongoose models and seed data
- **File Upload:** Cloudinary integration with local storage fallback
