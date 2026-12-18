import type { ReactNode } from "react";
import type { RaceEventDetail } from "@/types/race-event";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { toTaipeiLocal } from "@/utils/race-event";
import { ChatAdminGuide } from "./chat-admin";
import { ConfirmedStepForm, ExtendRaceEventForm, type EventFormAction } from "./event-forms";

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
}: {
  event: RaceEventDetail;
  abort: EventFormAction;
  extend: EventFormAction;
  finish: EventFormAction;
}) {
  const chat = event.viewer.chatAdmin;
  return (
    <div
      className="grid gap-8 rounded-sm border border-line bg-surface p-5 md:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-10"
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
