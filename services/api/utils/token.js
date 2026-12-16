const jwt = require("jsonwebtoken");

// Algoritma dikunci ke HS256 saat menandatangani dan memverifikasi (mencegah downgrade algoritma).
const ALGORITHM = "HS256";

exports.signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

exports.verifyToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
