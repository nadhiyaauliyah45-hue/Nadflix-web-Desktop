const router = require("express").Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { signToken } = require("../utils/token");
const asyncHandler = require("../utils/asyncHandler");

const ADMIN_ROLES = ["admin", "superadmin"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash pembanding agar waktu respons login sama baik email terdaftar maupun tidak
const DUMMY_HASH = bcrypt.hashSync("nadflix-dummy-password", 10);

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const isString = (value) => typeof value === "string";

// bcrypt hanya memakai 72 byte pertama password
const passwordTooLong = (password) => Buffer.byteLength(password, "utf8") > 72;

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};

    if (![name, email, password].every(isString)) {
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi" });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length > 80) {
      return res.status(400).json({ message: "Nama wajib diisi (maksimal 80 karakter)" });
    }
    if (cleanEmail.length > 254 || !EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ message: "Format email tidak valid" });
    }
    if (password.length < 6 || passwordTooLong(password)) {
      return res.status(400).json({
        message: "Password minimal 6 karakter dan maksimal 72 byte",
      });
    }

    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }

    // Hak admin lewat ADMIN_EMAIL hanya berlaku sekali, untuk membuat admin PERTAMA.
    // Email tidak diverifikasi, jadi setelah ada admin, mendaftar dengan email tersebut
    // tidak lagi memberi hak admin. Admin berikutnya dibuat lewat `npm run make-admin`.
    // Set ADMIN_BOOTSTRAP=false untuk mematikan jalur ini sepenuhnya.
    let role = "user";
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();

    if (
      adminEmail &&
      cleanEmail === adminEmail &&
      process.env.ADMIN_BOOTSTRAP !== "false"
    ) {
      const adminCount = await User.countDocuments({ role: { $in: ADMIN_ROLES } });
      if (adminCount === 0) role = "admin";
    }

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: await bcrypt.hash(password, 10),
      role,
    });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    const invalid = { message: "Email atau password salah" };

    if (!isString(email) || !isString(password)) {
      return res.status(401).json(invalid);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const valid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !valid) {
      return res.status(401).json(invalid);
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

router.get("/me", protect, (req, res) => res.json(publicUser(req.user)));

module.exports = router;
