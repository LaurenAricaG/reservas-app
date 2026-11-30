export interface SerializedAuditLog {
  id: number;
  action: string;
  entity: string;
  entityId: number | null;
  userId: number | null;
  userName: string | null;
  userUsername: string | null;
  message: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}
