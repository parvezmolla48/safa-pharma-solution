require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || 'dev-admin-key';

const TRIAL_DAYS = 15;
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
const DB_PATH = path.join(__dirname, 'users-trial.json');

// মিডলওয়্যার
app.use(cors());
app.use(express.json());

// লোকাল JSON ডাটাবেজ হেল্পার
function loadUsersDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = { users: {}, premiumRequests: [] };
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw || '{}');

    // পুরনো { [username]: userRecord } ফরম্যাট থাকলে মাইগ্রেট করুন
    if (!parsed.users && !Array.isArray(parsed.premiumRequests)) {
      return { users: parsed, premiumRequests: [] };
    }

    return {
      users: parsed.users || {},
      premiumRequests: Array.isArray(parsed.premiumRequests) ? parsed.premiumRequests : []
    };
  } catch (err) {
    console.error('DB read error:', err);
    return { users: {}, premiumRequests: [] };
  }
}

function saveUsersDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('DB write error:', err);
  }
}

function requireAdminKey(req, res, next) {
  const providedKey = req.headers['x-admin-key'];
  if (!providedKey || providedKey !== ADMIN_API_KEY) {
    return res.status(401).json({
      ok: false,
      message: 'অ্যাডমিন অনুমোদন প্রয়োজন (x-admin-key)।'
    });
  }
  return next();
}

function evaluateTrialStatus(userRecord) {
  const now = Date.now();
  const createdAt = userRecord.createdAt || now;
  const elapsedMs = now - createdAt;
  const daysElapsed = Math.floor(elapsedMs / (24 * 60 * 60 * 1000));
  const daysRemaining = Math.max(0, TRIAL_DAYS - daysElapsed);

  const isSubscribed =
    userRecord.subscriptionActive === true &&
    (!userRecord.subscriptionExpiresAt || userRecord.subscriptionExpiresAt > now);

  if (isSubscribed) {
    return {
      accessAllowed: true,
      code: 'ACTIVE_SUBSCRIPTION',
      showAds: false,
      daysElapsed,
      daysRemaining,
      trialEndsAt: new Date(createdAt + TRIAL_MS).toISOString()
    };
  }

  if (elapsedMs <= TRIAL_MS) {
    return {
      accessAllowed: true,
      code: 'TRIAL_ACTIVE',
      showAds: false,
      daysElapsed,
      daysRemaining,
      trialEndsAt: new Date(createdAt + TRIAL_MS).toISOString()
    };
  }

  return {
    accessAllowed: false,
    code: 'TRIAL_EXPIRED',
    showAds: true,
    daysElapsed,
    daysRemaining: 0,
    trialEndsAt: new Date(createdAt + TRIAL_MS).toISOString()
  };
}

// হেলথ চেক রাউট
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'Server is running smoothly' });
});

// লগইন এবং ১৫ দিনের ট্রায়াল চেক এন্ডপয়েন্ট
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({
      message: 'ব্যবহারকারী নাম এবং পাসওয়ার্ড দিন।'
    });
  }

  const isDemoUser = username === 'parvez' || username.startsWith('ShopManager_');
  if (!isDemoUser) {
    return res.status(401).json({
      message: 'ভুল ব্যবহারকারী নাম বা পাসওয়ার্ড।'
    });
  }

  const db = loadUsersDb();
  if (!db.users[username]) {
    db.users[username] = {
      username,
      createdAt: Date.now(),
      subscriptionActive: false,
      subscriptionExpiresAt: null,
      payments: []
    };
    saveUsersDb(db);
  }

  const trial = evaluateTrialStatus(db.users[username]);

  return res.status(200).json({
    token: 'demo-local-token',
    user: { username },
    trial,
    accessAllowed: trial.accessAllowed,
    showAds: trial.showAds,
    message: trial.accessAllowed
      ? 'লগইন সফল হয়েছে।'
      : 'আপনার ১৫ দিনের ফ্রি ট্রায়াল শেষ হয়েছে। সাবস্ক্রিপশন না করলে বিজ্ঞাপন দেখানো হবে।'
  });
});

// বর্তমান ইউজারের ট্রায়াল/সাবস্ক্রিপশন স্ট্যাটাস চেক
app.get('/api/trial-status/:username', (req, res) => {
  const { username } = req.params;
  const db = loadUsersDb();
  const userRecord = db.users[username];

  if (!userRecord) {
    return res.status(404).json({
      ok: false,
      message: 'ইউজার পাওয়া যায়নি।'
    });
  }

  const trial = evaluateTrialStatus(userRecord);
  return res.status(200).json({
    ok: true,
    username,
    trial,
    accessAllowed: trial.accessAllowed,
    showAds: trial.showAds
  });
});

// ফ্রন্টএন্ড প্রিমিয়াম রেজিস্ট্রেশন ফর্মের পেমেন্ট রিকোয়েস্ট (pending)
app.post('/api/register-premium', (req, res) => {
  const {
    pharmacy,
    phone,
    email,
    plan = 'monthly',
    paymentMethod,
    senderNumber,
    transactionId
  } = req.body || {};

  if (!pharmacy || !phone || !paymentMethod || !senderNumber || !transactionId) {
    return res.status(400).json({
      ok: false,
      message: 'ফার্মেসির নাম, মোবাইল নম্বর, পেমেন্ট মেথড, সেন্ডার নম্বর এবং TrxID আবশ্যক।'
    });
  }

  const normalizedTrx = String(transactionId).trim().toUpperCase();
  const db = loadUsersDb();

  const duplicate = db.premiumRequests.find(
    (item) => String(item.transactionId || '').toUpperCase() === normalizedTrx
  );
  if (duplicate) {
    return res.status(409).json({
      ok: false,
      message: 'এই Transaction ID ইতিমধ্যে জমা দেওয়া হয়েছে।',
      status: duplicate.status
    });
  }

  const newRequest = {
    id: `REQ-${Date.now()}`,
    pharmacy: String(pharmacy).trim(),
    phone: String(phone).trim(),
    email: email ? String(email).trim() : '',
    plan: plan === 'yearly' ? 'yearly' : 'monthly',
    paymentMethod: String(paymentMethod).trim().toLowerCase(),
    senderNumber: String(senderNumber).trim(),
    transactionId: normalizedTrx,
    status: 'pending',
    createdAt: new Date().toISOString(),
    reviewedAt: null
  };

  db.premiumRequests.unshift(newRequest);
  saveUsersDb(db);

  return res.status(201).json({
    ok: true,
    message: 'প্রিমিয়াম আবেদন রিসিভ হয়েছে (Pending)। অ্যাডমিন ভেরিফিকেশনের পর অ্যাক্সেস সক্রিয় হবে।',
    request: newRequest
  });
});

// অ্যাডমিন: পেন্ডিং বা সব প্রিমিয়াম রিকোয়েস্ট দেখা
app.get('/api/admin/requests', requireAdminKey, (req, res) => {
  const { status } = req.query;
  const db = loadUsersDb();
  const list = status
    ? db.premiumRequests.filter((r) => r.status === status)
    : db.premiumRequests;

  return res.status(200).json({
    ok: true,
    count: list.length,
    data: list
  });
});

// অ্যাডমিন: পেমেন্ট অনুমোদন করে ইউজারের সাবস্ক্রিপশন অ্যাক্টিভ করা
app.post('/api/admin/approve-payment', requireAdminKey, (req, res) => {
  const { requestId, transactionId, username } = req.body || {};
  const db = loadUsersDb();

  const reqIndex = db.premiumRequests.findIndex((r) =>
    requestId
      ? r.id === requestId
      : transactionId && r.transactionId === String(transactionId).trim().toUpperCase()
  );

  if (reqIndex === -1) {
    return res.status(404).json({ ok: false, message: 'রিকোয়েস্ট পাওয়া যায়নি।' });
  }

  const targetReq = db.premiumRequests[reqIndex];
  const targetUser = (username || targetReq.phone || '').trim();
  const durationDays = targetReq.plan === 'yearly' ? 365 : 30;
  const now = Date.now();
  const expiresAt = now + durationDays * 24 * 60 * 60 * 1000;

  if (!db.users[targetUser]) {
    db.users[targetUser] = {
      username: targetUser,
      createdAt: now,
      subscriptionActive: false,
      subscriptionExpiresAt: null,
      payments: []
    };
  }

  db.users[targetUser].subscriptionActive = true;
  db.users[targetUser].subscriptionExpiresAt = expiresAt;
  db.users[targetUser].payments.push({
    requestId: targetReq.id,
    trxId: targetReq.transactionId,
    method: targetReq.paymentMethod,
    senderNumber: targetReq.senderNumber,
    plan: targetReq.plan,
    approvedAt: new Date(now).toISOString()
  });

  db.premiumRequests[reqIndex] = {
    ...targetReq,
    status: 'approved',
    assignedUsername: targetUser,
    reviewedAt: new Date(now).toISOString()
  };

  saveUsersDb(db);

  return res.status(200).json({
    ok: true,
    message: 'পেমেন্ট অনুমোদিত হয়েছে এবং সাবস্ক্রিপশন সক্রিয় করা হয়েছে।',
    request: db.premiumRequests[reqIndex],
    subscriptionExpiresAt: new Date(expiresAt).toISOString()
  });
});

// অ্যাডমিন: পেমেন্ট রিজেক্ট করা
app.post('/api/admin/reject-payment', requireAdminKey, (req, res) => {
  const { requestId, reason } = req.body || {};
  const db = loadUsersDb();

  const reqIndex = db.premiumRequests.findIndex((r) => r.id === requestId);
  if (reqIndex === -1) {
    return res.status(404).json({ ok: false, message: 'রিকোয়েস্ট পাওয়া যায়নি।' });
  }

  db.premiumRequests[reqIndex] = {
    ...db.premiumRequests[reqIndex],
    status: 'rejected',
    rejectReason: reason || 'Invalid transaction',
    reviewedAt: new Date().toISOString()
  };

  saveUsersDb(db);

  return res.status(200).json({
    ok: true,
    message: 'রিকোয়েস্ট বাতিল করা হয়েছে।',
    request: db.premiumRequests[reqIndex]
  });
});

// পেমেন্ট ভেরিফিকেশন এবং ৩০ দিনের সাবস্ক্রিপশন অ্যাক্টিভেশন
app.post('/api/verify-payment', (req, res) => {
  const { username, trxId, method, amount } = req.body || {};

  if (!username || !trxId) {
    return res.status(400).json({
      ok: false,
      error: 'username এবং trxId আবশ্যক'
    });
  }

  const db = loadUsersDb();
  if (!db.users[username]) {
    db.users[username] = {
      username,
      createdAt: Date.now(),
      subscriptionActive: false,
      subscriptionExpiresAt: null,
      payments: []
    };
  }

  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  db.users[username].subscriptionActive = true;
  db.users[username].subscriptionExpiresAt = now + thirtyDaysMs;
  db.users[username].payments.push({
    trxId,
    method: method || 'unknown',
    amount: amount || null,
    verifiedAt: new Date(now).toISOString()
  });

  saveUsersDb(db);

  return res.status(200).json({
    ok: true,
    verified: true,
    username,
    trxId,
    method: method || 'unknown',
    amount: amount || null,
    subscriptionExpiresAt: new Date(db.users[username].subscriptionExpiresAt).toISOString(),
    showAds: false
  });
});

// প্রোডাকশনের জন্য বিল্ড ফাইল পরিবেশন (Express 5 Compatible)
if (process.env.NODE_ENV === 'production') {
  const buildPath = path.join(__dirname, 'client', 'build');
  app.use(express.static(buildPath));
  app.use((req, res) => {
    res.sendFile(path.join(buildPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});