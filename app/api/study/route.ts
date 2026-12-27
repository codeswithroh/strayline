import { decode, isBlank } from "@/lib/grid";
import { studyEntry } from "@/lib/study";

const WAKE_LIMIT = 40_000;

export const maxDuration = 60;

const answer = (status: number) => new Response(null, { status });

async function table(init: RequestInit) {
  const { STUDY_URL, STUDY_KEY } = process.env;
  if (!STUDY_URL || !STUDY_KEY) return null;
  return fetch(STUDY_URL, {
    ...init,
    headers: { apikey: STUDY_KEY, "content-type": "application/json", prefer: "return=minimal" },
    cache: "no-store",
    signal: AbortSignal.timeout(WAKE_LIMIT),
  }).catch(() => null);
}

export async function GET() {
  await table({ method: "HEAD" });
  return answer(204);
}

export async function POST(request: Request) {
  const parsed = studyEntry.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return answer(400);
  const grid = decode(parsed.data.grid);
  if (!grid || isBlank(grid)) return answer(400);
  const saved = await table({ method: "POST", body: JSON.stringify(parsed.data) });
  return answer(saved?.ok ? 204 : 502);
}
