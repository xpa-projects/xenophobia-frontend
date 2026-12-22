import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import type { RaceEventDetail } from "@/types/race-event";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { cn } from "@/lib/utils";
import { toTaipeiLocal } from "@/utils/race-event";
import { ChatAdminGuide } from "./chat-admin";
import { ConfirmedStepForm, ExtendRaceEventForm, RaceEventStepForm, type EventFormAction } from "./event-forms";

/** The management area's frame, the same before and during the event. */
export const MANAGE_PANEL = "rounded-sm border border-line bg-surface p-5 md:p-6";

/** What a starting server means, in the 開服 confirmation (the header's and the panel's). */
export function StartConfirmText() {
  return (
    <>
      <p>伺服器會以目前的名單與規則開服，開服後就不能再改設定檔、所屬派對或歡迎訊息。</p>
      <p>開服失敗時賽事會回到「名單已鎖定」，可以再試一次。</p>
    </>
  );
}

const foldSummary = cn(
  "flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-lead text-ink [&::-webkit-details-marker]:hidden",
  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
);

/** The arrow of a folded block, turning when it opens (a flex summary has no marker of its own). */
function FoldArrow() {
  return (
    <ChevronDown
      aria-hidden="true"
      className="size-5 shrink-0 text-ink-secondary transition-transform group-open:rotate-180 motion-reduce:transition-none"
    />
  );
}

/**
 * 管理 before the server starts (spec race-events「準備階段的管理區」): the same frame as while live, in three
 * layers. The steps of the flow show at once (鎖定名單; 開服 behind a confirmation, beside 解除鎖定; a timed
 * event's end); the event's settings and the chat admin's guide are native `<details>`, folded by default, so
 * the area stays short however many drivers sign up (they are managed on the sign-up list). Works without
 * JavaScript; the page's refresh re-renders without remounting, so a block opened by hand stays open.
 */
export function PrepareManagePanel({
  event,
  lock,
  start,
  unlock,
  extend,
  finish,
  settings,
}: {
  event: RaceEventDetail;
  lock: EventFormAction;
  start: EventFormAction;
  unlock: EventFormAction;
  extend: EventFormAction;
  finish: EventFormAction;
  /** The name, mock, profile, party and welcome forms. */
  settings: ReactNode;
}) {
  const chat = event.viewer.chatAdmin;
  return (
    <div className={cn(MANAGE_PANEL, "flex flex-col gap-6")} data-prepare-manage>
      <section aria-labelledby="event-flow" className="flex flex-col gap-4">
        <h3 id="event-flow" className="text-lead text-ink">
          流程
        </h3>
        {event.status === "registering" && (
          <RaceEventStepForm id="event-lock" action={lock} label="鎖定名單" tone="primary" />
        )}
        {event.status === "locked" && (
          <div className="flex flex-wrap items-start gap-4">
            <ConfirmedStepForm id="event-start" action={start} label="開服" confirmLabel="確認開服" tone="primary">
              <StartConfirmText />
            </ConfirmedStepForm>
            <RaceEventStepForm id="event-unlock" action={unlock} label="解除鎖定" />
          </div>
        )}
        {event.status === "scheduled" && (
          <div className="flex flex-col gap-6">
            <p className="text-body text-ink-secondary">時間到網站會自動開服。</p>
            <TimedControls event={event} extend={extend} finish={finish} />
          </div>
        )}
      </section>
      {settings && (
        <details className="group border-t border-line-subtle pt-6" data-manage-settings>
          <summary className={foldSummary}>
            <FoldArrow />
            賽事設定<span className="text-caption text-ink-muted">名稱、設定檔、所屬派對、歡迎訊息</span>
          </summary>
          <div className="mt-6 flex flex-col gap-8">{settings}</div>
        </details>
      )}
      {chat && (
        <details className="group border-t border-line-subtle pt-6" data-manage-chat>
          <summary className={foldSummary}>
            <FoldArrow />
            聊天室管理員
          </summary>
          <div className="mt-6">
            {/* The summary is no heading, so the guide's blocks sit one level under 管理. */}
            <ChatAdminGuide chat={chat} headingLevel={3} />
          </div>
        </details>
      )}
    </div>
  );
}

/**
 * 管理 while the server is up (spec race-events「進行中的管理區」): the chat commands a host needs during the race
 * take the room, the steps that end it stand apart beside them (below on narrow screens), each behind a
 * confirmation. The actions arrive bound by the page.
 */
export function LiveManagePanel({
  event,
  abort,
  extend,
  finish,
  rename,
}: {
  event: RaceEventDetail;
  abort: EventFormAction;
  extend: EventFormAction;
  finish: EventFormAction;
  /** The name form, folded under the controls (spec race-events「修改賽事名稱」). */
  rename?: ReactNode;
}) {
  const chat = event.viewer.chatAdmin;
  return (
    <div
      className={cn(MANAGE_PANEL, "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-10")}
      data-live-manage
    >
      {chat && (
        <section aria-labelledby="event-chat" className="flex min-w-0 flex-col gap-4">
          <h3 id="event-chat" className="text-lead text-ink">
            聊天室管理員
          </h3>
          <ChatAdminGuide chat={chat} />
        </section>
      )}
      <section
        aria-labelledby="event-control"
        className="flex min-w-0 flex-col gap-6 border-line-subtle max-lg:not-first:border-t max-lg:not-first:pt-6 lg:not-first:border-l lg:not-first:pl-10"
      >
        <h3 id="event-control" className="text-lead text-ink">
          賽事控制
        </h3>
        <TimedControls event={event} extend={extend} finish={finish} />
        <ConfirmedStepForm
          id="event-abort"
          action={abort}
          label="中止賽事"
          confirmLabel="確認中止"
          note={event.kind === "race" ? "正賽跑完所有節次會自動結束，不用按中止。" : "要正常收場請用「提早結束」。"}
        >
          <p>伺服器會立刻關閉，場上的車手都會斷線，中止後不能恢復。</p>
        </ConfirmedStepForm>
        {rename && (
          <details className="group border-t border-line-subtle pt-6" data-manage-rename>
            <summary className={foldSummary}>
              <FoldArrow />
              賽事名稱
            </summary>
            <div className="mt-6">{rename}</div>
          </details>
        )}
      </section>
    </div>
  );
}

/** A timed event's end, before and while it runs: extend it, or end it now. Nothing for a race. */
export function TimedControls({
  event,
  extend,
  finish,
}: {
  event: RaceEventDetail;
  extend: EventFormAction;
  finish: EventFormAction;
}): ReactNode {
  if (event.kind !== "timed" || !event.endsAt) return null;
  return (
    <>
      <div className="flex flex-col gap-4">
        <p className="text-body text-ink-secondary">
          目前的結束時間：<span className="text-ink">{formatTaipeiDateTime(event.endsAt)}</span>
        </p>
        <ExtendRaceEventForm action={extend} endsAt={toTaipeiLocal(event.endsAt)} />
      </div>
      <ConfirmedStepForm id="event-finish" action={finish} label="提早結束" confirmLabel="確認結束">
        <p>計時賽會現在結束並關閉伺服器，已完成的圈都會留在成績裡。</p>
      </ConfirmedStepForm>
    </>
  );
}
