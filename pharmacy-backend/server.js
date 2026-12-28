const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacyDB';
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// User Schema & Model (For trial calculation)
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
  isSubscribed: { type: Boolean, default: false }
});
const User = mongoose.model('User', userSchema);

// Trial Status Route
app.get('/api/trial-status/:username', async (req, res) => {
  try {
    const { username } = req.params;
    let user = await User.findOne({ username });

    // যদি ইউজার না থাকে, ডামি ইউজার তৈরি করে ১৫ দিনের ট্রায়াল দেওয়া হচ্ছে
    if (!user) {
      user = await User.create({ username, isSubscribed: false });
    }

    if (user.isSubscribed) {
      return res.json({
        accessAllowed: true,
        showAds: false,
        trial: { daysRemaining: 999, code: 'SUBSCRIBED' }
      });
    }

    const registrationDate = new Date(user.createdAt);
    const currentDate = new Date();
    const diffTime = currentDate - registrationDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const maxTrialDays = 15;
    const daysRemaining = Math.max(0, maxTrialDays - diffDays);

    const accessAllowed = daysRemaining > 0;
    const showAds = !accessAllowed;

    res.json({
      accessAllowed,
      showAds,
      trial: {
        daysRemaining,
        code: accessAllowed ? 'TRIAL_ACTIVE' : 'TRIAL_EXPIRED'
      }
    });
  } catch (error) {
    console.error('Error checking trial status:', error);
    res.status(500).json({ error: 'Server error checking trial status' });
  }
});

// Dummy route for payment verification
app.post('/api/verify-payment', async (req, res) => {
  const { username } = req.body;
  try {
    const user = await User.findOneAndUpdate(
      { username },
      { isSubscribed: true },
      { new: true }
    );
    res.json({ ok: true, message: 'Payment verified successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});