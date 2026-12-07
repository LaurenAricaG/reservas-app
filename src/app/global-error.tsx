"use client";

import "@/styles/globals.css";
import { ErrorFallback, type ErrorWithDigest } from "@/components/error/ErrorFallback";

export default function GlobalError({
  error,
  reset,
}: {
  error: ErrorWithDigest;
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-bg-body text-text-primary antialiased flex items-center justify-center p-4">
        <ErrorFallback
          error={error}
          reset={reset}
          variant="full"
          title="Ocurrió un error inesperado en la aplicación"
        />
      </body>
    </html>
  );
}
