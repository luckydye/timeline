import configPromise from "@payload-config";
import { headers as getHeaders } from "next/headers";
import { getPayload } from "payload";

export const POST = async (req: Request) => {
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

    try {
      const requestUrl = new URL(req.url);
      const params = new URLSearchParams(requestUrl.search);

      const lat = +(params.get("lat") || 0);
      const lng = +(params.get("lng") || 0);

      const userLocations = await payload.find({
        collection: "locations",
        where: {
          user: {
            equals: userData.id,
          },
        },
      });

      if (!userLocations.docs[0]) {
        throw new Error("Could not find user location");
      }

      await payload.update({
        collection: "locations", // required
        id: userLocations.docs[0]?.id, // required
        data: {
          location: [lng, lat],
        },
      });

      return new Response(
        JSON.stringify({
          status: 200,
          message: "Location updated successfully",
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
    } catch (err: unknown) {
      console.error(err);
      // @ts-expect-error
      return new Response(err?.message, {
        status: 500,
      });
    }
  }

  return new Response("", {
    status: 404,
  });
};
