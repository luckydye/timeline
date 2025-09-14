import type { IncomingMessage } from "node:http";
import config from "@payload-config";
import { AuthResult } from "node_modules/payload/dist/auth/operations/auth";
import type { CollectionConfig } from "payload";
import { getPayload } from "payload";
import { admins } from "@/access/admins";

export const Places: CollectionConfig = {
  slug: "places",
  access: {
    read: admins,
  },
  fields: [
    {
      name: "name",
      type: "text",
    },
    {
      name: "nameAlt",
      type: "text",
    },
    {
      name: "link",
      type: "text",
    },
    {
      name: "address",
      type: "text",
    },
    {
      name: "createdAt",
      type: "date",
    },
    {
      name: "location",
      type: "point",
      required: true,
    },
    {
      name: "user",
      type: "relationship",
      relationTo: "users",
    },
    {
      name: "folderId",
      type: "text",
    },
  ],
};
