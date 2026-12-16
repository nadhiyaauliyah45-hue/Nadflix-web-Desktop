import { Navigate, Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";

// Rute di dalam komponen ini hanya bisa dibuka setelah login
export default function RequireAuth() {
  const { user, ready } = useApp();

  if (!ready) {
    return <div className="skel m-[5vw] h-96 rounded-2xl" />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
