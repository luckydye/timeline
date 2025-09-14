import { checkRole } from "./role";

// @ts-expect-error
export const admins = ({ req: { user } }) => checkRole(["admin"], user);
