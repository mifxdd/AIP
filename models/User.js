const crypto = require('crypto');
const { promisify } = require('util');
const mongoose = require('mongoose');

const scrypt = promisify(crypto.scrypt);
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3,
    maxlength: 32,
    match: /^[\p{L}0-9_-]+$/u
  },
  hashedPassword: { type: String, required: true, select: false },
  salt: { type: String, required: true, select: false },
  created: { type: Date, default: Date.now }
}, {
  collection: 'users',
  toJSON: {
    transform(_doc, result) {
      delete result.hashedPassword;
      delete result.salt;
      delete result.__v;
      return result;
    }
  }
});

userSchema.methods.setPassword = async function setPassword(password) {
  this.salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, this.salt, 64);
  this.hashedPassword = hash.toString('hex');
};

userSchema.methods.checkPassword = async function checkPassword(password) {
  if (!this.salt || !this.hashedPassword) return false;
  const storedHash = Buffer.from(this.hashedPassword, 'hex');
  const candidateHash = await scrypt(password, this.salt, storedHash.length);
  return storedHash.length === candidateHash.length && crypto.timingSafeEqual(storedHash, candidateHash);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
