import configPromise from "@payload-config";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql/node";
import * as sqlite from "drizzle-orm/sqlite-core";
import { headers as getHeaders } from "next/headers";
import { getPayload } from "payload";

type LocationRequest = {
	timestamp: string;
	position: { timestamp: number; coords: [number, number] };
	accuracy: number;
	session_id: string;
}[];

const positions = sqlite.sqliteTable("positions", {
	id: sqlite.int().primaryKey({ autoIncrement: true }),
	userId: sqlite.int(),
	lat: sqlite.real(),
	lng: sqlite.real(),
	timestamp: sqlite.int(),
});

export const POST = async (req: Request) => {
	console.log(await db.select().from(positions));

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

			const db = drizzle({
				connection: {
					url: "file:./data/location.db",
				},
			});

			await db.run(sql`CREATE TABLE IF NOT EXISTS \`positions\` (
        \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        \`userId\` integer,
        \`lat\` real,
        \`lng\` real,
        \`timestamp\` integer
      );`);

			await db.insert(positions).values({
				userId: userData.id,
				lat: position.coords[0],
				lng: position.coords[1],
				timestamp: position.timestamp,
			});

			console.log(await db.select().from(positions));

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
