import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Film, Globe, Languages } from "lucide-react";
import { api, img } from "@nadflix/shared";
import { useApp } from "../context/AppContext";

const FEATURES = [
  [Film, "login.f1"],
  [Globe, "login.f2"],
  [Languages, "login.f3"],
];

export default function Login() {
  const { auth, t, user, ready, lang, setLang } = useApp();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [posters, setPosters] = useState([]);

  // Poster untuk latar belakang (opsional, abaikan bila gagal)
  useEffect(() => {
    api
      .get("/movies", { params: { limit: 18, sort: "popularity" } })
      .then((res) => {
        const urls = res.data.items
          .map((movie) => img(movie.posterPath, "w342"))
          .filter(Boolean);
        setPosters(urls);
      })
      .catch(() => {});
  }, []);

  // Sudah login: langsung ke beranda
  if (ready && user) {
    return <Navigate to="/home" replace />;
  }

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await auth(isRegister ? "register" : "login", form);
      navigate("/home");
    } catch (err) {
      // Tampilkan pesan dari server; jika server membalas tanpa pesan,
      // sertakan kode HTTP agar penyebabnya mudah dilacak.
      setError(
        err.response?.data?.message ||
          (err.response
            ? `${t("login.netError")} (HTTP ${err.response.status})`
            : t("login.netError"))
      );
    } finally {
      setBusy(false);
    }
  };

  // Ulangi poster agar latar terisi penuh
  const backdrop = [...posters, ...posters, ...posters].slice(0, 36);

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-[#F5F0E8]">
      {/* Latar: kolase poster + lapisan gelap */}
      <div
        aria-hidden="true"
        className="absolute inset-0 grid -rotate-6 scale-125 grid-cols-6 gap-3 opacity-25"
      >
        {backdrop.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            loading="lazy"
            className="aspect-[2/3] w-full rounded-lg object-cover"
            style={{
              animation: `drift ${18 + (i % 4) * 5}s ease-in-out infinite alternate`,
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-black/85 via-[#1a0509]/85 to-black/95"
      />

      {/* Tombol bahasa */}
      <button
        onClick={() => setLang(lang === "id" ? "en" : "id")}
        aria-label={t("lang.switch")}
        title={t("lang.switch")}
        className={[
          "absolute right-5 top-5 z-20 flex h-12 items-center gap-2",
          "rounded-full border border-[#D2B477]/50 bg-black/50 px-4",
          "text-[#D2B477] backdrop-blur transition",
          "hover:shadow-[0_0_18px_rgba(210,180,119,.45)]",
        ].join(" ")}
      >
        <Languages size={20} />
        <span className="font-mono text-sm">{lang.toUpperCase()}</span>
      </button>

      <div
        className={[
          "relative z-10 mx-auto grid min-h-screen max-w-6xl items-center",
          "gap-10 px-6 py-16 lg:grid-cols-2",
        ].join(" ")}
      >
        {/* Kiri: sambutan */}
        <section className="rise text-center lg:text-left">
          <img
            src="/logo.png"
            alt="NADFLIX – Discover Stories. Explore Beyond."
            className="mx-auto w-[min(560px,92%)] lg:mx-0"
          />

          <h1 className="mt-8 font-display text-4xl font-bold leading-tight sm:text-5xl">
            {t("login.welcomeTo")} <span className="gold-text">NADFLIX</span>
          </h1>

          <p className="mx-auto mt-4 max-w-md text-lg text-[#d8d1d3] lg:mx-0">
            {t("login.subtitle")}
          </p>

          <ul className="mt-8 hidden space-y-3 text-[#e8e1e3] lg:block">
            {FEATURES.map(([Icon, key]) => (
              <li key={key} className="flex items-center gap-3">
                <span
                  className={[
                    "grid h-9 w-9 place-items-center rounded-full border",
                    "border-[#D2B477]/60 text-[#D2B477]",
                  ].join(" ")}
                >
                  <Icon size={18} />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </section>

        {/* Kanan: formulir */}
        <section
          className={[
            "rise mx-auto w-full max-w-md rounded-3xl border border-[#D2B477]/30",
            "bg-black/60 p-8 shadow-[0_0_60px_rgba(155,82,100,.35)] backdrop-blur-xl",
          ].join(" ")}
        >
          <img
            src="/favicon.png"
            alt=""
            className="mx-auto mb-4 h-16 w-16 drop-shadow-[0_0_14px_rgba(210,180,119,.6)]"
          />

          <h2 className="mb-6 text-center font-display text-2xl font-bold">
            {isRegister ? t("login.cardRegister") : t("login.cardLogin")}
          </h2>

          <form onSubmit={submit} className="grid gap-4">
            {isRegister && (
              <input
                className="inp-dark"
                placeholder={t("login.name")}
                value={form.name}
                onChange={setField("name")}
                required
              />
            )}

            <input
              className="inp-dark"
              type="email"
              placeholder={t("login.email")}
              value={form.email}
              onChange={setField("email")}
              required
            />

            <div className="relative">
              <input
                className="inp-dark pr-12"
                type={showPassword ? "text" : "password"}
                placeholder={t("login.password")}
                value={form.password}
                onChange={setField("password")}
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? t("login.hidePw") : t("login.showPw")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D2B477]"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-400">
                {error}
              </p>
            )}

            <button className="btn mt-2 w-full py-3 text-lg" disabled={busy}>
              {busy
                ? t("login.busy")
                : isRegister
                  ? t("register.submit")
                  : t("login.submit")}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
            className="mt-5 w-full text-center text-sm text-[#D2B477] underline"
          >
            {isRegister ? t("login.toLogin") : t("login.toRegister")}
          </button>
        </section>
      </div>

      <p className="absolute bottom-3 left-0 right-0 z-10 px-4 text-center text-xs text-[#a79fa1]">
        {t("footer.attr")} {t("watch.attr")}
      </p>
    </main>
  );
}
