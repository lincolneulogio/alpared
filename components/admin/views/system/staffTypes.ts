import type { UserRole } from "@/components/cuenta/SessionContext";

export type AssignableRole = Exclude<UserRole, "SUPERADMIN">;

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  twoFactorEnabled: boolean;
  lastActivity: string;
};

export type StaffInvitation = {
  id: string;
  name: string;
  email: string;
  expiresAt: string;
};

export type StaffUserPatch = { role?: AssignableRole; isActive?: boolean; resetTwoFactor?: true };

export type StaffResponse = { users: StaffUser[]; invitations: StaffInvitation[] };
