import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveBuildConfig } from "../scripts/lib.mjs";
import { buildManifest, safeName } from "../scripts/make-latest-json.mjs";

const build = (apiUrl, env = {}) => resolveBuildConfig({ mode: "build", apiUrl, env });

test("build production menolak URL kosong, placeholder, dan non-HTTPS", () => {
  assert.throws(() => build(""), /belum diisi/);
  assert.throws(() => build("https://GANTI-DENGAN-ALAMAT-SERVER-KAMU"), /placeholder/);
  assert.throws(() => build("http://api.foo.dev"), /HTTPS/);
  assert.throws(() => build("bukan url"), /tidak valid/);
});

test("build production menerima https dan memasukkan origin ke CSP (tanpa localhost)", () => {
  const result = build("https://api.foo.dev/api");
  assert.equal(result.apiOrigin, "https://api.foo.dev");
  assert.match(result.csp, /connect-src 'self' ipc: http:\/\/ipc\.localhost https:\/\/api\.foo\.dev$/);
  assert.doesNotMatch(result.csp, /localhost:5000/);
  assert.equal(result.updaterEnabled, false);
  assert.equal(result.tauriConfig.bundle, undefined);
});

test("dev mengizinkan backend lokal dan tidak mewajibkan HTTPS", () => {
  const result = resolveBuildConfig({ mode: "dev", apiUrl: "http://localhost:5000", env: {} });
  assert.match(result.csp, /http:\/\/localhost:5000/);
});

test("updater aktif hanya bila kunci privat, kunci publik, dan endpoint lengkap", () => {
  const env = {
    TAURI_SIGNING_PRIVATE_KEY: "PRIVAT",
    TAURI_UPDATER_PUBKEY: "PUBLIK",
    GITHUB_REPOSITORY: "owner/repo",
  };
  const result = build("https://api.foo.dev", env);
  assert.equal(result.updaterEnabled, true);
  assert.equal(result.tauriConfig.bundle.createUpdaterArtifacts, true);
  assert.deepEqual(result.tauriConfig.plugins.updater.endpoints, [
    "https://github.com/owner/repo/releases/latest/download/latest.json",
  ]);
  // kunci privat tidak boleh bocor ke konfigurasi
  assert.doesNotMatch(JSON.stringify(result.tauriConfig), /PRIVAT/);

  assert.throws(() => build("https://api.foo.dev", { TAURI_SIGNING_PRIVATE_KEY: "PRIVAT" }), /Lengkapi/);
  assert.throws(
    () => build("https://api.foo.dev", { ...env, TAURI_UPDATER_ENDPOINT: "http://x.dev/latest.json" }),
    /HTTPS/
  );
});

test("latest.json: nama aman, URL release, tanda tangan terbaca; gagal tanpa .sig", () => {
  assert.equal(safeName("NADFLIX Desktop_1.0.0_x64-setup.exe"), "NADFLIX-Desktop_1.0.0_x64-setup.exe");

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nadflix-"));
  const bundle = path.join(tmp, "bundle");
  fs.mkdirSync(path.join(bundle, "nsis"), { recursive: true });
  fs.mkdirSync(path.join(bundle, "msi"), { recursive: true });
  const exe = path.join(bundle, "nsis", "NADFLIX Desktop_1.0.0_x64-setup.exe");
  fs.writeFileSync(exe, "exe");

  assert.throws(
    () => buildManifest({ bundleDir: bundle, outDir: path.join(tmp, "out"), repo: "o/r", tag: "v1.0.0", version: "1.0.0" }),
    /\.sig/
  );

  fs.writeFileSync(`${exe}.sig`, "SIGNATURE\n");
  fs.writeFileSync(path.join(bundle, "msi", "NADFLIX Desktop_1.0.0_x64_en-US.msi"), "msi");

  const { manifest, files } = buildManifest({
    bundleDir: bundle, outDir: path.join(tmp, "out"), repo: "o/r", tag: "v1.0.0", version: "1.0.0", notes: "uji",
  });

  const platform = manifest.platforms["windows-x86_64"];
  assert.equal(platform.signature, "SIGNATURE");
  assert.equal(platform.url, "https://github.com/o/r/releases/download/v1.0.0/NADFLIX-Desktop_1.0.0_x64-setup.exe");
  assert.ok(files.some((f) => f.endsWith("latest.json")));
  assert.ok(files.some((f) => f.endsWith(".msi")));
  assert.ok(fs.existsSync(path.join(tmp, "out", "NADFLIX-Desktop_1.0.0_x64-setup.exe")));
});
