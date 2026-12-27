import { decode, isBlank } from "@/lib/grid";
import { studyEntry } from "@/lib/study";

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  const parsed = studyEntry.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return answer(400);
  const grid = decode(parsed.data.grid);
  if (!grid || isBlank(grid)) return answer(400);
  const { STUDY_URL, STUDY_KEY } = process.env;
  if (!STUDY_URL || !STUDY_KEY) return answer(503);
  const saved = await fetch(STUDY_URL, {
    method: "POST",
    headers: { apikey: STUDY_KEY, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify(parsed.data),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  return answer(saved?.ok ? 204 : 502);
}
