import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import { connectDatabase } from './config/db.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { getJob360Status } from './integrations/job360/job360Client.js';
import { syncJob360Candidates } from './integrations/job360/job360SyncService.js';

import authRoutes from './routes/authRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';
import shortlistRoutes from './routes/shortlistRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import plansRoutes from './routes/plansRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import job360Routes from './routes/job360Routes.js';
import chatRoutes from './routes/chatRoutes.js';

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.emit('lwd:connected', { job360: getJob360Status() });
});

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
  res.json({
    service: 'LWD Backend API',
    status: 'ok',
    database: 'lwd_database',
    job360: getJob360Status(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/shortlists', shortlistRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/integrations/job360', job360Routes);
app.use('/api/chat', chatRoutes);

app.use((err, req, res, _next) => {
  console.error('[LWD API Error]', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDatabase();

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[LWD Server] Port ${PORT} is already in use. An LWD backend instance (or another process) is already running on http://localhost:${PORT}.`
      );
      process.exit(1);
    }
    throw err;
  });

  server.listen(PORT, () => {
    console.log(`[LWD Server] Listening on http://localhost:${PORT}`);
  });

  const intervalMs = Number(process.env.JOB360_SYNC_INTERVAL_MS) || 900000;
  let syncing = false;
  const runSync = async () => {
    if (syncing) return;
    syncing = true;
    try {
      const { log } = await syncJob360Candidates(null, 'Scheduled Job360 Sync');
      io.emit('job360:sync_completed', log);
    } catch (err) {
      console.error('[LWD Scheduled Sync Error]', err.message);
    } finally {
      syncing = false;
    }
  };
  runSync();
  setInterval(runSync, intervalMs);
}

start().catch((err) => {
  console.error('[LWD Startup Failed]', err);
  process.exit(1);
});
