import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import DashboardLayoutClient from "@/components/layout/DashboardLayoutClient";
import ErrorBoundary from "@/components/error/ErrorBoundary";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  const initialCollapsed =
    cookieStore.get("sidebar_collapsed")?.value === "true";

  return (
    <ErrorBoundary variant="full" title="Error en el Panel de Administración">
      <DashboardLayoutClient
        initialCollapsed={initialCollapsed}
        userName={session.user.name || session.user.username || "Usuario"}
        userEmail={session.user.email || ""}
        userRole={session.user.role || ""}
        userPermissions={session.user.permissions ?? []}
      >
        {children}
      </DashboardLayoutClient>
    </ErrorBoundary>
  );
}
