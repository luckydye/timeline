import configPromise from "@payload-config";
import { headers as getHeaders } from "next/headers";
import { getPayload } from "payload";
import { admins } from "@/access/admins";

export const GET = async (req: Request) => {
  const payload = await getPayload({
    config: configPromise,
  });

  const headers = await getHeaders();
  const { user } = await payload.auth({ headers });

  if (user?.id) {
    const userData = await payload.findByID({
      collection: "users",
      id: user?.id,
    });

    const isAdmin = admins({ req: { user: userData } });

    if (isAdmin) {
      try {
        const requestUrl = new URL(req.url);
        const params = new URLSearchParams(requestUrl.search);
        console.log(params);

        const fromDate = new Date(params.get("from") || "");
        const toDate = new Date(params.get("to") || "");
        const device = params.get("device");

        const url = `https://home.luckydye.de/api/history/period/${fromDate.toISOString()}?end_time=${toDate.toISOString()}&filter_entity_id=${device}`;

        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiIyNzcwODFkYmM4Njg0MzFmOGM5NmFhNDQwNDY5MDFhNyIsImlhdCI6MTc1NTM0MDU1NiwiZXhwIjoyMDcwNzAwNTU2fQ.JsPma4v5Yg3FMrtbaeyKhEJuEjkIQjabDzi0GVSneGA`,
            "Content-Type": "application/json",
          },
        });

        return new Response(await response.text(), {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        });
      } catch (err: unknown) {
        console.error(err);
        // @ts-expect-error
        return new Response(err?.message, {
          status: 500,
        });
      }
    }
  }

  return new Response("", {
    status: 404,
  });
};
