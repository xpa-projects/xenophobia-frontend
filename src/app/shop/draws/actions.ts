"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearMemberToken, memberFetch } from "@/lib/member-session";
import type { DrawActionState, DrawResult } from "@/types/avatar-draw";

type BackendError = { message?: string | string[]; fields?: Record<string, string> };

/**
 * One draw from a pool, or several at once (spec avatar-draws 抽獎與扣點, 連抽); the pool's id is bound in
 * the page. The form sends back the price, the draw number and the count the member saw, plus the part
 * picked with the 大保底; the backend refuses any that is out of date without taking points.
 */
export async function drawAvatarPartAction(
  poolId: string,
  _: DrawActionState,
  form: FormData,
): Promise<DrawActionState> {
  const partId = String(form.get("partId") ?? "");
  const count = Number(form.get("count") ?? 1);
  let response: Response;
  try {
    response = await memberFetch(`/api/member/avatar-draws/${encodeURIComponent(poolId)}`, {
      method: "POST",
      body: JSON.stringify({
        price: Number(form.get("price")),
        number: Number(form.get("number")),
        ...(count > 1 ? { count } : {}),
        ...(partId ? { partId } : {}),
      }),
    });
  } catch {
    return { ok: false, message: "目前無法連線，請重新整理確認結果後再試" };
  }
  if (response.status === 401) {
    await clearMemberToken();
    redirect("/member/login");
  }
  // The member must first agree to renewed terms, which the member page asks for.
  if (response.status === 428) redirect("/member");
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as BackendError;
    const message = Array.isArray(body.message) ? body.message.join("；") : body.message;
    // The price, the progress or the pool changed: show it as it is now, beside the reason.
    if (response.status === 409) revalidatePath("/shop/draws", "layout");
    return { ok: false, message: message || "抽獎失敗，請稍後再試", fields: body.fields };
  }
  const { results, stopped } = (await response.json()) as { results: DrawResult[]; stopped: string | null };
  // The whole layout: the header badge shows the points.
  revalidatePath("/", "layout");
  return { ok: true, results, stopped };
}
