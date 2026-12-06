const mongoose = require('mongoose');
const Gpu = require('../models/Gpu');
const { data } = require('../data');

// When MongoDB is unavailable, the seeded read-only catalog keeps the teaching app usable.
async function getCards(filters = {}) {
  const query = {};
  if (filters.brand && filters.brand !== 'all') query.brand = filters.brand;
  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&');
    query.$or = [
      { name: new RegExp(escaped, 'i') },
      { brand: new RegExp(escaped, 'i') },
      { series: new RegExp(escaped, 'i') }
    ];
  }

  if (mongoose.connection.readyState === 1) {
    return Gpu.find(query).sort({ price: 1 }).lean();
  }

  return data.filter((card) => {
    const brandMatches = !query.brand || card.brand === query.brand;
    const searchMatches = !filters.search || `${card.name} ${card.brand} ${card.series}`.toLowerCase().includes(filters.search.toLowerCase());
    return brandMatches && searchMatches;
  }).slice().sort((a, b) => a.price - b.price);
}

async function getCardBySlug(slug) {
  if (mongoose.connection.readyState === 1) return Gpu.findOne({ slug }).lean();
  return data.find((card) => card.slug === slug) || null;
}

module.exports = { getCards, getCardBySlug };
