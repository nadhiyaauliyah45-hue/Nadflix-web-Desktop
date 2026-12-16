// Menyiapkan app Express dengan model User/Movie palsu di memori (tanpa MongoDB),
// sehingga logika route, middleware, dan keamanan bisa diuji cepat dan deterministik.
const path = require("path");

const root = path.join(__dirname, "..");

const stub = (relativePath, exports) => {
  const resolved = require.resolve(path.join(root, relativePath));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
};

exports.createTestApp = (env = {}) => {
  Object.assign(process.env, {
    JWT_SECRET: "rahasia-uji-yang-cukup-panjang-untuk-hs256-0123456789",
    ADMIN_EMAIL: "owner@nadflix.test",
    ...env,
  });

  const db = { users: [], lastFilter: null, lastCreated: null, seq: 0 };

  stub("models/User.js", {
    async findOne({ email }) {
      return db.users.find((u) => u.email === email) || null;
    },
    async countDocuments(filter) {
      const roles = filter?.role?.$in;
      return db.users.filter((u) => !roles || roles.includes(u.role)).length;
    },
    async create(data) {
      const user = { _id: `u${++db.seq}`, ...data };
      db.users.push(user);
      return user;
    },
    findById(id) {
      return {
        select: async () => {
          const user = db.users.find((u) => u._id === id);
          if (!user) return null;
          const { password, ...rest } = user;
          return rest;
        },
      };
    },
  });

  stub("models/Movie.js", {
    find(filter) {
      db.lastFilter = filter;
      const chain = { select: () => chain, sort: () => chain, skip: () => chain, limit: async () => [] };
      return chain;
    },
    async countDocuments() {
      return 0;
    },
    async distinct() {
      return [];
    },
    async findById(id) {
      return id === "exists" ? { _id: id, title: "Ada" } : null;
    },
    async create(data) {
      db.lastCreated = data;
      return { _id: "m1", ...data };
    },
    async findByIdAndUpdate(id, data) {
      return id === "exists" ? { _id: id, ...data } : null;
    },
    async findByIdAndDelete(id) {
      return id === "exists" ? { _id: id } : null;
    },
  });

  const app = require(path.join(root, "app"));
  return { app, db };
};

// Menjalankan app di port acak dan mengembalikan helper fetch JSON
exports.startServer = async (app) => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, url, { body, token, headers = {} } = {}) => {
    const res = await fetch(base + url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let json = null;
    try {
      json = await res.clone().json();
    } catch {
      /* tanpa body JSON */
    }
    return { status: res.status, json, headers: res.headers };
  };

  return { call, close: () => new Promise((r) => server.close(r)) };
};
