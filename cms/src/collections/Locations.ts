import type { CollectionConfig } from "payload";
import { admins } from "@/access/admins";
import config from "@payload-config";
import type { IncomingMessage } from "node:http";
import { AuthResult } from "node_modules/payload/dist/auth/operations/auth";
import { getPayload } from "payload";

export const Locations: CollectionConfig = {
  slug: "locations",
  access: {
    read: admins,
  },
  endpoints: [
    {
      method: "get",
      path: "/ws",
      handler(req) {
        // wss.handleUpgrade(req, req.socket, Buffer.alloc(0), function done(ws) {
        //   wss.emit("connection", ws, req);
        // });

        const headers = new Headers();
        headers.set("Connection", "Upgrade");
        headers.set("Upgrade", "websocket");
        return new Response("Upgrade Required", { status: 426, headers });
      },
    },
  ],
  fields: [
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
      name: "device",
      type: "text",
    },
  ],
};
