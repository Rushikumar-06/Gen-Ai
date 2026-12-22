import { KINDS, type Kind } from "./content.ts";

export const STAFF_ROLES = {
  SUPER_ADMIN: { label: "Super Admin", note: "Everything, including settings, branches and people" },
  BRANCH_PRESIDENT: { label: "Branch President", note: "All content, events and students in one branch" },
  CONTENT_MANAGER: { label: "Content Manager", note: "Articles, updates, submissions and discussions" },
};
export type StaffRole = keyof typeof STAFF_ROLES;
export type Role = StaffRole | "STUDENT";

export const roleLabel = (role: Role) => (role === "STUDENT" ? "Student" : STAFF_ROLES[role].label);

export type Viewer = { id: string; role: Role; branchId: string | null; canInvite: boolean };
type Placed = { branchId: string | null };

const KINDS_OF: Record<Role, readonly Kind[]> = {
  SUPER_ADMIN: KINDS,
  BRANCH_PRESIDENT: KINDS,
  CONTENT_MANAGER: ["articles", "updates"],
  STUDENT: [],
};

export const isSuper = ({ role }: Pick<Viewer, "role">) => role === "SUPER_ADMIN";
export const isStaff = ({ role }: Pick<Viewer, "role">) => role !== "STUDENT";
export const kindsOf = ({ role }: Pick<Viewer, "role">) => KINDS_OF[role];
export const managesPeople = ({ role }: Pick<Viewer, "role">) => role === "SUPER_ADMIN" || role === "BRANCH_PRESIDENT";
export const needsBranch = (role: Role) => role === "BRANCH_PRESIDENT" || role === "STUDENT";

export const homeBranch = ({ role, branchId }: Pick<Viewer, "role" | "branchId">) =>
  branchId ?? (role === "CONTENT_MANAGER" ? null : "no-branch");

export const canReach = (viewer: Viewer, branchId: string | null) =>
  isSuper(viewer) || (isStaff(viewer) && homeBranch(viewer) === branchId);

export const canModerate = (viewer: Viewer, postBranch: string | null, host: Placed | null) =>
  canReach(viewer, postBranch) || (host !== null && canReach(viewer, host.branchId));

export function canManage(viewer: Viewer, person: Placed & { id: string; role: Role }) {
  if (viewer.id === person.id) return false;
  if (isSuper(viewer)) return true;
  if (viewer.role !== "BRANCH_PRESIDENT" || !canReach(viewer, person.branchId)) return false;
  return person.role === "STUDENT" || (person.role === "CONTENT_MANAGER" && viewer.canInvite);
}

export const canInvite = (viewer: Viewer, role: StaffRole, branchId: string | null) =>
  isSuper(viewer) ||
  (viewer.role === "BRANCH_PRESIDENT" && viewer.canInvite && role === "CONTENT_MANAGER" && canReach(viewer, branchId));
