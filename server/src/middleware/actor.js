/** Identifies who is making the request. In prod this comes from SSO; here it is a header. */
module.exports = function actor(req, _res, next) {
  req.actor = req.get('x-actor') || 'anonymous';
  next();
};
