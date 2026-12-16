import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@nadflix/shared";
import MovieGrid from "../components/MovieGrid";
import { useApp } from "../context/AppContext";
import { REGIONS, getRegion } from "../constants";

function Select({ label, value, onChange, options }) {
  return (
    <select
      aria-label={label}
      className="inp"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export default function Catalog() {
  const { t, genre, country } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState({ items: [], pages: 1, total: 0 });
  const [meta, setMeta] = useState({ genres: [], countries: [] });
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);

  const params = Object.fromEntries(searchParams);
  const page = Number(params.page) || 1;
  const region = params.region || getRegion();

  useEffect(() => {
    api
      .get("/movies/meta/filters")
      .then((res) => setMeta(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .get("/movies/meta/providers", { params: { region } })
      .then((res) => setPlatforms(res.data.providers))
      .catch(() => setPlatforms([]));
  }, [region]);

  useEffect(() => {
    setLoading(true);
    api
      .get("/movies", { params: { ...params, region, limit: 20 } })
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [searchParams]);

  // Mengubah satu parameter filter; halaman kembali ke 1
  const setParam = (key, value) => {
    const next = { ...params };
    if (key !== "page") next.page = 1;
    if (value) next[key] = value;
    else delete next[key];
    setSearchParams(next);
  };

  const toOptions = (list, label) =>
    list.map((value) => ({ value, label: label(value) }));

  return (
    <main className="mx-auto max-w-6xl px-[5vw] py-12">
      <h1 className="mb-6 font-display text-4xl font-bold">
        {t("catalog.title")}
      </h1>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className="inp"
          placeholder={t("filter.keyword")}
          defaultValue={params.q || ""}
          onKeyDown={(e) => e.key === "Enter" && setParam("q", e.target.value)}
        />

        <Select
          label={t("filter.genre")}
          value={params.genre || ""}
          onChange={(v) => setParam("genre", v)}
          options={toOptions(meta.genres, genre)}
        />

        <Select
          label={t("filter.country")}
          value={params.country || ""}
          onChange={(v) => setParam("country", v)}
          options={toOptions(meta.countries, country)}
        />

        <Select
          label={t("filter.rating")}
          value={params.minRating || ""}
          onChange={(v) => setParam("minRating", v)}
          options={toOptions(["6", "7", "7.5", "8"], (v) => "≥ " + v)}
        />

        <Select
          label={t("filter.region")}
          value={region}
          onChange={(v) => setParam("region", v)}
          options={toOptions(REGIONS, country)}
        />

        <Select
          label={t("filter.platform")}
          value={params.platform || ""}
          onChange={(v) => setParam("platform", v)}
          options={toOptions(platforms, (v) => v)}
        />

        <select
          aria-label={t("sort.label")}
          className="inp"
          value={params.sort || "popularity"}
          onChange={(e) => setParam("sort", e.target.value)}
        >
          <option value="popularity">{t("sort.popularity")}</option>
          <option value="rating">{t("sort.rating")}</option>
          <option value="newest">{t("sort.newest")}</option>
        </select>
      </div>

      <p className="mb-4 flex items-center gap-4 text-sm text-tx2">
        {t("results.count", { n: data.total })}
        {Object.keys(params).length > 0 && (
          <button className="text-gold underline" onClick={() => setSearchParams({})}>
            {t("filter.reset")}
          </button>
        )}
      </p>

      <MovieGrid items={data.items} loading={loading} />

      <div className="mt-10 flex items-center justify-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => setParam("page", page - 1)}
          className="inp !w-auto disabled:opacity-40"
        >
          {t("page.prev")}
        </button>

        <span className="text-tx2">
          {page} / {data.pages || 1}
        </span>

        <button
          disabled={page >= data.pages}
          onClick={() => setParam("page", page + 1)}
          className="inp !w-auto disabled:opacity-40"
        >
          {t("page.next")}
        </button>
      </div>
    </main>
  );
}
