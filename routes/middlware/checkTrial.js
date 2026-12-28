const User = require('../models/User');

const checkSubscriptionAccess = async (req, res, next) => {
  try {
    const userId = req.body?.userId || req.params?.userId || req.user?.id;
    if (!userId) {
      return res.status(400).json({
        status: false,
        code: 'USER_ID_MISSING',
        message: 'User ID missing for subscription check.'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: false,
        code: 'USER_NOT_FOUND',
        message: 'User not found.'
      });
    }

    // ঐচ্ছিক: সাবস্ক্রিপশনের মেয়াদ শেষ হওয়ার তারিখ থাকলে সেটাও যাচাই করুন
    const isSubscriptionActive =
      Boolean(user.isSubscribed) &&
      (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) > new Date());

    if (!isSubscriptionActive) {
      req.subscriptionInfo = {
        isSubscribed: false,
        requiresPayment: true
      };

      return res.status(403).json({
        status: false,
        code: 'SUBSCRIPTION_REQUIRED',
        requiresPayment: true,
        paymentMethods: ['bkash', 'nagad', 'rocket', 'card'],
        message: 'Premium subscription required. Please complete payment to access this feature.'
      });
    }

    req.subscriptionInfo = {
      isSubscribed: true,
      expiresAt: user.subscriptionExpiresAt || null
    };

    return next();
  } catch (error) {
    console.error('Subscription middleware error:', error);
    return res.status(500).json({
      status: false,
      code: 'SERVER_ERROR',
      message: 'Server error during subscription verification.'
    });
  }
};

module.exports = checkSubscriptionAccess;