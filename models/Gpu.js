const mongoose = require('mongoose');

const gpuSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  name: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  series: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  memory: { type: Number, required: true, min: 1 },
  memoryType: { type: String, required: true },
  memoryBus: { type: Number, required: true, min: 1 },
  boostClock: { type: Number, required: true, min: 1 },
  power: { type: Number, required: true, min: 1 },
  interface: { type: String, required: true },
  description: { type: String, required: true },
  tag: { type: String, default: 'Видеокарта' },
  accent: { type: String, default: 'blue' },
  image: { type: String, required: true },
  highlights: { type: [String], default: [] }
}, { timestamps: true, collection: 'cards' });

gpuSchema.index({ brand: 1, price: 1 });

module.exports = mongoose.models.Gpu || mongoose.model('Gpu', gpuSchema);
