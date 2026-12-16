import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { img } from "@nadflix/shared";
import { useApp } from "../context/AppContext";

export default function MovieCard({ movie, index = 0 }) {
  const { loc } = useApp();
  const poster = movie.posterUrl || img(movie.posterPath);
  const title = loc(movie).title;

  return (
    <Link
      to={`/movie/${movie._id}`}
      className={[
        "rise group overflow-hidden rounded-2xl border border-bd bg-card",
        "transition duration-300 hover:-translate-y-1.5 hover:border-gold",
        "hover:shadow-[0_14px_34px_rgba(177,139,81,.25)]",
      ].join(" ")}
      style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
    >
      <div className="aspect-[2/3] overflow-hidden bg-bg2">
        {poster && (
          <img
            src={poster}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
      </div>

      <div className="p-3">
        <h3 className="line-clamp-1 font-display font-bold transition group-hover:text-gold">
          {title}
        </h3>
        <p className="flex items-center gap-2 text-xs text-tx2">
          {movie.releaseYear}
          <Star size={12} className="text-gold" />
          {movie.voteAverage?.toFixed(1)}
        </p>
      </div>
    </Link>
  );
}
