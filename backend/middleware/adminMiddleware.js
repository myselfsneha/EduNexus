
const adminMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  const role =
    typeof req.user.role === "string"
      ? req.user.role.trim().toLowerCase()
      : "";

  if (role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Administrator privileges required.",
    });
  }

  return next();
};

module.exports = adminMiddleware;