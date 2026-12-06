module.exports = function checkAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  const requestedPath = req.originalUrl || '/';
  return res.redirect(303, `/logreg?next=${encodeURIComponent(requestedPath)}`);
};
