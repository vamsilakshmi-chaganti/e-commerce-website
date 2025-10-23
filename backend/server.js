const express = require('express');
const app = express();
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

app.use(express.json());
app.use(helmet());
app.use(cors());

// Basic rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use(limiter);

const port = process.env.PORT || 3001;

// Disable mongoose buffering so commands fail fast when MongoDB is unreachable
try {
  // Previously we disabled mongoose buffering for dev fallback. Restoring default behavior.
} catch (e) {
  // if something odd happens, log minimally and continue
  console.error('Unexpected error during server init:', e && e.message);
}

// If running behind a proxy (Heroku, nginx, etc.), trust the proxy for protocol/ip
if (process.env.TRUST_PROXY === 'true' || process.env.NODE_ENV === 'production') {
  app.set('trust proxy', true);
}

// Simple in-memory alerting for repeated 426/429 responses
const alertCounts = {}; // key -> { count, firstTs }
const ALERT_WINDOW_MS = parseInt(process.env.ALERT_WINDOW_MS || '60000'); // 1 min
const ALERT_THRESHOLD = parseInt(process.env.ALERT_THRESHOLD || '5');
const ALERT_WEBHOOK = process.env.ALERT_WEBHOOK || null;

function recordAlert(key) {
  const now = Date.now();
  if (!alertCounts[key]) alertCounts[key] = { count: 0, firstTs: now };
  const rec = alertCounts[key];
  if (now - rec.firstTs > ALERT_WINDOW_MS) {
    rec.count = 1;
    rec.firstTs = now;
  } else {
    rec.count += 1;
  }

  if (rec.count >= ALERT_THRESHOLD) {
    // trigger webhook if configured
    if (ALERT_WEBHOOK) {
      // fire and forget
      const payload = JSON.stringify({ key, count: rec.count, windowMs: ALERT_WINDOW_MS, ts: new Date().toISOString() });
      try {
        const https = require('https');
        const url = require('url');
        const u = url.parse(ALERT_WEBHOOK);
        const opts = { method: 'POST', hostname: u.hostname, path: u.path, port: u.port || 443, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };
        const req = https.request(opts);
        req.on('error', (e) => console.error('Alert webhook error', e.message));
        req.write(payload);
        req.end();
      } catch (e) {
        console.error('Failed to send alert webhook:', e.message);
      }
    }
    // reset count to avoid repeated alerts
    rec.count = 0;
    rec.firstTs = now;
  }
}

// middleware to watch responses and record 426/429
app.use((req, res, next) => {
  const origSend = res.send;
  res.send = function (body) {
    try {
      if (res.statusCode === 426 || res.statusCode === 429) {
        // key by ip+path
        const ip = req.ip || req.connection.remoteAddress || 'unknown';
        const key = `${ip}:${req.path}:${res.statusCode}`;
        recordAlert(key);
      }
    } catch (e) {
      // swallow
    }
    return origSend.call(this, body);
  };
  next();
});

// ENV validation: fail fast with helpful messages
function validateEnv() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('\nERROR: MONGODB_URI is not set.\n\nPlease create a `.env` in the `backend/` folder (copy `.env.example`) or set the env var and restart.');
    process.exit(1);
  }

  // Basic checks for common unsafe values
  const insecurePatterns = ['<password>', 'password', 'changeme', 'Lakshitha2021'];
  const lower = uri.toLowerCase();
  for (const p of insecurePatterns) {
    if (lower.includes(p.toLowerCase())) {
      console.error(`\nERROR: MONGODB_URI appears to contain an insecure placeholder or known-exposed value ("${p}").\nPlease rotate credentials and update your .env with a strong password.\n`);
      process.exit(1);
    }
  }
}

validateEnv();

mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Simple auth middleware (placeholder)
function requireAuth(req, res, next) {
  // For demo: check for a header 'x-api-key' matching ENV var
  const apiKey = req.header('x-api-key');
  if (process.env.API_KEY && apiKey === process.env.API_KEY) return next();
  // otherwise allow read-only GETs, block write operations
  if (req.method === 'GET') return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

// Strict API key middleware for admin endpoints (no GET fallback)
function requireApiKey(req, res, next) {
  const apiKey = req.header('x-api-key');
  if (!process.env.API_KEY) {
    console.error('API_KEY is not set in environment; admin endpoints are disabled.');
    return res.status(503).json({ error: 'Server not configured for admin checks' });
  }
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized - invalid API key' });
  }
  return next();
}

// Production-only HTTPS requirement middleware
function requireHttps(req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    // Heroku or proxies may set x-forwarded-proto
    const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http');
    if (proto !== 'https') {
      return res.status(426).json({ error: 'Please use HTTPS for admin endpoints' });
    }
  }
  next();
}

// Rate limiter specifically for admin endpoints
const adminLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 requests per windowMs
  message: { error: 'Too many requests to admin endpoint, please wait and retry' },
});

// Basic health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// DB connectivity check - lightweight ping
app.get('/api/db-check', requireHttps, adminLimiter, requireApiKey, async (req, res) => {
  try {
    const admin = mongoose.connection.db.admin();
    const result = await admin.ping();
    return res.json({ db: 'ok', ping: result });
  } catch (err) {
    console.error('DB check failed:', err);
    return res.status(500).json({ db: 'error', error: err.message });
  }
});

// Mount routes (apply auth middleware)
const productRoutes = require('./routes/productRoutes');
app.use('/api/products', requireAuth, productRoutes);
const orderRoutes = require('./routes/orderRoutes');
app.use('/api/orders', orderRoutes);
const paymentRoutes = require('./routes/paymentRoutes');
app.use('/api/payments', paymentRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});