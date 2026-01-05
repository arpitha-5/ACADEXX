const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Auth middleware - verifies JWT and attaches user to request
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header("Authorization");
    console.log('auth middleware: Authorization header present:', !!authHeader);
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log('auth middleware: missing or malformed Authorization header');
      return res.status(401).json({ 
        success: false,
        message: "No token provided. Authorization denied." 
      });
    }

    const token = authHeader.replace("Bearer ", "");
    console.log('auth middleware: token (masked):', token ? `${token.substring(0,6)}...` : null);

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token (excluding password)
    const user = await User.findById(decoded.id).select('-passwordHash');
    
    if (!user) {
      console.log('auth middleware: user not found for decoded id', decoded.id);
      return res.status(401).json({ 
        success: false,
        message: "User not found. Authorization denied." 
      });
    }

    // Attach user to request
    req.user = {
      id: user._id,
      email: user.email,
      roles: user.roles,
      name: user.name
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      console.log('auth middleware: JsonWebTokenError -> invalid token');
      return res.status(401).json({ 
        success: false,
        message: "Invalid token. Authorization denied." 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      console.log('auth middleware: TokenExpiredError -> token expired');
      return res.status(401).json({ 
        success: false,
        message: "Token expired. Please login again." 
      });
    }

    res.status(500).json({ 
      success: false,
      message: "Server error in authentication" 
    });
  }
};

module.exports = auth;
