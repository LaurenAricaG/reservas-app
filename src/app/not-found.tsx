import Link from "next/link";
import { FiArrowLeft, FiHome } from "react-icons/fi";

export default function GlobalNotFound() {
  return (
    <main className="min-h-screen bg-bg-body flex items-center justify-center p-4 sm:p-6 text-center">
      <div className="w-full max-w-md rounded-2xl border border-border-default bg-bg-card p-8 sm:p-10 shadow-sm relative overflow-hidden">
        {/* Decorative subtle glow */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-brand-100/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-36 h-36 bg-brand-100/40 rounded-full blur-3xl pointer-events-none" />

        {/* 404 Visual Number */}
        <div className="mx-auto mb-5 flex flex-col items-center relative">
          <span className="text-7xl sm:text-8xl font-black tracking-tight text-brand-600 select-none leading-none">
            404
          </span>
          <span className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-200 select-none">
            Página no encontrada
          </span>
        </div>

        {/* Title and message */}
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight relative">
          No encontramos esta página
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed max-w-sm mx-auto relative">
          La dirección a la que intentas ingresar no existe, fue movida o el enlace es incorrecto.
        </p>

        {/* Actions */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5 relative">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-brand-600 hover:bg-brand-700 text-text-on-accent rounded-xl text-xs font-semibold transition-all shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <FiHome className="w-4 h-4" />
            <span>Ir al inicio</span>
          </Link>
          <Link
            href="/admin"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-bg-surface hover:bg-bg-hover text-text-primary border border-border-default rounded-xl text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Panel Admin</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
