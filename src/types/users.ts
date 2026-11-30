export interface SerializedPermission {
  id: number;
  code: string;
  name: string;
  module: string;
  description: string | null;
}

export interface SerializedRole {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
  usersCount: number;
  permissionIds: number[];
  createdAt: string;
}

export interface SerializedUser {
  id: number;
  name: string;
  username: string;
  email: string;
  isActive: boolean;
  roleId: number;
  roleName: string;
  roleIsActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}
