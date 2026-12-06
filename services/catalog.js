const mongoose = require('mongoose');
const Gpu = require('../models/Gpu');
const { data } = require('../data');

async function getCardBySlug(slug) {
  if (mongoose.connection.readyState === 1) {
    return Gpu.findOne({ slug }).lean();
  }

  return data.find((card) => card.slug === slug) || null;
}

module.exports = { getCardBySlug };
