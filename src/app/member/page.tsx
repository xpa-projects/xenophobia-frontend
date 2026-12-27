import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import type { ReactNode } from "react";
import { CtaLink } from "@/components/brand/cta-link";
import { formatCount, MetaLabel } from "@/components/brand/meta-label";
import { PageHeader } from "@/components/brand/page-header";
import { WithAvatar } from "@/components/avatar/page-avatar";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { MemberTitleTag } from "@/components/cosmetics/member-title-tag";
import { ProfileForm } from "@/components/member/member-forms";
import { MemberMatchesPanel } from "@/components/match/member-matches-panel";
import { MemberLapsPanel } from "@/components/racing/member-laps-panel";
import { MemberTabPanel, MemberTabs } from "@/components/member/member-tabs";
import { LegalConsentPanel } from "@/components/member/legal-consent-panel";
import { MemberCosmeticsPanel } from "@/components/member/member-cosmetics-panel";
import { MemberAvatarPanel } from "@/components/member/member-avatar-panel";
import { MemberOverviewPanel } from "@/components/member/member-overview-panel";
import { MemberIceCreamsPanel } from "@/components/member/member-ice-creams-panel";
import { MemberPointsPanel } from "@/components/member/member-points-panel";
import { MemberVideosPanel } from "@/components/member/member-videos-panel";
import { MemberSteam } from "@/components/player/member-steam";
import {
  fetchMemberCosmetics,
  fetchMemberAvatar,
  fetchMemberIceCreams,
  fetchMemberLegalChanges,
  fetchMemberLegends,
  fetchPlayerCard,
  fetchMemberNewsSummary,
  fetchMemberQueueStatus,
  fetchMemberRaceEntries,
  fetchMemberMatches,
  fetchMemberRaceLaps,
  fetchMemberPendingSummary,
  fetchMemberPoints,
  fetchMemberQuests,
  fetchMemberProfile,
  fetchMemberVideoSubmissions,
  type PendingSummary,
} from "@/lib/member-session";
import { fetchAboutContent, fetchGuide } from "@/lib/public-content-client";
import type { MemberProfile } from "@/types/member";
import { parseMemberTab, type MemberTab } from "@/utils/member-tabs";
import { formatPartyTime, formatSubPartyRange } from "@/utils/party-time";
import { logoutAction } from "./actions";

export const metadata: Metadata = pageMetadata({
  title: "Member",
  description: "XenoPhobiA 會員頁：個人資料、參加的活動、內戰場次、投稿影片、點數與冰炫風。",
  path: "/member",
});

/**
 * Members-only: the nickname, sign-out and Steam row, then tabs (?tab=) for the overview (the default:
 * what waits, check-in, quests, what is next, record, Legends places, looks), the profile (details and
 * nickname form), joined parties, scrims, video submissions, points, ice creams and
 * cosmetics; friends live in the sidebar every page has, so ?tab=friends is unknown (the overview).
 * Everyone else sees how to become a member. Only the open tab's data is fetched.
 * While the member must agree to renewed terms, the consent panel (with what changed) replaces the tabs.
 */
/** The ice creams waiting for the member, beside their tab (friends are counted on the sidebar's handle). */
function tabCounts(summary: PendingSummary): Partial<Record<MemberTab, number>> {
  return { "ice-creams": summary.iceCreams };
}

export default async function MemberPage({ searchParams }: PageProps<"/member">) {
  const profile = await fetchMemberProfile();

  if (!profile) {
    return (
      <main id="main">
        <Section spacing="tight" labelledBy="page-title">
          <PageHeader
            eyebrow="MEMBER / ONLY"
            title="會員專區"
            description="此頁僅限會員，請聯絡管理員開通。已開通的會員請先登入。"
            actions={
              <>
                <CtaLink href="/member/login" label="會員登入" />
                <CtaLink href="/member/register" label="註冊會員" variant="secondary" />
              </>
            }
          />
        </Section>
      </main>
    );
  }

  const query = await searchParams;
  const tab = parseMemberTab(query.tab);

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <WithAvatar avatar={profile.avatar} nickname={profile.nickname}>
          <PageHeader
            eyebrow={`MEMBER / ${profile.memberCode ?? "PROFILE"}`}
            title={profile.nickname}
            actions={
              <form action={logoutAction}>
                <button type="submit" className="link-underline text-body text-ink-secondary hover:text-ink">
                  登出
                </button>
              </form>
            }
          />
        </WithAvatar>
        <MemberSteam
          steam={profile.steam}
          result={typeof query.steam === "string" ? query.steam : undefined}
          createMatch={profile.canCreateMatch}
          raceProfiles={profile.canManageRaceProfiles}
          raceEvents={profile.canHostRaceEvents}
          // 「安全嗎？」 beside the link form; only needed while unlinked, and a failure only hides it.
          guide={profile.steam ? null : await fetchGuide("steam").catch(() => null)}
        />
      </Section>

      <Section spacing="tight">
        {profile.legalConsent.required ? (
          <LegalConsentPanel consent={profile.legalConsent} changes={await fetchMemberLegalChanges()} />
        ) : (
          <>
            <MemberTabs current={tab} counts={tabCounts(await fetchMemberPendingSummary())} />
            {await tabContent(tab, profile, query)}
          </>
        )}
      </Section>
    </main>
  );
}

type QueryValue = string | string[] | undefined;

/** A positive whole number from the query (?page=, ?card=), else undefined. */
function positiveInteger(value: QueryValue): number | undefined {
  return typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : undefined;
}

/** The open tab's content; only that tab's data is fetched. */
async function tabContent(
  tab: MemberTab,
  profile: MemberProfile,
  { page, card, kind }: { page?: QueryValue; card?: QueryValue; kind?: QueryValue },
) {
  if (tab === "overview") {
    // Every block reads in parallel; the summaries are cached from the layout. A failed read (null)
    // only affects its own block.
    const [pending, news, queue, points, quests, raceEntries, matches, legends, cosmetics, playerCard] =
      await Promise.all([
        fetchMemberPendingSummary(),
        fetchMemberNewsSummary(),
        fetchMemberQueueStatus(),
        fetchMemberPoints(1).catch(() => null),
        fetchMemberQuests(),
        fetchMemberRaceEntries(),
        fetchMemberMatches().catch(() => null),
        fetchMemberLegends(),
        fetchMemberCosmetics().catch(() => null),
        fetchPlayerCard(profile.cardRef),
      ]);
    return (
      <MemberOverviewPanel
        data={{
          profile,
          pending: { iceCreams: pending.iceCreams, friends: pending.friends, newsUnread: news.unread, queue },
          points,
          quests,
          raceEntries,
          matches,
          legends,
          cosmetics: cosmetics?.owned ?? null,
          playerCard,
        }}
      />
    );
  }

  if (tab === "profile") {
    const details: Array<{ label: string; value: ReactNode }> = [
      { label: "會員編號", value: profile.memberCode ?? "—" },
      { label: "稱呼", value: profile.name },
      { label: "暱稱", value: profile.nickname },
      { label: "帳號", value: profile.username },
      { label: "Discord ID", value: profile.discordId },
      { label: "Email", value: profile.email },
      { label: "手機", value: profile.phone },
      { label: "角色", value: profile.role?.name ?? "—" },
      {
        label: "稱號",
        value: profile.memberTitle ? (
          <MemberTitleTag look={profile.memberTitle} className="text-body" />
        ) : (
          <span className="text-body text-ink-secondary">
            還沒有裝備稱號，到<TextLink href="/member?tab=cosmetics">收藏</TextLink>裝備
          </span>
        ),
      },
    ];
    return (
      <MemberTabPanel id="profile-title" eyebrow="Profile" title="個人資料">
        <dl className="grid grid-cols-1 border-t border-line md:grid-cols-2">
          {details.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 border-b border-line py-4 md:pr-6">
              <dt>
                <MetaLabel>{item.label}</MetaLabel>
              </dt>
              <dd className="text-lead break-all text-ink">{item.value}</dd>
            </div>
          ))}
        </dl>
        <ProfileForm name={profile.name} nickname={profile.nickname} />
      </MemberTabPanel>
    );
  }

  if (tab === "laps") {
    const laps = (await fetchMemberRaceLaps()) ?? { steamLinked: false, entries: [] };
    return <MemberLapsPanel laps={laps} nickname={profile.nickname} />;
  }

  if (tab === "matches") {
    const matches = (await fetchMemberMatches()) ?? { steamLinked: false, rating: null, items: [], adjustments: [] };
    return <MemberMatchesPanel matches={matches} />;
  }

  if (tab === "points") {
    const pageNumber = positiveInteger(page) ?? 1;
    // The tab's 「怎麼玩？」 guide and the newbie quests; a failure only hides them.
    const [found, guide, quests] = await Promise.all([
      fetchMemberPoints(pageNumber),
      fetchGuide("checkin").catch(() => null),
      fetchMemberQuests(),
    ]);
    const points = found ?? {
      balance: 0,
      checkedInToday: false,
      campaign: null,
      entries: { items: [], total: 0, page: 1, pageSize: 20 },
    };
    return <MemberPointsPanel points={points} guide={guide} quests={quests} card={positiveInteger(card)} />;
  }

  if (tab === "ice-creams") {
    const [found, guide] = await Promise.all([fetchMemberIceCreams(), fetchGuide("ice-cream").catch(() => null)]);
    const iceCreams = found ?? {
      issuing: { active: 0, limit: 10 },
      balance: 0,
      createCost: 3,
      create: { allowed: false, reason: null },
      held: [],
      incoming: [],
      redeemRequests: [],
      toConfirm: [],
      friends: [],
    };
    return <MemberIceCreamsPanel iceCreams={iceCreams} guide={guide} />;
  }

  if (tab === "cosmetics") {
    const collection = (await fetchMemberCosmetics()) ?? { owned: [], cups: [] };
    return <MemberCosmeticsPanel collection={collection} nickname={profile.nickname} kind={kind} />;
  }

  if (tab === "avatar") {
    return <MemberAvatarPanel editor={await fetchMemberAvatar()} />;
  }

  if (tab === "videos") {
    const submissions = (await fetchMemberVideoSubmissions()) ?? {
      items: [],
      paused: false,
      canSubmit: false,
      uploadsLeftToday: 0,
    };
    const games = submissions.canSubmit ? ((await fetchAboutContent())?.games ?? []) : [];
    return (
      <MemberVideosPanel
        submissions={submissions}
        games={games.map((game) => ({ id: game.id, name: game.name }))}
        steamId={profile.steam?.steamId ?? null}
      />
    );
  }

  return (
    <MemberTabPanel id="joined-title" eyebrow={`Joined / ${formatCount(profile.parties.length)}`} title="參加的活動">
      {profile.parties.length === 0 ? (
        <p className="text-body text-ink-secondary">
          還沒有報名任何活動。<TextLink href="/party">看看有哪些活動</TextLink>
        </p>
      ) : (
        <ol className="border-t border-line">
          {profile.parties.map((party) => (
            <li key={party.id} className="flex flex-col gap-2 border-b border-line py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <TextLink href={`/party/${party.id}`} className="text-lead text-ink">
                  {party.title}
                </TextLink>
                <MetaLabel>{formatPartyTime(party)}</MetaLabel>
              </div>
              {party.subParties.length > 0 && (
                <ul aria-label={`「${party.title}」報名的子派對`} className="flex flex-col gap-1 pl-4">
                  {party.subParties.map((sub) => (
                    <li
                      key={sub.id}
                      className="flex flex-wrap items-baseline justify-between gap-x-6 text-body text-ink-secondary"
                    >
                      <span>{sub.title}</span>
                      <MetaLabel>{formatSubPartyRange(sub.startDateTime, sub.endDateTime)}</MetaLabel>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </MemberTabPanel>
  );
}
