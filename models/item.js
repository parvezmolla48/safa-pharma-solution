const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store', // বা 'User', আপনার স্টোর/ইউজার মডেলের নাম অনুযায়ী
        required: true,
        index: true
    },
    name: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    quantity: {
        type: Number,
        required: true
    }
}, { timestamps: true });

// একই দোকানের ভেতরে দ্রুত খোঁজার জন্য কম্পাউন্ড ইনডেক্স
ItemSchema.index({ storeId: 1, name: 1 });

module.exports = mongoose.model('Item', ItemSchema);