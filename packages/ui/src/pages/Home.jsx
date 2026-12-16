import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, img } from "@nadflix/shared";
import MovieGrid from "../components/MovieGrid";
import { useApp } from "../context/AppContext";

function MovieRow({ titleKey, params }) {
  const { t } = useApp();
  const [state, setState] = useState({ items: [], loading: true });

  useEffect(() => {
    api
      .get("/movies", { params: { limit: 10, ...params } })
      .then((res) => setState({ items: res.data.items, loading: false }))
      .catch(() => setState({ items: [], loading: false }));
  }, []);

  return (
    <section className="mx-auto mb-14 max-w-6xl">
      <h2 className="mb-5 font-display text-3xl font-bold">{t(titleKey)}</h2>
      <MovieGrid items={state.items} loading={state.loading} />
    </section>
  );
}

export default function Home() {
  const { t, loc } = useApp();
  const navigate = useNavigate();
  const [hero, setHero] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api
      .get("/movies", { params: { limit: 1, sort: "popularity" } })
      .then((res) => setHero(res.data.items[0]))
      .catch(() => {});
  }, []);

  const backdrop = hero && img(hero.backdropPath, "w1280");
  const heroBackground = backdrop
    ? `url(${backdrop}) center/cover`
    : "radial-gradient(ellipse at 20% 0, #762D3B, #0b0b0e 70%)";

  const search = (e) => {
    e.preventDefault();
    navigate(`/catalog?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <header
        className={[
          "relative grid min-h-[80vh] place-items-center overflow-hidden",
          "px-[5vw] py-20 text-center text-[#F5F0E8]",
        ].join(" ")}
        style={{
          background: `linear-gradient(rgba(11,11,14,.7), rgba(11,11,14,.92)), ${heroBackground}`,
        }}
      >
        <div className="rise max-w-3xl">
          <img
            src="/logo.png"
            alt="NADFLIX"
            className="mx-auto mb-6 w-[min(680px,90vw)]"
          />

          {hero && (
            <p className="mb-6 text-lg text-[#c9c2c4]">
              {t("home.popularNow")}{" "}
              <Link to={`/movie/${hero._id}`} className="text-[#D2B477] underline">
                {loc(hero).title}
              </Link>{" "}
              ({hero.releaseYear})
            </p>
          )}

          <form
            onSubmit={search}
            className={[
              "mx-auto flex max-w-xl rounded-full border border-[#D2B477]/50",
              "bg-white/10 p-1.5",
              "focus-within:shadow-[0_0_28px_rgba(210,180,119,.35)]",
            ].join(" ")}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t("search.placeholder")}
              placeholder={t("search.placeholder")}
              className={[
                "min-w-0 flex-1 bg-transparent px-5 text-white",
                "placeholder:text-white/50 focus:outline-none",
              ].join(" ")}
            />
            <button className="btn">{t("search.btn")}</button>
          </form>
        </div>
      </header>

      <main className="px-[5vw] py-16">
        <MovieRow titleKey="row.popular" params={{ sort: "popularity" }} />
        <MovieRow
          titleKey="row.indonesian"
          params={{ category: "Indonesian Cinema" }}
        />
        <MovieRow
          titleKey="row.top"
          params={{ sort: "rating", minRating: 7 }}
        />
      </main>
    </>
  );
}
