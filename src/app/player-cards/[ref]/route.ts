import { forwardedForHeader } from "@/lib/forwarded-for";
import { clearMemberToken, memberToken } from "@/lib/member-session";
import { backendBaseUrl } from "@/lib/public-content-client";

/**
 * Same-site relay for a player card (GET /player-cards/<cardRef>, spec player-card 打開玩家名片): the card
 * opens from any list and is read only then. Anyone may read one; with the httpOnly member cookie the
 * backend adds how the viewer stands with the member. No rule lives here: the answer is passed on as it is.
 * A GET changes nothing, so no Origin check is needed.
 */
export async function GET(_request: Request, { params }: RouteContext<"/player-cards/[ref]">): Promise<Response> {
  const { ref } = await params;
  const token = await memberToken();
  let answer: Response;
  try {
    answer = await fetch(new URL(`/api/player-cards/${encodeURIComponent(ref)}`, backendBaseUrl()), {
      headers: { ...(await forwardedForHeader()), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      cache: "no-store",
    });
  } catch {
    return json({ message: "目前無法連線，請稍後再試" }, 502);
  }
  // A public read never answers 401 for a dead token; this only guards an older backend.
  if (answer.status === 401) await clearMemberToken();
  const body = await answer.json().catch(() => ({ message: "名片暫時無法載入" }));
  return json(body, answer.ok ? 200 : answer.status);
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
