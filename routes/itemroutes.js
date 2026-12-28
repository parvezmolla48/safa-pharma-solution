const express = require('express');
const router = express.Router();
const Item = require('../models/item'); // আপনার ফাইল নাম অনুযায়ী ঠিক রাখুন

// Helper: লগইন করা ইউজারের storeId বের করা
const getStoreId = (req) => req.user?.storeId || req.body?.storeId;

// Get all items for the logged-in store
router.get('/', async (req, res) => {
    try {
        const storeId = req.user?.storeId;
        if (!storeId) {
            return res.status(401).json({ message: 'Store ID missing from authenticated user' });
        }

        const items = await Item.find({ storeId }).sort({ createdAt: -1 });
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Add a new item for the logged-in store
router.post('/', async (req, res) => {
    try {
        const storeId = req.user?.storeId;
        if (!storeId) {
            return res.status(401).json({ message: 'Store ID missing from authenticated user' });
        }

        const { name, price, quantity } = req.body;
        if (!name || price === undefined || quantity === undefined) {
            return res.status(400).json({ message: 'name, price, and quantity are required' });
        }

        const numericPrice = Number(price);
        const numericQuantity = Number(quantity);

        if (Number.isNaN(numericPrice) || numericPrice < 0) {
            return res.status(400).json({ message: 'Invalid price' });
        }
        if (!Number.isFinite(numericQuantity) || numericQuantity < 0) {
            return res.status(400).json({ message: 'Invalid quantity' });
        }

        const item = new Item({
            storeId,
            name: String(name).trim(),
            price: numericPrice,
            quantity: numericQuantity
        });

        const newItem = await item.save();
        res.status(201).json(newItem);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Adjust stock (+/-) safely for the logged-in store
router.patch('/:id/adjust-stock', async (req, res) => {
    try {
        const storeId = req.user?.storeId;
        if (!storeId) {
            return res.status(401).json({ message: 'Store ID missing from authenticated user' });
        }

        const delta = Number(req.body.delta); // যেমন +10 বা -8
        if (!Number.isFinite(delta) || delta === 0) {
            return res.status(400).json({ message: 'Valid non-zero delta is required' });
        }

        // নেগেটিভ স্টক আটকাতে চাইলে নিচের শর্তটি কার্যকর থাকবে
        const query = { _id: req.params.id, storeId };
        if (delta < 0) {
            query.quantity = { $gte: Math.abs(delta) };
        }

        const updatedItem = await Item.findOneAndUpdate(
            query,
            { $inc: { quantity: delta } },
            { new: true }
        );

        if (!updatedItem) {
            return res.status(404).json({
                message: 'Item not found in this store or insufficient stock'
            });
        }

        res.json(updatedItem);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
router.delete('/:id', async (req, res) => {
    try {
        const storeId = req.user?.storeId;
        const deletedItem = await Item.findOneAndDelete({ _id: req.params.id, storeId });
        if (!deletedItem) {
            return res.status(404).json({ message: 'আইটেমটি পাওয়া যায়নি।' });
        }
        res.json({ message: 'আইটেমটি সফলভাবে মুছে ফেলা হয়েছে।' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
module.exports = router;