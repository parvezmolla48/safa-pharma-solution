// POST /api/auth/trial-login
app.post('/api/auth/trial-login', async (req, res) => {
  const { username } = req.body;
  const normalizedKey = String(username || '').trim().toLowerCase();

  // DB বা Supabase-এ users টেবিল থেকে খুঁজুন
  let user = await db.users.findByKey(normalizedKey);

  if (!user) {
    // প্রথমবার এলে ১৫ দিনের ট্রায়াল শুরু করুন
    const now = new Date();
    const trialEndDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    user = await db.users.create({
      key: normalizedKey,
      isPaid: false,
      trialStartDate: now.toISOString(),
      trialEndDate: trialEndDate.toISOString(),
    });
  }

  // একই key দিয়ে আবার এলে পুরোনো trialEndDate-ই ফেরত যাবে (নতুন ১৫ দিন পাবে না)
  return res.json({
    user: {
      username: user.key,
      isPaid: user.isPaid,
      trialEndDate: user.trialEndDate,
    },
  });
});