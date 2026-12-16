// Menyiapkan berkas rilis untuk GitHub Releases + manifest pembaruan Tauri (latest.json).
// Dijalankan setelah build dengan kunci penandatangan (ada berkas .sig di folder bundle).
//
// Pemakaian:
//   node scripts/make-latest-json.mjs --repo OWNER/REPO --tag v1.0.0 [--out release] [--notes "..."]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Nama berkas aman untuk URL (GitHub mengubah spasi pada nama aset)
export const safeName = (name) => name.replace(/\s+/g, "-");

export function buildManifest({ bundleDir, outDir, repo, tag, version, notes = "" }) {
  const find = (dir, ext) => {
    const folder = path.join(bundleDir, dir);
    if (!fs.existsSync(folder)) return null;
    const file = fs.readdirSync(folder).find((f) => f.endsWith(ext));
    return file ? path.join(folder, file) : null;
  };

  const nsis = find("nsis", "-setup.exe");
  const nsisSig = nsis && fs.existsSync(`${nsis}.sig`) ? `${nsis}.sig` : null;

  if (!nsis || !nsisSig) {
    throw new Error(
      "Installer NSIS atau berkas .sig tidak ditemukan. Build harus dijalankan dengan " +
        "TAURI_SIGNING_PRIVATE_KEY agar berkas tanda tangan dibuat."
    );
  }

  fs.mkdirSync(outDir, { recursive: true });

  const copied = [];
  const copy = (file) => {
    const target = path.join(outDir, safeName(path.basename(file)));
    fs.copyFileSync(file, target);
    copied.push(target);
    return path.basename(target);
  };

  const exeName = copy(nsis);
  copy(nsisSig);

  const msi = find("msi", ".msi");
  if (msi) {
    copy(msi);
    if (fs.existsSync(`${msi}.sig`)) copy(`${msi}.sig`);
  }

  const base = `https://github.com/${repo}/releases/download/${tag}`;
  const manifest = {
    version,
    notes,
    pub_date: new Date().toISOString(),
    platforms: {
      "windows-x86_64": {
        signature: fs.readFileSync(nsisSig, "utf8").trim(),
        url: `${base}/${exeName}`,
      },
    },
  };

  const manifestPath = path.join(outDir, "latest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  copied.push(manifestPath);

  return { manifest, files: copied };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const arg = (name) => {
    const index = process.argv.indexOf(`--${name}`);
    return index > -1 ? process.argv[index + 1] : undefined;
  };

  const repo = arg("repo") || process.env.GITHUB_REPOSITORY;
  const tag = arg("tag");
  if (!repo || !tag) {
    console.error("Wajib: --repo OWNER/REPO --tag vX.Y.Z");
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(path.join(root, "src-tauri/tauri.conf.json"), "utf8"));
  if (tag.replace(/^v/, "") !== config.version) {
    console.error(`Tag ${tag} tidak sama dengan versi aplikasi (${config.version}). Jalankan: npm run version:set -- ${tag.replace(/^v/, "")}`);
    process.exit(1);
  }

  try {
    const { files } = buildManifest({
      bundleDir: path.join(root, "src-tauri/target/release/bundle"),
      outDir: path.resolve(arg("out") || "release"),
      repo,
      tag,
      version: config.version,
      notes: arg("notes") || "",
    });
    console.log("Berkas rilis:\n" + files.map((f) => ` - ${f}`).join("\n"));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
