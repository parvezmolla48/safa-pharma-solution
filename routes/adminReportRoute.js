const express = require('express');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid'); // ১. UUID ইমপোর্ট করুন
const router = express.Router();
const Sale = require('../models/sale');

router.get('/sales-summary', async (req, res) => {
    try {
        const storeId = req.user?.storeId;

        // উদাহরণস্বরূপ একটি নতুন আইডি তৈরি করার প্রয়োজন হলে:
        const newPharmacyId = uuidv4(); 

        const summary = await Sale.aggregate([
            { $match: { storeId: new mongoose.Types.ObjectId(storeId) } },
            {
                $group: {
                    _id: {
                        day: { $dateToString: { format: "%Y-%m-%d", date: "$saleDate" } },
                        month: { $dateToString: { format: "%Y-%m", date: "$saleDate" } },
                        year: { $dateToString: { format: "%Y", date: "$saleDate" } }
                    },
                    dailyTotal: {
                        $sum: {
                            $cond: [
                                { $eq: [{ $dateToString: { format: "%Y-%m-%d", date: "$saleDate" } }, { $dateToString: { format: "%Y-%m-%d", date: new Date() } }] },
                                "$totalPrice",
                                0
                            ]
                        }
                    },
                    overallTotal: { $sum: "$totalPrice" },
                    totalQuantity: { $sum: "$quantity" }
                }
            },
            { $sort: { "_id.year": -1, "_id.month": -1, "_id.day": -1 } }
        ]);

        res.json(summary);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;