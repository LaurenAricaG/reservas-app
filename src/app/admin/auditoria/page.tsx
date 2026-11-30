import AuditLogsManagement from "@/components/audit";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import type { SerializedAuditLog } from "@/types/audit";

interface AuditoriaPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AuditoriaPage(props: AuditoriaPageProps) {
  const session = await auth();
  const permissions = session?.user?.permissions ?? [];

  if (
    !hasPermission(
      permissions,
      ["logs:read", "logs:manage"],
      session?.user?.role,
    )
  ) {
    redirect("/admin");
  }

  const searchParams = await props.searchParams;
  const page = Number(searchParams.page) || 1;
  const search =
    typeof searchParams.search === "string" ? searchParams.search.trim() : "";
  const entityFilter =
    typeof searchParams.entity === "string" ? searchParams.entity : "all";

  const limit = 15;
  const skip = (page - 1) * limit;

  const whereClause: Record<string, unknown> = {};

  if (search) {
    whereClause.OR = [
      { action: { contains: search, mode: "insensitive" } },
      { entity: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { username: { contains: search, mode: "insensitive" } } },
    ];
  }

  if (entityFilter !== "all") {
    whereClause.entity = entityFilter;
  }

  const [logsDb, totalItems, overallCount, distinctEntities] = await Promise.all([
    prisma.auditLog.findMany({
      where: whereClause,
      include: {
        user: { select: { name: true, username: true } },
      },
      take: limit,
      skip,
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.count({ where: whereClause }),
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      distinct: ["entity"],
      select: { entity: true },
      orderBy: { entity: "asc" },
    }),
  ]);

  const initialLogs: SerializedAuditLog[] = logsDb.map((log) => {
    const detailsObj =
      log.details && typeof log.details === "object" && !Array.isArray(log.details)
        ? (log.details as Record<string, unknown>)
        : null;
    const message =
      detailsObj && typeof detailsObj.mensaje === "string"
        ? detailsObj.mensaje
        : null;

    return {
      id: log.id,
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      userId: log.userId,
      userName: log.user?.name ?? null,
      userUsername: log.user?.username ?? null,
      message,
      details: detailsObj,
      createdAt: log.createdAt.toISOString(),
    };
  });

  const entities = distinctEntities.map((e) => e.entity);
  const totalPages = Math.ceil(totalItems / limit) || 1;

  return (
    <AuditLogsManagement
      initialLogs={initialLogs}
      entities={entities}
      overallCount={overallCount}
      totalItems={totalItems}
      totalPages={totalPages}
      currentPage={page}
      itemsPerPage={limit}
      search={search}
      entityFilter={entityFilter}
    />
  );
}
