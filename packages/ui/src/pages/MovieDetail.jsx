
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, img } from "@nadflix/shared";
import { useApp } from "../context/AppContext";
import WatchProviders from "../components/WatchProviders";
import ExtLink from "../components/ExtLink";

export default function MovieDetail() {
  const { t, loc, genre, country } = useApp();
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setMovie(null);
    setNotFound(false);

    api
      .get(`/movies/${id}`)
      .then((res) => setMovie(res.data))
      // Hanya 404 dari server yang berarti film tidak ada; gangguan koneksi ditangani banner
      .catch((err) => {
        if (err.response) setNotFound(true);
      });
  }, [id]);

  if (notFound) {
    return (
      <p className="w-full px-4 py-20 text-center text-tx2">
        {t("detail.notFound")}
      </p>
    );
  }

  if (!movie) {
    return <div className="skel mx-4 my-6 h-96 rounded-2xl sm:mx-[5vw]" />;
  }

  const text = loc(movie);
  const backdrop = img(movie.backdropPath, "w1280");
  const poster = movie.posterUrl || img(movie.posterPath, "w500");
  const na = t("detail.na");

  const places = movie.countryCodes?.length
    ? movie.countryCodes.map(country).join(", ")
    : movie.countries?.join(", ") || na;

  const genres = movie.genres?.map((g) => genre(g.name)).join(", ");
  const runtime = movie.runtime
    ? `${t("detail.minutes", { n: movie.runtime })} · `
    : "";

  return (
    <main className="w-full min-w-0">
      {/* Backdrop */}
      <div
        className="h-52 w-full sm:h-80 md:h-96"
        style={{
          background: `linear-gradient(to bottom, rgba(0,0,0,0.05) 15%, var(--bg) 100%), ${
            backdrop ? `url(${backdrop}) center/cover no-repeat` : "var(--bur)"
          }`,
        }}
      />

      {/* Movie content */}
      <div className="relative mx-auto -mt-20 grid w-full min-w-0 max-w-5xl grid-cols-1 gap-6 px-4 pb-12 sm:-mt-28 sm:gap-8 sm:px-6 md:-mt-40 md:grid-cols-[260px_minmax(0,1fr)] md:px-8">
        {/* Poster */}
        <div className="flex min-w-0 justify-center md:block">
          {poster && (
            <img
              src={poster}
              alt={text.title}
              className="h-auto w-40 max-w-full rounded-xl border border-bd object-cover shadow-2xl sm:w-52 md:w-full md:rounded-2xl"
            />
          )}
        </div>

        {/* Details */}
        <div className="rise min-w-0 w-full">
          <h1 className="break-words font-display text-2xl font-bold leading-tight sm:text-3xl md:text-4xl">
            {text.title}
          </h1>

          {movie.originalTitle && movie.originalTitle !== text.title && (
            <p className="mt-1 break-words text-sm text-tx2 sm:text-base">
              {movie.originalTitle}
            </p>
          )}

          {text.tagline && (
            <p className="mt-2 break-words italic text-gold">
              {text.tagline}
            </p>
          )}

          <p className="mt-3 break-words font-mono text-xs leading-relaxed text-tx2 sm:text-sm">
            {movie.releaseYear} · {runtime}
            {genres} · ★ {movie.voteAverage?.toFixed(1)} (
            {t("detail.votes", { n: movie.voteCount })})
          </p>

          <p className="mt-5 w-full break-words text-sm leading-7 sm:text-base">
            {text.overview}
          </p>

          {text.fallback && (
            <p className="mt-1 text-xs text-tx2">
              {t("detail.fallback")}
            </p>
          )}

          <dl className="mt-6 grid min-w-0 gap-1 break-words text-sm">
            <dt className="text-tx2">{t("detail.director")}</dt>
            <dd className="break-words">{movie.director || na}</dd>

            <dt className="mt-2 text-tx2">{t("detail.country")}</dt>
            <dd className="break-words">{places}</dd>
          </dl>

          {movie.trailerKey && (
            <ExtLink
              className="btn mt-6 inline-block max-w-full text-center"
              href={`https://www.youtube.com/watch?v=${movie.trailerKey}`}
            >
              {t("detail.trailer")}
            </ExtLink>
          )}

          <div className="mt-6 min-w-0 w-full">
            <WatchProviders
              providers={movie.providers}
              syncedAt={movie.providersSyncedAt}
            />
          </div>

          {movie.cast?.length > 0 && (
            <>
              <h2 className="mb-3 mt-10 font-display text-xl font-bold sm:text-2xl">
                {t("detail.cast")}
              </h2>

              <div className="flex min-w-0 max-w-full gap-4 overflow-x-auto pb-3">
                {movie.cast.map((person) => (
                  <div
                    key={person.name + person.character}
                    className="w-24 shrink-0 text-center text-xs"
                  >
                    <div className="mb-1 aspect-square overflow-hidden rounded-full bg-bg2">
                      {person.profilePath && (
                        <img
                          loading="lazy"
                          src={img(person.profilePath, "w185")}
                          alt={person.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <b className="break-words">{person.name}</b>
                    <br />
                    <span className="break-words text-tx2">
                      {person.character}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
