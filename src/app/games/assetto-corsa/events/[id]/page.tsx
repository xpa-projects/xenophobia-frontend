import type { Metadata } from "next";
import { UserCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { MetaLabel } from "@/components/brand/meta-label";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { GuideButton } from "@/components/guide/guide-button";
import { MatchAutoRefresh } from "@/components/match/veto-live";
import { Countdown } from "@/components/party/countdown";
import { DriverList, DriverRow, type DriverColumn } from "@/components/racing/driver-row";
import { ChatAdminGuide } from "@/components/racing/chat-admin";
import { LiveManagePanel, PrepareManagePanel, StartConfirmText } from "@/components/racing/live-manage";
import { LiveRaceSection } from "@/components/racing/live-race";
import { PrepareList } from "@/components/racing/prepare-list";
import { RaceEventStatusBadge } from "@/components/racing/race-event-status-badge";
import { MOCK_RACE_NOTE, MockRaceBadge, raceKindText } from "@/components/racing/mock-race-badge";
import { RuleCarsTable, RuleGroupList } from "@/components/racing/rule-tables";
import {
  AddEntryButton,
  AssignCarButton,
  ConfirmedStepForm,
  JoinRaceEventForm,
  RaceEventMockForm,
  RaceEventTitleForm,
  RaceEventPartyForm,
  RaceEventStepForm,
  RaceEventWelcomeForm,
  ReapplyProfileForm,
} from "@/components/racing/event-forms";
import { fetchMemberProfile, fetchRaceEvent, fetchRaceEventOptions } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchGuide } from "@/lib/public-content-client";
import { cn } from "@/lib/utils";
import type { Guide } from "@/types/guide";
import type { RaceEventDetail, RaceEventOptions } from "@/types/race-event";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { lapBoardHref } from "@/utils/lap-board";
import { mediaUrl } from "@/utils/media";
import {
  entryChoiceGroups,
  entryChoiceOf,
  entryCards,
  eventPreviewText,
  keepsRefreshing,
  lapTime,
  REAPPLY_STATUSES,
  eventPhase,
  nextStepText,
  orderSessions,
  SESSION_TEXT,
  toTaipeiLocal,
} from "@/utils/race-event";
import {
  addRaceEntryAction,
  assignRaceEntryAction,
  extendRaceEventAction,
  joinRaceEventAction,
  leaveRaceEventAction,
  manageRaceEventAction,
  reapplyRaceEventProfileAction,
  setRaceEventMockAction,
  setRaceEventTitleAction,
  setRaceEventPartyAction,
  setRaceEventWelcomeAction,
  unassignRaceEntryAction,
} from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const path = `/games/assetto-corsa/events/${id}`;
  const event = await fetchRaceEvent(id);
  if (!event) {
    return pageMetadata({ title: "找不到賽事", description: "找不到這場 Assetto Corsa 賽事。", path });
  }
  return pageMetadata({
    title: `${event.code} ${event.title}`,
    description: eventPreviewText(event),
    path,
    image: event.trackImageUrl ? { url: mediaUrl(event.trackImageUrl), alt: `${event.trackName} 賽道` } : null,
  });
}

/**
 * The snapshot's rules (spec race-events「成績頁」): four groups side by side as description lists, then the cars
 * with their BOP as a table. `headingLevel` drops a level inside the folded block of a finished event.
 */
function RulesSection({ event, folded = false }: { event: RaceEventDetail; folded?: boolean }) {
  return (
    <section aria-labelledby="event-rules" className={folded ? "mt-6" : "mt-section-tight"}>
      {folded ? (
        <h3 id="event-rules" className="text-lead text-ink">
          規則
        </h3>
      ) : (
        <Heading level={2} id="event-rules">
          規則
        </Heading>
      )}
      <RuleGroupList
        rules={event.rules}
        profileName={event.profileName}
        headingLevel={folded ? "h4" : "h3"}
        idPrefix="rules"
        className="mt-4 md:grid-cols-2 xl:grid-cols-4"
      />
      <div className="mt-6">
        <RuleCarsTable cars={event.rules.cars} />
      </div>
      {event.trackId && (
        <p className="mt-4 text-body">
          <TextLink href={lapBoardHref(event.trackId)}>本賽道計時排行</TextLink>
        </p>
      )}
    </section>
  );
}

const JOIN_NOTES: Record<RaceEventDetail["kind"], string> = {
  race: "請用在會員頁綁定的 Steam 帳號加入，伺服器會給你報名時選的車。出現「handshake failed」多半是目前登入的 Steam 帳號和報名時不同。",
  timed:
    "計時賽不用報名：進伺服器時挑一台還有空位的車，中途離開再回來可以換車。請用在會員頁綁定的 Steam 帳號加入，圈速才會算進你的計時排行；沒有空位時會出現「handshake failed」。",
};

function Join({ join, kind }: { join: NonNullable<RaceEventDetail["viewer"]["join"]>; kind: RaceEventDetail["kind"] }) {
  return (
    <section aria-labelledby="event-join" className="mt-section-tight border-l-2 border-signal pl-4">
      <Heading level={2} id="event-join">
        加入伺服器
      </Heading>
      <p className="mt-3">
        <a
          href={join.link}
          className="cta-primary inline-flex items-center rounded-sm bg-cta px-5 py-3 text-body font-medium text-cta-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          用 Content Manager 加入
        </a>
      </p>
      <dl className="mt-4 grid gap-x-8 gap-y-2 text-body sm:grid-cols-[8rem_1fr]">
        <dt className="text-ink-muted">位址</dt>
        <dd className="font-mono">{join.address}</dd>
        <dt className="text-ink-muted">HTTP 埠</dt>
        <dd className="font-mono">{join.httpPort}</dd>
        <dt className="text-ink-muted">密碼</dt>
        <dd className="font-mono">{join.password}</dd>
      </dl>
      <p className="mt-4 text-caption text-ink-secondary">
        {JOIN_NOTES[kind]}連結沒反應時，在 Content Manager 手動輸入上面的位址、HTTP 埠與密碼。
      </p>
    </section>
  );
}

/** A timed line's best clean lap: 「—」 (sr-only 沒有不切彎的圈) when every lap was cut. */
function BestLap({ ms }: { ms: number | null }) {
  if (ms === null)
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">沒有不切彎的圈</span>
      </>
    );
  return <span className="font-mono">{lapTime(ms)}</span>;
}

const TIMED_COLUMNS: DriverColumn[] = [
  { key: "car", label: "車種", width: "minmax(0,1.2fr)" },
  { key: "best", label: "最快圈", width: "6rem", numeric: true },
  { key: "laps", label: "圈數", width: "3.5rem", numeric: true },
];

/**
 * A timed event's one list (spec race-events 成績頁, race-driver-display): a driver row per driver and car, the
 * best lap without a cut and every lap run, the same while running and once over. Ordered by the backend.
 */
function TimedStandingsSection({ lines }: { lines: NonNullable<RaceEventDetail["timedStandings"]> }) {
  if (lines.length === 0) return null;
  return (
    <section aria-labelledby="event-results" className="mt-section-tight">
      <Heading level={2} id="event-results">
        計時成績
      </Heading>
      <DriverList label="計時成績" columns={TIMED_COLUMNS} ranked className="mt-6">
        {lines.map((line, index) => (
          <DriverRow
            key={`${line.name}-${line.carName}-${index}`}
            ranked
            place={line.position}
            looks={line}
            nickname={line.name}
            cells={[
              { column: TIMED_COLUMNS[0], value: line.carName },
              { column: TIMED_COLUMNS[1], value: <BestLap ms={line.bestLapMs} /> },
              { column: TIMED_COLUMNS[2], value: <span className="font-mono">{line.laps}</span> },
            ]}
          />
        ))}
      </DriverList>
      <p className="mt-3 text-caption text-ink-muted">最快圈不算切彎的圈；圈數包含切彎的圈。</p>
    </section>
  );
}

/** 「正賽・Spa・AC #1・開場者 阿明」 under the title. */
function eventDescription(event: RaceEventDetail): string {
  return `${raceKindText(event)}・${event.rules.track.name}・${event.serverName}・開場者 ${event.hostName}`;
}

/** Driver-row columns (spec race-driver-display): a session's results and the sign-ups. */
const RESULT_COLUMNS: DriverColumn[] = [
  { key: "car", label: "車種", width: "minmax(0,1.2fr)" },
  { key: "laps", label: "圈數", width: "3.5rem", numeric: true },
  { key: "total", label: "總時間", width: "7rem", numeric: true },
  { key: "best", label: "最快圈", width: "6rem", numeric: true },
];
const ENTRY_COLUMNS: DriverColumn[] = [{ key: "car", label: "車種・車漆", width: "minmax(0,1.2fr)" }];

function ResultsSection({ event }: { event: RaceEventDetail }) {
  if (event.timedStandings) return <TimedStandingsSection lines={event.timedStandings} />;
  if (event.results.length === 0 && event.didNotStart.length === 0) return null;
  const racesOf = event.results.filter((session) => session.sessionType === "RACE").length;
  return (
    <section aria-labelledby="event-results" className="mt-section-tight">
      <Heading level={2} id="event-results">
        成績
      </Heading>
      {orderSessions(event.results).map((session) => {
        const title = `${SESSION_TEXT[session.sessionType] ?? session.sessionType}${
          session.sessionType === "RACE" && racesOf > 1 ? ` ${session.index}` : ""
        }`;
        const headingId = `event-results-${session.sessionType.toLowerCase()}-${session.index}`;
        return (
          <section key={`${session.sessionType}-${session.index}`} aria-labelledby={headingId} className="mt-6">
            <h3 id={headingId} className="mb-2 text-lead text-ink">
              {title}
            </h3>
            <DriverList label={`${title}成績`} columns={RESULT_COLUMNS} ranked>
              {session.rows.map((row) => (
                <DriverRow
                  key={row.rowId}
                  ranked
                  place={row.position}
                  placeText={row.dsq ? "DSQ" : undefined}
                  looks={row}
                  nickname={row.name}
                  under={
                    row.penalties.length > 0 && (
                      <ul className="text-caption text-warning">
                        {row.penalties.map((penalty) => (
                          <li key={penalty.id}>
                            <span className="sr-only">判罰：</span>
                            {penalty.label}：{penalty.reason}
                          </li>
                        ))}
                      </ul>
                    )
                  }
                  cells={[
                    { column: RESULT_COLUMNS[0], value: row.carName },
                    { column: RESULT_COLUMNS[1], value: <span className="font-mono">{row.laps}</span> },
                    { column: RESULT_COLUMNS[2], value: <span className="font-mono">{lapTime(row.totalTimeMs)}</span> },
                    { column: RESULT_COLUMNS[3], value: <span className="font-mono">{lapTime(row.bestLapMs)}</span> },
                  ]}
                />
              ))}
            </DriverList>
          </section>
        );
      })}
      {event.didNotStart.length > 0 && (
        <section aria-labelledby="event-did-not-start" className="mt-6">
          <h3 id="event-did-not-start" className="mb-2 text-lead text-ink">
            未出賽
          </h3>
          <DriverList label="未出賽" columns={[]} ranked={false}>
            {event.didNotStart.map((driver) => (
              <DriverRow key={driver.nickname} looks={driver} nickname={driver.nickname} cells={[]} />
            ))}
          </DriverList>
        </section>
      )}
    </section>
  );
}

/**
 * The profiles the host may reapply, as the open form lists them (only while the backend allows it, and only of
 * the same kind; the backend still checks everything). Null hides the form: not a manager, too late, or the
 * options were refused.
 */
/** Before the server starts, what a manager may change: the profile to reapply, the party, the welcome message. */
type ManageChoices = { profiles: { id: string; label: string }[] } & Pick<
  RaceEventOptions,
  "parties" | "welcomeTemplates"
>;

async function manageChoices(event: RaceEventDetail): Promise<ManageChoices | null> {
  if (!event.viewer.canManage || !REAPPLY_STATUSES.includes(event.status)) return null;
  const options = await fetchRaceEventOptions();
  if (options.status !== "ok") return null;
  return {
    profiles: options.data.profiles
      .filter((profile) => profile.timeAttack === (event.kind === "timed"))
      .map((profile) => ({
        id: profile.id,
        label: `${profile.name}（${profile.visibility === "private" ? "私人" : "共用"}・${profile.trackName ?? "賽道已不在清單"}）`,
      })),
    parties: options.data.parties,
    welcomeTemplates: options.data.welcomeTemplates,
  };
}

/** A signed-in member not on the event's party: sign up there first (spec race-events「派對賽事限派對參加者報名」). */
function PartyRequiredNote({ party, goal }: { party: RaceEventDetail["party"]; goal: string }) {
  if (!party) return null;
  return (
    <p role="note" className="mt-6 text-body text-ink-secondary" data-party-required>
      這場賽事屬於「{party.title}」，請先<TextLink href={`/party/${party.id}`}>報名派對</TextLink>，才能{goal}。
    </p>
  );
}

/**
 * Whether the host manages the sign-ups on the list itself (spec race-events「指定與代報名的操作畫面」): a race,
 * registering or locked, for whoever manages it. The backend still checks everything.
 */
function managesEntries(event: RaceEventDetail): boolean {
  return event.viewer.canManage && event.kind === "race" && ["registering", "locked"].includes(event.status);
}

/**
 * The sign-up list, with the form while registering (race events only). For the host (`managesEntries()`),
 * 代報名 beside the heading and each row's 指定車／改車 and 解除指定 outside its player frame.
 */
function EntrySection({
  event,
  signedIn,
  folded = false,
}: {
  event: RaceEventDetail;
  signedIn: boolean;
  folded?: boolean;
}) {
  if (event.kind !== "race") return null;
  const manage = !folded && managesEntries(event);
  const groups = manage ? entryChoiceGroups(entryCards(event.rules.cars, mediaUrl)) : [];
  return (
    <section aria-labelledby="event-entries" className={folded ? "mt-6" : "mt-section-tight"}>
      {folded ? (
        <h3 id="event-entries" className="text-lead text-ink">
          報名名單
        </h3>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Heading level={2} id="event-entries">
            報名名單
          </Heading>
          {manage && <AddEntryButton action={addRaceEntryAction.bind(null, event.id)} groups={groups} />}
        </div>
      )}
      <MetaLabel className="mt-2">{event.entries.length} 人</MetaLabel>
      {manage && (
        <p className="mt-2 text-caption text-ink-muted" data-assign-note>
          指定後車手不能自己換車，仍可取消報名；台數與伺服器格位上限照樣檢查。
        </p>
      )}
      {event.status === "registering" &&
        (signedIn && event.viewer.partyRequired && !event.viewer.entry ? (
          <PartyRequiredNote party={event.party} goal="報名這場賽事" />
        ) : signedIn && event.viewer.entry?.assigned ? (
          <div className="mt-6 flex flex-col gap-6">
            <p role="note" className="text-body text-ink-secondary" data-assigned-note>
              你的車由主辦指定，不能自己換車；需要換車請聯絡主辦。
            </p>
            <RaceEventStepForm id="event-leave" action={leaveRaceEventAction.bind(null, event.id)} label="取消報名" />
          </div>
        ) : signedIn ? (
          <div className="mt-6 flex flex-col gap-6">
            <JoinRaceEventForm
              action={joinRaceEventAction.bind(null, event.id)}
              cards={entryCards(event.rules.cars, mediaUrl)}
              current={event.viewer.entry ? entryChoiceOf(event.viewer.entry) : null}
            />
            {event.viewer.entry && (
              <RaceEventStepForm id="event-leave" action={leaveRaceEventAction.bind(null, event.id)} label="取消報名" />
            )}
          </div>
        ) : (
          <p className="mt-6">
            <TextLink href="/member/login">登入會員後即可報名</TextLink>
          </p>
        ))}
      {event.entries.length > 0 && (
        <DriverList label="報名名單" columns={ENTRY_COLUMNS} ranked={false} withActions={manage} className="mt-6">
          {event.entries.map((entry) => (
            <DriverRow
              // By id, so a renamed driver keeps an open dialog.
              key={entry.id}
              looks={entry}
              nickname={entry.nickname}
              under={entry.assigned && <AssignedMark />}
              cells={[{ column: ENTRY_COLUMNS[0], value: `${entry.carName}・${entry.skinName}` }]}
              actions={
                manage ? (
                  <>
                    <AssignCarButton
                      action={assignRaceEntryAction.bind(null, event.id, entry.id)}
                      entryId={entry.id}
                      nickname={entry.nickname}
                      groups={groups}
                      current={entryChoiceOf(entry)}
                      assigned={entry.assigned}
                    />
                    {entry.assigned && (
                      <RaceEventStepForm
                        id={`event-unassign-${entry.id}`}
                        action={unassignRaceEntryAction.bind(null, event.id, entry.id)}
                        label="解除指定"
                        srLabel={`：${entry.nickname}`}
                        small
                      />
                    )}
                  </>
                ) : undefined
              }
            />
          ))}
        </DriverList>
      )}
    </section>
  );
}

/** 「主辦指定」 under a sign-up (spec race-events「名單標示主辦指定」): text with an icon, never colour alone. */
function AssignedMark() {
  return (
    <span className="inline-flex items-center gap-1 text-caption text-ink-secondary" data-assigned>
      <UserCheck aria-hidden="true" className="size-3.5" />
      主辦指定
    </span>
  );
}

/** A timed event before its start: when it opens and closes, with a countdown once JavaScript runs. */
function TimedScheduleSection({ event }: { event: RaceEventDetail }) {
  if (event.kind !== "timed" || !event.startsAt || !event.endsAt) return null;
  const [startDate, startTime] = toTaipeiLocal(event.startsAt).split("T");
  return (
    <section aria-labelledby="event-schedule" className="mt-section-tight border-l-2 border-signal pl-4">
      <Heading level={2} id="event-schedule">
        開放時間
      </Heading>
      <p className="mt-3 text-body">
        {formatTaipeiDateTime(event.startsAt)} – {formatTaipeiDateTime(event.endsAt)}（台灣時間）
      </p>
      {event.status === "scheduled" && (
        <p className="mt-2 text-caption text-ink-secondary">
          距離開服 <Countdown startDate={startDate} startTime={startTime} className="font-mono text-ink" />
          ，時間到網站會自動開服，不用報名。
        </p>
      )}
    </section>
  );
}

function ManageSection({
  event,
  choices,
  guide,
}: {
  event: RaceEventDetail;
  choices: ManageChoices | null;
  guide: Guide | null;
}) {
  if (!event.viewer.canManage) return null;
  const phase = eventPhase(event.status);
  const live = phase === "live";
  const endActions = {
    extend: extendRaceEventAction.bind(null, event.id),
    finish: manageRaceEventAction.bind(null, event.id, "finish"),
  };
  const titleForm = (
    <RaceEventTitleForm action={setRaceEventTitleAction.bind(null, event.id)} title={event.title} serverUp={live} />
  );
  return (
    <section aria-labelledby="event-manage" className="mt-section-tight flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <Heading level={2} id="event-manage">
          管理
        </Heading>
        <GuideButton guide={guide} label="怎麼管理？" />
      </div>
      {phase === "prepare" && (
        <PrepareManagePanel
          event={event}
          lock={manageRaceEventAction.bind(null, event.id, "lock")}
          start={manageRaceEventAction.bind(null, event.id, "start")}
          unlock={manageRaceEventAction.bind(null, event.id, "unlock")}
          {...endActions}
          settings={
            <>
              {titleForm}
              {event.kind === "race" && (
                <RaceEventMockForm action={setRaceEventMockAction.bind(null, event.id)} mock={event.mock === true} />
              )}
              {choices && (
                <>
                  <ReapplyProfileForm
                    action={reapplyRaceEventProfileAction.bind(null, event.id)}
                    profiles={choices.profiles}
                    currentProfileId={event.viewer.profileId}
                  />
                  <RaceEventPartyForm
                    action={setRaceEventPartyAction.bind(null, event.id)}
                    parties={choices.parties}
                    currentPartyId={event.party?.id ?? null}
                  />
                  <RaceEventWelcomeForm
                    action={setRaceEventWelcomeAction.bind(null, event.id)}
                    templates={choices.welcomeTemplates}
                    currentId={event.viewer.welcomeTemplate?.id ?? null}
                  />
                </>
              )}
            </>
          }
        />
      )}
      {live && (
        <LiveManagePanel
          event={event}
          abort={manageRaceEventAction.bind(null, event.id, "abort")}
          rename={titleForm}
          {...endActions}
        />
      )}
      {phase === "over" && event.viewer.chatAdmin && (
        <section aria-labelledby="event-chat" className="flex flex-col gap-4 border-t border-line-subtle pt-6">
          <h3 id="event-chat" className="text-lead text-ink">
            聊天室管理員
          </h3>
          <ChatAdminGuide chat={event.viewer.chatAdmin} />
        </section>
      )}
    </section>
  );
}

/**
 * The host's next step under the title (spec race-events「賽事頁依階段排版」): before the server starts, the main
 * step of the status (鎖定名單; 開服 behind its confirmation; nothing to press for a timed event, which opens by
 * itself) and 前往管理 to the management area. The same actions as the area's own buttons; ids carry `header-`.
 */
function HostNextStep({ event }: { event: RaceEventDetail }) {
  if (!event.viewer.canManage || eventPhase(event.status) !== "prepare") return null;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3" data-host-next-step>
      {event.status === "registering" && (
        <RaceEventStepForm
          id="header-event-lock"
          action={manageRaceEventAction.bind(null, event.id, "lock")}
          label="鎖定名單"
          tone="primary"
        />
      )}
      {event.status === "locked" && (
        <ConfirmedStepForm
          id="header-event-start"
          action={manageRaceEventAction.bind(null, event.id, "start")}
          label="開服"
          confirmLabel="確認開服"
          tone="primary"
        >
          <StartConfirmText />
        </ConfirmedStepForm>
      )}
      <TextLink href="#event-manage" className="text-body">
        前往管理
      </TextLink>
    </div>
  );
}

/** A fixed chat admin who does not manage the event: the same part as its own block (spec race-server-chat). */
function ChatAdminSection({ event }: { event: RaceEventDetail }) {
  if (!event.viewer.chatAdmin || event.viewer.canManage) return null;
  return (
    <section aria-labelledby="event-chat" className="mt-section-tight">
      <Heading level={2} id="event-chat">
        聊天室管理員
      </Heading>
      <div className="mt-4">
        <ChatAdminGuide chat={event.viewer.chatAdmin} headingLevel={3} />
      </div>
    </section>
  );
}

/**
 * One racing event (spec race-events「賽事頁依階段排版」「成績頁」「加入伺服器」「正賽報名與挑車」): what leads
 * depends on the phase. Getting ready: the sign-ups (a race) or the opening times (timed), then 準備清單. Live:
 * how to join, managing (the host needs it during the race), 準備清單, then results so far. Over: the results, with
 * the rules and sign-ups folded away. Managing comes last in the other two.
 */
export default async function RaceEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, member] = await Promise.all([fetchRaceEvent(id), fetchMemberProfile()]);
  if (!event) notFound();
  // The guides are read only where their buttons show: 「怎麼參加？」 beside 準備清單 (gone once the event is over),
  // 「怎麼管理？」 beside 管理 (managers only). A failure just hides the button.
  const [choices, joinGuide, hostGuide] = await Promise.all([
    manageChoices(event),
    event.downloads ? fetchGuide("race-join").catch(() => null) : null,
    event.viewer.canManage ? fetchGuide("race-host").catch(() => null) : null,
  ]);
  const phase = eventPhase(event.status);
  const nextStep = nextStepText(event);
  const signedIn = !!member;

  return (
    <main id="main">
      <MatchAutoRefresh active={keepsRefreshing(event.status)} />
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/games/assetto-corsa" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> Assetto Corsa 賽事
        </TextLink>
        {/* The header, with the track's photo (spec race-events 賽事的賽道照片) to its right from lg; narrower, under it. */}
        <div
          className={cn(
            "mt-10",
            event.trackImageUrl &&
              "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]",
          )}
        >
          <div>
            {/* Beside the photo the column is narrow: the description goes under the title, not indented. */}
            <PageHeader
              eyebrow={`ASSETTO CORSA / ${event.code}`}
              title={event.title}
              description={event.trackImageUrl ? undefined : eventDescription(event)}
            />
            {event.trackImageUrl && <p className="mt-6 text-lead text-ink-secondary">{eventDescription(event)}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2" data-event-status>
              <RaceEventStatusBadge status={event.status} className="text-body" />
              {event.mock && <MockRaceBadge className="text-body" />}
              {nextStep && <p className="text-body text-ink-secondary">{nextStep}</p>}
            </div>
            {event.mock && (
              <p className="mt-3 text-caption text-ink-muted" data-mock-note>
                {MOCK_RACE_NOTE}
              </p>
            )}
            <HostNextStep event={event} />
            {event.party && (
              <p className="mt-4 text-body">
                所屬派對：<TextLink href={`/party/${event.party.id}`}>{event.party.title}</TextLink>
              </p>
            )}
            {event.championship && (
              <p className="mt-4 text-body">
                <TextLink href={`/games/assetto-corsa/championships/${event.championship.id}`}>
                  {event.championship.title}・第 {event.championship.round} 站
                </TextLink>
              </p>
            )}
          </div>
          {event.trackImageUrl && (
            // Like a party's cover, the frame clips the photo while it unveils (.media-reveal).
            <div className="overflow-clip rounded-sm border border-line" data-track-photo>
              {/* eslint-disable-next-line @next/next/no-img-element -- original upload on the backend origin */}
              <img
                src={mediaUrl(event.trackImageUrl)}
                alt={`${event.rules.track.name} 賽道`}
                fetchPriority="high"
                className="media-reveal aspect-video w-full object-cover"
              />
            </div>
          )}
        </div>

        {phase === "prepare" && (
          <>
            <EntrySection event={event} signedIn={signedIn} />
            <TimedScheduleSection event={event} />
            <PrepareList downloads={event.downloads} guide={joinGuide} />
            <RulesSection event={event} />
          </>
        )}

        {phase === "live" && (
          <>
            {event.viewer.join && <Join join={event.viewer.join} kind={event.kind} />}
            {!event.viewer.join &&
              event.kind === "timed" &&
              event.status === "running" &&
              event.viewer.partyRequired && <PartyRequiredNote party={event.party} goal="看到加入伺服器的方式" />}
            {event.live && <LiveRaceSection live={event.live} />}
            <ManageSection event={event} choices={choices} guide={hostGuide} />
            <ChatAdminSection event={event} />
            <PrepareList downloads={event.downloads} guide={joinGuide} />
            <ResultsSection event={event} />
            <RulesSection event={event} />
            <EntrySection event={event} signedIn={signedIn} />
          </>
        )}

        {phase === "over" && (
          <>
            <ResultsSection event={event} />
            <details className="mt-section-tight border-y border-line-subtle py-4" data-folded-details>
              <summary className="cursor-pointer text-lead text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                規則、車種與報名名單
              </summary>
              <RulesSection event={event} folded />
              <EntrySection event={event} signedIn={signedIn} folded />
            </details>
          </>
        )}

        {phase !== "live" && <ManageSection event={event} choices={choices} guide={hostGuide} />}
      </Section>
    </main>
  );
}
