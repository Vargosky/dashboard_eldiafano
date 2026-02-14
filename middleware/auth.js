// middleware/auth.js

function requireAuth(req, res, next) {
    if (!req.session.userId) {
      return res.redirect('/login');
    }
    next();
  }
  
  function requireAdmin(req, res, next) {
    if (!req.session.userId || req.session.userRol !== 'admin') {
      return res.status(403).send('Acceso denegado');
    }
    next();
  }
  
  module.exports = { requireAuth, requireAdmin };