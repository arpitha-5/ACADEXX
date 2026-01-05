module.exports = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user || !req.user.roles) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!req.user.roles.includes(requiredRole)) return res.status(403).json({ success: false, message: 'Access denied' });
    next();
  };
};
module.exports = (allowedRoles = []) => (req, res, next) => {
  if (!req.user || !req.user.roles) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  const has = req.user.roles.some(r => allowedRoles.includes(r));
  if (!has) return res.status(403).json({ success: false, message: 'Forbidden: role not allowed' });
  next();
};
const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "User not authenticated" });
      }

      const userRoles = req.user.roles || [];
      
      // Check if user has any of the allowed roles
      const hasRequiredRole = allowedRoles.some((role) => 
        userRoles.includes(role)
      );

      if (!hasRequiredRole) {
        return res.status(403).json({ 
          message: "Access denied: Insufficient permissions",
          requiredRoles: allowedRoles,
          userRoles: userRoles
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ message: "Authorization error" });
    }
  };
};

module.exports = roleMiddleware;
