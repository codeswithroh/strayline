import { get, list, put } from "@vercel/blob";
import { decode, isBlank } from "@/lib/grid";
import { studyEntry } from "@/lib/study";

const PREFIX = "study/";
const LIMIT = 1000;
const ACCESS = "private";

const refuse = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  const parsed = studyEntry.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse(400);
  const grid = decode(parsed.data.grid);
  if (!grid || isBlank(grid)) return refuse(400);
  const { blobs } = await list({ prefix: PREFIX, limit: LIMIT });
  if (blobs.length >= LIMIT) return refuse(507);
  const body = JSON.stringify({ ...parsed.data, at: new Date().toISOString() });
  await put(`${PREFIX}${crypto.randomUUID()}.json`, body, { access: ACCESS, contentType: "application/json" });
  return refuse(204);
}

export async function GET() {
  const { blobs } = await list({ prefix: PREFIX, limit: LIMIT });
  const entries = await Promise.all(
    blobs.map(async ({ pathname }) => {
      const found = await get(pathname, { access: ACCESS });
      return found ? new Response(found.stream).json() : null;
    }),
  );
  return Response.json(entries.filter(Boolean), { headers: { "cache-control": "s-maxage=300" } });
}
