import configPromise from "@payload-config";
import { headers as getHeaders } from "next/headers";
import { getPayload } from "payload";

type LocationRequest = {
	timestamp: string;
	position: { timestamp: number; coords: [number, number] };
	accuracy: number;
	session_id: string;
}[];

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
			const body = (await req.json()) as LocationRequest;

			console.info("Location:", body);

			const position = body[body.length - 1]?.position;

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
					location: position.coords,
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
		status: 403,
	});
};
