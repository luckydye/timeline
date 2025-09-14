import type { CollectionConfig } from "payload";
import { admins } from "@/access/admins";

export const Routes: CollectionConfig = {
  slug: "routes",
  access: {
    read: admins,
  },
  fields: [
    {
      name: "id",
      type: "text",
      required: true,
    },
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "locations",
      type: "json",
      required: true,
    },
  ],
};
