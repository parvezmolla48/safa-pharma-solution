const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const router = express.Router();
const Item = require('../models/item');
const Sale = require('../models/sale');

// অটোমেটিক ইউনিক pharmacyId / storeId তৈরি করার হেল্পার
function generatePharmacyId() {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `PHM-${Date.now()}-${suffix}`;
}

router.post('/', async (req, res) => {
    const session = await mongoose.startSession();
    let transactionStarted = false;

    try {
        const { itemId, quantity, totalPrice, pharmacyId: bodyPharmacyId } = req.body;

        // ইউজার বা বডি থেকে storeId/pharmacyId নিবে; না থাকলে অটো তৈরি করবে
        const resolvedPharmacyId =
            req.user?.pharmacyId ||
            bodyPharmacyId ||
            req.user?.storeId ||
            req.body?.storeId ||
            generatePharmacyId();

        const storeId = req.user?.storeId || req.body?.storeId || resolvedPharmacyId;
        const qty = Number(quantity);

        if (!itemId || !Number.isFinite(qty) || qty <= 0) {
            return res.status(400).json({ message: 'Valid itemId and positive quantity are required' });
        }

        session.startTransaction();
        transactionStarted = true;

        // প্রথমে নির্দিষ্ট storeId দিয়ে আইটেম খুঁজবে; না পেলে শুধু _id দিয়ে চেক করবে (প্রথমবার ট্রায়াল/মাইগ্রেশনের জন্য)
        let item = await Item.findOneAndUpdate(
            { _id: itemId, storeId, quantity: { $gte: qty } },
            { $inc: { quantity: -qty } },
            { session, new: true }
        );

        if (!item && !req.body?.storeId && !req.user?.storeId) {
            item = await Item.findOneAndUpdate(
                { _id: itemId, quantity: { $gte: qty } },
                {
                    $inc: { quantity: -qty },
                    $setOnInsert: { storeId: resolvedPharmacyId }
                },
                { session, new: true }
            );
        }

        if (!item) {
            throw new Error('Insufficient stock or item not found');
        }

        const computedTotal =
            totalPrice !== undefined && totalPrice !== null
                ? Number(totalPrice)
                : Number(item.price || 0) * qty;

        const [sale] = await Sale.create(
            [
                {
                    storeId,
                    pharmacyId: resolvedPharmacyId,
                    itemId,
                    quantity: qty,
                    totalPrice: computedTotal,
                    soldBy: req.user?._id || req.user?.id || null
                }
            ],
            { session }
        );

        await session.commitTransaction();
        transactionStarted = false;

        return res.status(201).json({
            sale,
            pharmacyId: resolvedPharmacyId,
            remainingQuantity: item.quantity
        });
    } catch (err) {
        if (transactionStarted) {
            try {
                await session.abortTransaction();
            } catch (_) {}
        }
        return res.status(400).json({ message: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;