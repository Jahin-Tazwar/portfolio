// GET /api/codeforces: the public submission history of one Codeforces handle, trimmed to the fields
// the page draws. Netlify's CDN keeps each answer for 30 minutes and serves a stale copy for up to a
// day while it refreshes, so visitors never trigger more than one Codeforces call per half hour
// (Codeforces asks for at most one call every two seconds). Ratings are never requested or returned.
const HANDLE = 'tazwarjahin';
const COUNT = 1000;

function trim(s) {
  const p = s.problem || {};
  return {
    id: s.id, contestId: s.contestId, creationTimeSeconds: s.creationTimeSeconds,
    verdict: s.verdict, programmingLanguage: s.programmingLanguage,
    passedTestCount: s.passedTestCount || 0,
    author: { participantType: (s.author && s.author.participantType) || '' },
    problem: { contestId: p.contestId, index: p.index, name: p.name, tags: p.tags || [] }
  };
}

export default async () => {
  const url = `https://codeforces.com/api/user.status?handle=${HANDLE}&from=1&count=${COUNT}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'portfolio-activity/1.0' } });
    const body = await res.json();
    if (body.status !== 'OK') throw new Error(body.comment || 'Codeforces said no');
    return Response.json(
      { handle: HANDLE, requested: COUNT, fetchedAt: Date.now(), result: body.result.map(trim) },
      { headers: {
          'Netlify-CDN-Cache-Control': 'public, durable, max-age=1800, stale-while-revalidate=86400',
          'Cache-Control': 'public, max-age=300'
        } }
    );
  } catch (err) {
    // a short-lived error, so the next visitor tries again instead of reading a cached failure
    return Response.json({ error: 'unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
};

export const config = { path: '/api/codeforces' };
