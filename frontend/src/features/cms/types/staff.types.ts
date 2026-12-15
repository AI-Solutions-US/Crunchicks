export type StaffRole = "admin" | "editor";

export type StaffUser = {
  id: string;
  email: string;
  displayName: string;
  role: StaffRole;
};
