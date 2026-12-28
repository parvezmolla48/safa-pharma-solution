const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth'); // JWT/Session middleware

router.put('/change-password', authMiddleware, async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const { currentPassword, newPassword } = req.body;

  if (!userId || !currentPassword || !newPassword) {
    return res.status(400).json({ message: 'সবগুলো তথ্য প্রদান করুন।' });
  }

  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ message: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ message: 'নতুন পাসওয়ার্ড পুরনো পাসওয়ার্ড থেকে আলাদা হতে হবে।' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'ব্যবহারকারী পাওয়া যায়নি।' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return res.json({ message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ message: 'সার্ভার সমস্যা, পুনরায় চেষ্টা করুন।' });
  }
});

module.exports = router;