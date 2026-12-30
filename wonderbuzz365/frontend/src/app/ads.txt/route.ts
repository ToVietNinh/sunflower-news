import { getAdSensePublisherId } from "@/lib/ads";

export const dynamic = "force-dynamic";

export function GET() {
  const publisherId = getAdSensePublisherId();
  if (!publisherId) return new Response("Not found\n", { status: 404 });
  // f08c47fec0942fa0 is Google's own certification ID, the same for every publisher.
  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
