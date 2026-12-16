import MovieCard from "./MovieCard";
import { useApp } from "../context/AppContext";

const GRID = "grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5";

export default function MovieGrid({ items, loading }) {
  const { t } = useApp();

  if (loading) {
    return (
      <div className={GRID}>
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="skel aspect-[2/3] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return <p className="py-16 text-center text-tx2">{t("grid.empty")}</p>;
  }

  return (
    <div className={GRID}>
      {items.map((movie, i) => (
        <MovieCard key={movie._id} movie={movie} index={i} />
      ))}
    </div>
  );
}
