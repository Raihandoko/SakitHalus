export type AppRole = "customer" | "partner" | "admin";

export const roleHome: Record<AppRole, string> = {
  customer: "/account",
  partner: "/partner",
  admin: "/admin",
};
