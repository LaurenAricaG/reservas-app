import { Suspense } from "react";
import "../styles/globals.css";
import { Toaster } from "sonner";
import TopProgressBar from "@/components/ui/TopProgressBar";

export const metadata = {
  title: "Hotel Party - Sistema de Gestión Hotelera",
  description: "Sistema integral de reservas y administración hotelera PMS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="font-sans antialiased">
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        {children}
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
