import { serve } from "bun";

serve({
  port: 8080,
  routes: {
    "/locations": async (req) => {
      const body = await req.json();
      console.log(body);

      return new Response("200", { status: 200 });
    },
  },
});

console.log("Running");
