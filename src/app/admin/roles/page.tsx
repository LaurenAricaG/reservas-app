import RolesManagement from "@/components/roles";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import type { SerializedPermission, SerializedRole } from "@/types/users";

interface RolesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function RolesPage(props: RolesPageProps) {
  const session = await auth();
  const permissions = session?.user?.permissions ?? [];

  if (
    !hasPermission(
      permissions,
      ["roles:read", "roles:manage", "users:manage"],
      session?.user?.role,
    )
  ) {
    redirect("/admin");
  }

  const searchParams = await props.searchParams;
  const page = Number(searchParams.page) || 1;
  const search =
    typeof searchParams.search === "string" ? searchParams.search.trim() : "";
  const statusFilter =
    typeof searchParams.status === "string" ? searchParams.status : "all";

  const limit = 10;
  const skip = (page - 1) * limit;

  const whereClause: Record<string, unknown> = {};

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ];
  }

  if (statusFilter === "active") {
    whereClause.isActive = true;
  } else if (statusFilter === "inactive") {
    whereClause.isActive = false;
  }

  const [rolesDb, totalItems, overallCount, permissionsDb] = await Promise.all([
    prisma.role.findMany({
      where: whereClause,
      include: {
        permissions: { select: { permissionId: true } },
        _count: { select: { users: true } },
      },
      take: limit,
      skip,
      orderBy: { id: "asc" },
    }),
    prisma.role.count({ where: whereClause }),
    prisma.role.count(),
    prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { code: "asc" }],
    }),
  ]);

  const initialRoles: SerializedRole[] = rolesDb.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isActive: r.isActive,
    usersCount: r._count.users,
    permissionIds: r.permissions.map((p) => p.permissionId),
    createdAt: r.createdAt.toISOString(),
  }));

  const allPermissions: SerializedPermission[] = permissionsDb.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    module: p.module,
    description: p.description,
  }));

  const totalPages = Math.ceil(totalItems / limit) || 1;

  return (
    <RolesManagement
      initialRoles={initialRoles}
      allPermissions={allPermissions}
      overallCount={overallCount}
      totalItems={totalItems}
      totalPages={totalPages}
      currentPage={page}
      itemsPerPage={limit}
      search={search}
      statusFilter={statusFilter}
      permissions={permissions}
      userRole={session?.user?.role}
    />
  );
}
