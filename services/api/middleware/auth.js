const { verifyToken } = require("../utils/token");
const User = require("../models/User");

// Memverifikasi token JWT dan memuat pengguna (beserta role TERBARU dari database) ke req.user.
// Role tidak dipercaya dari token, sehingga pencabutan hak admin langsung berlaku.
exports.protect = async (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (!/^Bearer$/i.test(scheme) || !token) throw new Error("Token tidak ada");

    const { id } = verifyToken(token);

    req.user = await User.findById(id).select("-password");
    if (!req.user) throw new Error("User tidak ditemukan");

    next();
  } catch {
    res.status(401).json({ message: "Silakan login terlebih dahulu" });
  }
};

// Membatasi rute untuk peran admin atau superadmin
exports.admin = (req, res, next) => {
  const isAdmin = ["admin", "superadmin"].includes(req.user?.role);

  if (!isAdmin) {
    return res.status(403).json({ message: "Khusus admin" });
  }

  next();
};
