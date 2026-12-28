-const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Item = require('../models/item');
const Sale = require('../models/sale');

router.post('/', async (req, res) => {
    const session = await mongoose.startSession();
    let transactionStarted = false;

    try {
        const { itemId, quantity, totalPrice } = req.body;
        const storeId = req.user?.storeId || req.body?.storeId;
        const qty = Number(quantity);

        if (!storeId) {
            return res.status(400).json({ message: 'storeId is required' });
        }
        if (!itemId || !Number.isFinite(qty) || qty <= 0) {
            return res.status(400).json({ message: 'Valid itemId and positive quantity are required' });
        }

        session.startTransaction();
        transactionStarted = true;

        const item = await Item.findOneAndUpdate(
            { _id: itemId, storeId, quantity: { $gte: qty } },
            { $inc: { quantity: -qty } },
            { session, new: true }
        );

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
                    itemId,
                    quantity: qty,
                    totalPrice: computedTotal,
                    soldBy: req.user?._id || req.user?.id
                }
            ],
            { session }
        );

        await session.commitTransaction();
        transactionStarted = false;

        return res.status(201).json({
            sale,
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