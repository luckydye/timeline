import type { CollectionConfig } from "payload";
import { protectRoles } from "@/access/role";
import { admins } from "../access/admins";

export const Users: CollectionConfig = {
  slug: "users",
  admin: {
    useAsTitle: "email",
  },
  auth: true,
  fields: [
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      saveToJWT: true,
    },
    {
      name: "roles",
      type: "select",
      hasMany: true,
      saveToJWT: true,
      access: {
        read: admins,
        update: admins,
        create: admins,
      },
      hooks: {
        beforeChange: [protectRoles],
      },
      options: [
        {
          label: "Admin",
          value: "admin",
        },
        {
          label: "Editor",
          value: "editor",
        },
        {
          label: "User",
          value: "user",
        },
      ],
    },
    // Email added by default
    // Add more fields as needed
  ],
};
