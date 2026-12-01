import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

import { ENV } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './socket/socketHandler.js';
import { errorHandler, notFound } from './middleware/error.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

// 1. Security Headers (allow cross-origin API calls)
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    crossOriginOpenerPolicy: false,
  })
);

// 2. CORS - Allow customer and admin frontends with credentials
const corsOptions = {
  origin: [ENV.CLIENT_CUSTOMER_URL, ENV.CLIENT_ADMIN_URL],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'x-table-session',
    'X-Table-Session',
    'x-table-number',
    'X-Table-Number',
    'Origin',
  ],
  exposedHeaders: ['x-table-session', 'X-Table-Session'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// 3. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 4. Static uploads directory with database image fallback
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/uploads/:filename', async (req, res, next) => {
  try {
    const { filename } = req.params;
    const { UploadedImage } = await import('./models/UploadedImage.js');
    
    // Look up in MongoDB Atlas by exact filename or common format variants
    let imageDoc = await UploadedImage.findOne({ filename });
    if (!imageDoc && filename.includes('.')) {
      const base = filename.substring(0, filename.lastIndexOf('.'));
      imageDoc = await UploadedImage.findOne({
        filename: { $regex: new RegExp(`^${base}\\.`, 'i') },
      });
    }

    if (imageDoc && imageDoc.data) {
      // Opportunistically cache to local disk
      try {
        const localPath = path.join(__dirname, '../uploads', filename);
        fs.promises.writeFile(localPath, imageDoc.data).catch(() => {});
      } catch (_) {}

      res.setHeader('Content-Type', imageDoc.mimeType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(imageDoc.data);
    }

    // High quality culinary fallback if an asset was deleted or never uploaded
    return res.redirect(302, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80');
  } catch (err) {
    next(err);
  }
});

// 5. Socket.IO Setup
const io = new Server(server, {
  cors: {
    origin: [ENV.CLIENT_CUSTOMER_URL, ENV.CLIENT_ADMIN_URL],
    methods: ['GET', 'POST'],
  },
});
initSocket(io);

// 6. Health Check
let dbStatus = 'disconnected';
let dbConnected = false;

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'Qissa Arabic Restaurant Backend',
    version: '1.0.0',
    mongodb: dbStatus,
  });
});

// 7. API Routes
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);

// Base route handlers for route prefixes (avoid 404 on /api/public and /api/admin)
app.get('/api/public', (req, res) => {
  res.json({
    success: true,
    message: 'Public API base',
    endpoints: [
      'GET /api/public/restaurant',
      'GET /api/public/tables/:qrToken',
      'GET /api/public/categories',
      'GET /api/public/menu',
      'GET /api/public/menu/:itemId',
      'GET /api/public/menu/:itemId/related',
      'GET /api/public/menu/:itemId/ratings',
      'POST /api/public/menu/:itemId/ratings',
      'GET /api/public/specials',
      'GET /api/public/popular',
      'POST /api/public/assistant/message',
      'POST /api/public/assistant/reset',
      'POST /api/public/interactions',
      'POST /api/public/feedback',
    ],
  });
});

app.get('/api/admin', (req, res) => {
  res.json({
    success: true,
    message: 'Admin API base',
    endpoints: [
      'POST /api/admin/auth/login',
      'POST /api/admin/auth/logout',
      'GET /api/admin/auth/me',
      'GET /api/admin/dashboard',
      'GET /api/admin/categories',
      'POST /api/admin/categories',
      'PUT /api/admin/categories/:id',
      'DELETE /api/admin/categories/:id',
      'GET /api/admin/menu',
      'POST /api/admin/menu',
      'PUT /api/admin/menu/:id',
      'DELETE /api/admin/menu/:id',
      'GET /api/admin/tables',
      'POST /api/admin/tables',
      'PUT /api/admin/tables/:id',
      'DELETE /api/admin/tables/:id',
      'GET /api/admin/specials',
      'POST /api/admin/specials',
      'PUT /api/admin/specials/:id',
      'DELETE /api/admin/specials/:id',
      'GET /api/admin/settings',
      'PUT /api/admin/settings',
      'GET /api/admin/feedback',
      'GET /api/admin/activity',
      'GET /api/admin/ratings',
    ],
  });
});

// 8. Root route
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Qissa Arabic Restaurant API' });
});

// 9. Error Handling
app.use(notFound);
app.use(errorHandler);

// 9. Start Server
const startServer = async () => {
  try {
    const dbConn = await connectDB();
    dbConnected = !!dbConn;
    dbStatus = dbConnected ? 'connected' : 'disconnected';
    
    if (dbConn) {
      await seedDatabaseIfEmpty();
      console.log(`[MongoDB] Database ready - full functionality enabled`);
    } else {
      console.warn(`[MongoDB] No database connection - running in degraded mode`);
      console.warn(`[MongoDB] API endpoints will return empty results or errors`);
    }

    server.listen(ENV.PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🚀 QISSA RESTAURANT BACKEND RUNNING ON 0.0.0.0:${ENV.PORT}`);
      console.log(`📍 Public APIs: http://localhost:${ENV.PORT}/api/public`);
      console.log(`🔐 Admin APIs:  http://localhost:${ENV.PORT}/api/admin`);
      console.log(`⚡ Socket.IO initialized for real-time menu updates`);
      console.log(`=======================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
