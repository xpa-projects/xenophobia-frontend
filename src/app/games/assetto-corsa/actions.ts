"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearMemberToken, memberFetch } from "@/lib/member-session";
import type { RaceEventActionState } from "@/types/race-event";
import { parseEntryChoice } from "@/utils/race-event";
import { eventRulesPayload, formFieldErrors, formValues } from "@/utils/race-profile-form";

/**
 * Server Actions for racing events (spec race-events). They only forward the form and hand back the backend's
 * message and fields; who may do what is decided there. Pages bind the ids in.
 */

type BackendError = { message?: string | string[]; fields?: Record<string, string> };
const UNREACHABLE: RaceEventActionState = { ok: false, message: "目前無法連線，請稍後再試" };
const BASE = "/api/race-events";

const valuesOf = (form: FormData) =>
  Object.fromEntries(
    [...form.entries()].filter(([name]) => !name.startsWith("$ACTION")).map(([k, v]) => [k, String(v)]),
  );

async function send(path: string, init: RequestInit): Promise<Response | null> {
  try {
    return await memberFetch(path, init);
  } catch {
    return null;
  }
}

async function refused(response: Response, form?: FormData): Promise<RaceEventActionState> {
  if (response.status === 401) {
    await clearMemberToken();
    redirect("/member/login");
  }
  if (response.status === 428) redirect("/member");
  const body = (await response.json().catch(() => ({}))) as BackendError;
  const message = Array.isArray(body.message) ? body.message.join("；") : body.message;
  return {
    ok: false,
    message: message || "操作失敗，請稍後再試",
    fields: body.fields,
    values: form ? valuesOf(form) : undefined,
  };
}

function refresh(id: string) {
  revalidatePath("/games/assetto-corsa");
  revalidatePath(`/games/assetto-corsa/events/${id}`);
}

/** The form lists every car; their ids, in order, ride along as one hidden field. */
const carIdsOf = (form: FormData) =>
  String(form.get("carIds") ?? "")
    .split(",")
    .filter(Boolean);

/** A refused rules form: its message, the fields mapped back onto the form, and what was typed. */
async function refusedRules(response: Response, form: FormData, sentCars: string[]): Promise<RaceEventActionState> {
  const state = await refused(response, form);
  return { ...state, fields: formFieldErrors(state.fields, sentCars), values: formValues(form) };
}

/**
 * Opening an event with its rules (spec race-events「開場時調整規則」「這次的調整」): the event's fields, the rules
 * as the profile form sends them, where they came from and how this change is saved.
 */
export async function createRaceEventAction(_: RaceEventActionState, form: FormData): Promise<RaceEventActionState> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const { payload, sentCars } = eventRulesPayload(formValues(form), carIdsOf(form));
  const body = {
    ...payload,
    serverId: text("serverId"),
    title: text("title"),
    ...(text("startsAt") ? { startsAt: text("startsAt") } : {}),
    ...(text("endsAt") ? { endsAt: text("endsAt") } : {}),
    ...(text("partyId") ? { partyId: text("partyId") } : {}),
    // A mock race only when ticked (spec race-events「模擬賽」); the backend refuses it on a timed event.
    ...(form.get("mock") === "on" ? { mock: true } : {}),
    // Always sent: omitted would mean the default message, while blank means none.
    welcomeTemplateId: text("welcomeTemplateId") || null,
  };
  const response = await send(BASE, { method: "POST", body: JSON.stringify(body) });
  if (!response) return { ...UNREACHABLE, values: formValues(form) };
  if (!response.ok) return refusedRules(response, form, sentCars);
  const created = (await response.json()) as { id: string };
  revalidatePath("/games/assetto-corsa");
  revalidatePath("/games/assetto-corsa/profiles");
  redirect(`/games/assetto-corsa/events/${created.id}`);
}

/** Changing an event's rules before the server starts (spec race-events「開服前修改規則」); back to the event after. */
export async function setRaceEventRulesAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const { payload, sentCars } = eventRulesPayload(formValues(form), carIdsOf(form));
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/rules`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (!response) return { ...UNREACHABLE, values: formValues(form) };
  if (!response.ok) return refusedRules(response, form, sentCars);
  refresh(id);
  revalidatePath("/games/assetto-corsa/profiles");
  redirect(`/games/assetto-corsa/events/${id}`);
}

export async function joinRaceEventAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const response = await send(`${BASE}/${encodeURIComponent(id)}/entry`, {
    method: "POST",
    body: JSON.stringify(parseEntryChoice(String(form.get("entry") ?? ""))),
  });
  if (!response) return UNREACHABLE;
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: "已報名" };
}

export async function leaveRaceEventAction(id: string): Promise<RaceEventActionState> {
  const response = await send(`${BASE}/${encodeURIComponent(id)}/entry`, { method: "DELETE" });
  if (!response) return UNREACHABLE;
  if (!response.ok) return refused(response);
  refresh(id);
  return { ok: true, message: "已取消報名" };
}

const STEP_TEXT = {
  lock: "名單已鎖定",
  unlock: "已解除鎖定",
  start: "已送出開服，等待伺服器就緒",
  abort: "已中止賽事",
  finish: "已結束計時賽",
} as const;

export async function manageRaceEventAction(
  id: string,
  step: keyof typeof STEP_TEXT,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  void form;
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/${step}`, { method: "POST" });
  if (!response) return UNREACHABLE;
  if (!response.ok) return refused(response);
  refresh(id);
  return { ok: true, message: STEP_TEXT[step] };
}

export async function extendRaceEventAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/ends-at`, {
    method: "PUT",
    body: JSON.stringify({ endsAt: String(form.get("endsAt") ?? "") }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: "已延長結束時間" };
}

/** Moves the event to another party, or to none; drivers not on the new party are signed up there. */
export async function setRaceEventPartyAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const partyId = String(form.get("partyId") ?? "").trim();
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/party`, {
    method: "PUT",
    body: JSON.stringify({ partyId: partyId || null }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  const { registered } = (await response.json()) as { registered: number };
  refresh(id);
  return { ok: true, message: registered > 0 ? `已更改所屬派對，並幫 ${registered} 位車手報名派對` : "已更改所屬派對" };
}

/** Another welcome message, or none, before the server starts (spec race-server-chat). */
export async function setRaceEventWelcomeAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/welcome`, {
    method: "PUT",
    body: JSON.stringify({ welcomeTemplateId: String(form.get("welcomeTemplateId") ?? "") || null }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: "已更改歡迎訊息" };
}

/** Marks the race as a mock race or back, before the server starts (spec race-events「模擬賽」). */
export async function setRaceEventMockAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const mock = form.get("mock") === "on";
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/mock`, {
    method: "PUT",
    body: JSON.stringify({ mock }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: mock ? "已改為模擬賽" : "已改為正賽" };
}

/** The host renaming their event until it ends (spec race-events「修改賽事名稱」). */
export async function setRaceEventTitleAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const title = String(form.get("title") ?? "").trim();
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/title`, {
    method: "PUT",
    body: JSON.stringify({ title }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: `已改名為「${title}」` };
}

const entryPath = (id: string, entryId: string) =>
  `${BASE}/${encodeURIComponent(id)}/manage/entries/${encodeURIComponent(entryId)}`;

/** The host assigning a driver's car and skin (spec race-events「主辦指定車手的車」). */
export async function assignRaceEntryAction(
  id: string,
  entryId: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const response = await send(entryPath(id, entryId), {
    method: "PUT",
    body: JSON.stringify(parseEntryChoice(String(form.get("entry") ?? ""))),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: "已指定車" };
}

/** Clearing an assignment; the car stays. */
export async function unassignRaceEntryAction(id: string, entryId: string): Promise<RaceEventActionState> {
  const response = await send(`${entryPath(id, entryId)}/assignment`, { method: "DELETE" });
  if (!response) return UNREACHABLE;
  if (!response.ok) return refused(response);
  refresh(id);
  return { ok: true, message: "已解除指定" };
}

/** The host adding a member by number with an assigned car (spec race-events「主辦代報名」). */
export async function addRaceEntryAction(
  id: string,
  _: RaceEventActionState,
  form: FormData,
): Promise<RaceEventActionState> {
  const response = await send(`${BASE}/${encodeURIComponent(id)}/manage/entries`, {
    method: "POST",
    body: JSON.stringify({
      memberNumber: String(form.get("memberNumber") ?? "").trim(),
      ...parseEntryChoice(String(form.get("entry") ?? "")),
    }),
  });
  if (!response) return { ...UNREACHABLE, values: valuesOf(form) };
  if (!response.ok) return refused(response, form);
  refresh(id);
  return { ok: true, message: "已代報名" };
}
