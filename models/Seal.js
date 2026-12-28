const mongoose = require('mongoose');

const SaleSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
    index: true
  },
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  totalPrice: {
    type: Number,
    required: true
  },
  saleDate: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('Sale', SaleSchema);