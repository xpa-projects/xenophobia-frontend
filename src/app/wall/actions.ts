"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearMemberToken, memberFetch } from "@/lib/member-session";
import type { MemberActionState } from "@/types/member";

/**
 * Server Actions of the members wall (spec member-wall). They only forward to the backend and hand back
 * its message; limits, permissions and who is who are decided there. Bound in the server components.
 */

type BackendError = { message?: string | string[]; fields?: Record<string, string> };

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

async function send(path: string, method: string, body: unknown, success?: string): Promise<MemberActionState> {
  let response: Response;
  try {
    response = await memberFetch(`/api/member/wall${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    return { ok: false, message: "目前無法連線，請稍後再試" };
  }
  if (response.status === 401) {
    await clearMemberToken();
    redirect("/member/login");
  }
  // The member must first agree to renewed terms, which the member page asks for.
  if (response.status === 428) redirect("/member");
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as BackendError;
    const message = Array.isArray(error.message) ? error.message.join("；") : error.message;
    return { ok: false, message: message || "操作失敗，請稍後再試", fields: error.fields };
  }
  revalidatePath("/wall", "layout");
  return { ok: true, message: success };
}

const thread = (postId: string) => `/${encodeURIComponent(postId)}`;

/** A refused form gets back what was typed (React resets it after the action). */
const keep = (state: MemberActionState, values: Record<string, string>) => (state.ok ? state : { ...state, values });

export async function postWallAction(_: MemberActionState, form: FormData): Promise<MemberActionState> {
  const values = { kind: text(form, "kind"), text: text(form, "text"), anonymous: text(form, "anonymous") };
  const body = { ...values, anonymous: values.anonymous === "on" };
  return keep(await send("", "POST", body, "已貼上塗鴉牆，排在「最新」的第一則。"), values);
}

export async function replyWallAction(
  postId: string,
  _: MemberActionState,
  form: FormData,
): Promise<MemberActionState> {
  const values = { text: text(form, "text"), anonymous: text(form, "anonymous") };
  const quoteReplyId = text(form, "quoteReplyId");
  const body = { text: values.text, anonymous: values.anonymous === "on", ...(quoteReplyId ? { quoteReplyId } : {}) };
  return keep(await send(`${thread(postId)}/replies`, "POST", body, "已送出回覆。"), values);
}

/** The pressed button's value: "like", "dislike", or "" to take the vote back. */
export async function voteWallAction(postId: string, _: MemberActionState, form: FormData): Promise<MemberActionState> {
  const raw = text(form, "vote");
  return send(`${thread(postId)}/vote`, "PUT", { vote: raw === "like" || raw === "dislike" ? raw : null });
}

/** Reports a message, or one of its replies when `replyId` is given. */
export async function reportWallAction(
  postId: string,
  replyId: string | null,
  _: MemberActionState,
  form: FormData,
): Promise<MemberActionState> {
  const values = { category: text(form, "category"), detail: text(form, "detail") };
  const body = replyId ? { ...values, replyId } : values;
  return keep(await send(`${thread(postId)}/reports`, "POST", body, "已收到檢舉，管理員會盡快處理"), values);
}

/** Shows the nickname on one's own adopted anonymous wish, for good. */
export async function revealWallAction(postId: string): Promise<MemberActionState> {
  return send(`${thread(postId)}/reveal`, "POST", undefined, "已公開暱稱。");
}
