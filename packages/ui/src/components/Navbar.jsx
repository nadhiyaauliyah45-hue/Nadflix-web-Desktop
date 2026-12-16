
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Sun, Moon, Languages, LogOut } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Navbar() {
  const { theme, toggle, lang, setLang, t, user, logout } = useApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isAdmin = ["admin", "superadmin"].includes(user?.role);

  const linkClass = ({ isActive }) =>
    `whitespace-nowrap border-b-2 py-1 text-sm font-semibold transition sm:text-base ${
      isActive
        ? "border-gold text-tx"
        : "border-transparent text-tx2 hover:text-tx"
    }`;

  const iconButton =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-bd bg-card transition hover:shadow-[0_0_18px_var(--gold)] sm:h-11 sm:w-11";

  return (
    <nav
      className={[
        "sticky top-0 z-20 flex w-full min-w-0 flex-col items-center gap-3",
        "border-b border-bd bg-bg px-4 transition-all sm:flex-row sm:justify-between sm:px-[5vw]",
        scrolled ? "py-2" : "py-3 sm:py-4",
      ].join(" ")}
    >
      {/* Logo */}
      <Link
        to="/home"
        aria-label="NADFLIX"
        className="flex shrink-0 items-center"
      >
        <img
          src="/logo.png"
          alt="NADFLIX"
          className={`w-auto transition-all ${
            scrolled ? "h-9 sm:h-10" : "h-11 sm:h-14"
          } ${theme === "light" ? "brightness-75 saturate-150" : ""}`}
        />
      </Link>

      {/* Navigation and controls */}
      <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:w-auto sm:justify-end sm:gap-x-5">
        <NavLink to="/home" className={linkClass}>
          {t("nav.home")}
        </NavLink>

        <NavLink to="/catalog" className={linkClass}>
          {t("nav.catalog")}
        </NavLink>

        {isAdmin && (
          <NavLink to="/admin" className={linkClass}>
            {t("nav.admin")}
          </NavLink>
        )}

        <button
          onClick={() => setLang(lang === "id" ? "en" : "id")}
          aria-label={t("lang.switch")}
          title={t("lang.switch")}
          className={`${iconButton} flex items-center gap-1 px-2`}
        >
          <Languages size={19} />
          <span className="font-mono text-xs">{lang.toUpperCase()}</span>
        </button>

        <button
          onClick={toggle}
          aria-label={t("theme.toggle")}
          title={t("theme.toggle")}
          className={iconButton}
        >
          {theme === "dark" ? <Sun size={21} /> : <Moon size={21} />}
        </button>

        <button
          onClick={logout}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-tx2 transition hover:text-tx"
        >
          <LogOut size={18} />
          <span>{t("nav.logout")}</span>
          <span className="hidden text-xs font-normal lg:inline">
            ({user?.name})
          </span>
        </button>
      </div>
    </nav>
  );
}
