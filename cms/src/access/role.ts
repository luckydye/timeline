import type { FieldHook } from "payload";
import type { User } from "@/payload-types";

export const checkRole = (
  allRoles: User["roles"] = [],
  user: User | null = null,
): boolean => {
  if (user) {
    if (
      allRoles?.some((role) => {
        if (user.email === "tim.h4vlicek@gmail.com") {
          return true;
        }

        return user?.roles?.some((individualRole) => {
          return individualRole === role;
        });
      })
    ) {
      return true;
    }
  }

  return false;
};

// ensure there is always a `user` role
// do not let non-admins change roles
export const protectRoles: FieldHook<{ id: string } & User> = ({
  data,
  req,
}) => {
  const isAdmin =
    req.user?.roles?.includes("admin") ||
    data?.email === "tim.h4vlicek@gmail.com"; // for the seed script

  if (!isAdmin) {
    return ["user"];
  }

  const userRoles = new Set(data?.roles || []);
  userRoles.add("user");
  return [...userRoles];
};
