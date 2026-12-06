const User = require('../models/User');

module.exports = async function createUser(req, res, next) {
  res.locals.user = null;
  if (!req.session.userId) return next();

  try {
    const user = await User.findById(req.session.userId).select('username created');
    if (user) {
      res.locals.user = user;
    } else {
      req.session.userId = null;
    }
    return next();
  } catch (error) {
    return next(error);
  }
};
