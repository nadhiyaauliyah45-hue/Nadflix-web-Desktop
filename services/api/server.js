const env = require("./config/env");
const app = require("./app");
const connectDB = require("./config/db");

if (!process.env.JWT_SECRET) {
  console.error(
    "JWT_SECRET belum diisi di services/api/.env. Variabel terbaca:",
    env.keysFound.join(", ") || "(tidak ada)"
  );
  process.exit(1);
}

env.warnWeakSecrets();

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log("API on :" + PORT));
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
