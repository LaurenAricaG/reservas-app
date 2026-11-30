import UsersManagement from "@/components/users";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import type { SerializedRole, SerializedUser } from "@/types/users";

interface UsuariosPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function UsuariosPage(props: UsuariosPageProps) {
  const session = await auth();
  const permissions = session?.user?.permissions ?? [];

  if (
    !hasPermission(
      permissions,
      ["users:read", "users:manage"],
      session?.user?.role,
    )
  ) {
    redirect("/admin");
  }

  const searchParams = await props.searchParams;
  const page = Number(searchParams.page) || 1;
  const search =
    typeof searchParams.search === "string" ? searchParams.search.trim() : "";
  const roleFilter =
    typeof searchParams.role === "string" ? searchParams.role : "all";
  const statusFilter =
    typeof searchParams.status === "string" ? searchParams.status : "all";

  const limit = 10;
  const skip = (page - 1) * limit;

  const whereClause: Record<string, unknown> = {};

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { username: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  if (roleFilter !== "all" && !Number.isNaN(Number(roleFilter))) {
    whereClause.roleId = Number(roleFilter);
  }

  if (statusFilter === "active") {
    whereClause.isActive = true;
  } else if (statusFilter === "inactive") {
    whereClause.isActive = false;
  }

  const [usersDb, totalItems, overallUsersCount, rolesDb] = await Promise.all([
    prisma.user.findMany({
      where: whereClause,
      include: { role: true },
      take: limit,
      skip,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count({ where: whereClause }),
    prisma.user.count(),
    prisma.role.findMany({
      include: {
        permissions: { select: { permissionId: true } },
        _count: { select: { users: true } },
      },
      orderBy: { id: "asc" },
    }),
  ]);

  const initialUsers: SerializedUser[] = usersDb.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    isActive: u.isActive,
    roleId: u.roleId,
    roleName: u.role.name,
    roleIsActive: u.role.isActive,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
    deletedAt: u.deletedAt ? u.deletedAt.toISOString() : null,
  }));

  const roles: SerializedRole[] = rolesDb.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isActive: r.isActive,
    usersCount: r._count.users,
    permissionIds: r.permissions.map((p) => p.permissionId),
    createdAt: r.createdAt.toISOString(),
  }));

  const currentUserId = session?.user?.id ? Number(session.user.id) : null;
  const totalPages = Math.ceil(totalItems / limit) || 1;

  return (
    <UsersManagement
      initialUsers={initialUsers}
      roles={roles}
      currentUserId={currentUserId}
      overallUsersCount={overallUsersCount}
      totalItems={totalItems}
      totalPages={totalPages}
      currentPage={page}
      itemsPerPage={limit}
      search={search}
      roleFilter={roleFilter}
      statusFilter={statusFilter}
      permissions={permissions}
      userRole={session?.user?.role}
    />
  );
}
