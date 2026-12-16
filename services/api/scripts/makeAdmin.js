// Mengatur role pengguna yang sudah terdaftar (admin pertama atau tambahan).
// Pemakaian: npm run make-admin -- email@domain.com [admin|superadmin|user]
// Dijalankan oleh orang yang memegang akses database (MONGO_URI), bukan lewat API.
require("../config/env");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const [emailArg, roleArg = "admin"] = process.argv.slice(2);
const email = (emailArg || "").trim().toLowerCase();

if (!email || !["admin", "superadmin", "user"].includes(roleArg)) {
  console.error("Pemakaian: npm run make-admin -- email@domain.com [admin|superadmin|user]");
  process.exit(1);
}

(async () => {
  await connectDB();
  const user = await User.findOneAndUpdate({ email }, { role: roleArg }, { new: true });

  if (!user) {
    console.error(`Pengguna ${email} tidak ditemukan. Daftar dulu lewat aplikasi.`);
    process.exitCode = 1;
  } else {
    console.log(`Role ${user.email} sekarang: ${user.role}`);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
