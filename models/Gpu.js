const mongoose = require('mongoose');
const gpuSchema = require('./GpuSchema');

module.exports = mongoose.models.Gpu || mongoose.model('Gpu', gpuSchema);
