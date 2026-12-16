import { CalendarDays, Clock, Lock, MapPin, Tag } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialGrid } from "@/components/brand/editorial-grid";
import { Eyebrow } from "@/components/brand/eyebrow";
import { formatCount, MetaLabel } from "@/components/brand/meta-label";
import { PlainText } from "@/components/brand/plain-text";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { CardGrid } from "@/components/brand/card-grid";
import { MatchCard } from "@/components/match/match-card";
import { RaceEventCard } from "@/components/racing/race-event-card";
import { LocationValue } from "@/components/party/location-value";
import { AttendeeNote } from "@/components/party/attendee-note";
import { PartyRegistration } from "@/components/party/party-registration";
import { PartyStatusBadges } from "@/components/party/party-status-badges";
import { SubPartyList } from "@/components/party/sub-party-list";
import { fetchMemberRegistration, fetchRaceEvents } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchMatches, fetchPartyDetail } from "@/lib/public-content-client";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/utils/media";
import { resolvePartyLifecycleStatus } from "@/utils/party-lifecycle";
import { UNDECIDED, formatPartyTimeOfDay } from "@/utils/party-time";

/** The preview of a members-only party (spec link-previews 會員限定與需登入的內容不外洩): nothing of the party. */
const MEMBERS_ONLY_PREVIEW = {
  title: "會員限定活動",
  description: "這是 XenoPhobiA 的會員限定活動，登入會員後即可查看。",
};

export async function generateMetadata({ params }: PageProps<"/party/[id]">): Promise<Metadata> {
  const { id } = await params;
  const path = `/party/${id}`;
  const party = await fetchPartyDetail(id).catch(() => null);
  if (!party) return pageMetadata({ title: "找不到活動", description: "找不到這個 XenoPhobiA 活動。", path });
  // Nothing about a members-only party goes into its preview, even when a member opens the page: the
  // backend sends visitors nothing (membersOnly), and a member's copy is decided by the party itself.
  if ("membersOnly" in party) return pageMetadata({ ...MEMBERS_ONLY_PREVIEW, path, robots: { index: false } });
  if (!party.isPublic) {
    // A member's own tab keeps the title they may see; only the preview stays fixed (design D4).
    return { ...pageMetadata({ ...MEMBERS_ONLY_PREVIEW, path, robots: { index: false } }), title: party.title };
  }
  return pageMetadata({
    title: party.title,
    description: party.summary || party.description || "XenoPhobiA 的社群活動。",
    path,
    image: party.coverUrl ? { url: mediaUrl(party.coverUrl), alt: `${party.title} 封面` } : null,
  });
}

/** What a visitor sees for a members-only party: the notice and a way to sign in, nothing else. */
function MembersOnlyNotice() {
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/party" lang="en" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> Back to Party
        </TextLink>
        <div className="mt-10 flex flex-col gap-6">
          <Eyebrow>PARTY / MEMBERS ONLY</Eyebrow>
          <Heading level={1} id="page-title" className="inline-flex items-center gap-3">
            <Lock aria-hidden="true" className="size-8 shrink-0 text-signal" />
            此活動僅限會員查看
          </Heading>
          <p className="max-w-[60ch] text-lead text-ink-secondary">
            這是只開放給會員的線下活動。登入會員後即可查看時間、地點與報名。
          </p>
          <p className="text-body">
            <TextLink href="/member/login">會員登入</TextLink>
          </p>
        </div>
      </Section>
    </main>
  );
}

/** Party detail: cover, oversized date, registration, metadata table, the sub-parties, scrim matches, then race events. */
export default async function PartyDetailPage({ params }: PageProps<"/party/[id]">) {
  const { id } = await params;
  const party = await fetchPartyDetail(id);
  if (!party) notFound();
  if ("membersOnly" in party) return <MembersOnlyNotice />;
  // Signed-in members also get the participant list; visitors only the public count.
  const [memberRegistration, matches, raceEvents] = await Promise.all([
    party.registration ? fetchMemberRegistration(party.id) : null,
    fetchMatches(party.id),
    fetchRaceEvents(party.id),
  ]);

  const lifecycle = resolvePartyLifecycleStatus(party.status);
  const hasRegistration = Boolean(party.registration);
  const subParties = party.subParties ?? [];
  // A party without a location (e.g. online) has no Location row rather than an empty one.
  const details = [
    ...(party.location
      ? [
          {
            label: "Location",
            icon: MapPin,
            value: <LocationValue location={party.location} locationUrl={party.locationUrl} />,
          },
        ]
      : []),
    {
      label: "Date",
      icon: CalendarDays,
      value:
        party.endDate && party.endDate !== party.startDate
          ? `${party.startDate} – ${party.endDate}`
          : party.startDate || UNDECIDED,
    },
    { label: "Time", icon: Clock, value: formatPartyTimeOfDay(party) || UNDECIDED },
    { label: "Type", icon: Tag, value: party.category },
  ];

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/party" lang="en" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> Back to Party
        </TextLink>
        {party.coverUrl && (
          // The frame clips the cover while it unveils and settles from 1.1x (.media-reveal).
          <div className="mt-8 overflow-clip rounded-sm border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element -- original upload on the backend origin */}
            <img
              src={mediaUrl(party.coverUrl)}
              alt={`${party.title} 封面`}
              fetchPriority="high"
              className="media-reveal aspect-video w-full object-cover"
            />
          </div>
        )}
        {/* Date | title and description | registration (third column when the party takes sign-ups). */}
        <EditorialGrid className="mt-10 gap-y-8">
          <div
            className={cn(
              "col-span-4 flex min-w-0 flex-col gap-2 md:col-span-3",
              hasRegistration ? "lg:col-span-3" : "lg:col-span-4",
            )}
          >
            <MetaLabel>{party.startDate ? party.startDate.slice(0, 4) : "Date"}</MetaLabel>
            {/* Sized to its column: with the registration column the date gets 3 of 12 columns, so the
                type is capped lower there (5 mono digits must fit without running into the title). */}
            <p
              className={cn(
                "font-mono leading-none font-medium tracking-tight whitespace-nowrap text-ink tabular-nums",
                hasRegistration
                  ? "text-[clamp(3rem,1rem+7vw,6rem)] lg:text-[clamp(3rem,0.5rem+4vw,5.5rem)]"
                  : "text-[clamp(3rem,1rem+7vw,8rem)]",
              )}
            >
              {party.startDate ? party.startDate.slice(5).replace("-", "/") : UNDECIDED}
            </p>
          </div>
          <header
            className={cn(
              "col-span-4 flex min-w-0 flex-col gap-6 md:col-span-5",
              hasRegistration ? "lg:col-span-5" : "lg:col-span-8",
            )}
          >
            <Eyebrow>PARTY / DETAIL</Eyebrow>
            <Heading level={1} id="page-title">
              {party.title}
            </Heading>
            <PartyStatusBadges format={party.format} lifecycle={lifecycle} isPublic={party.isPublic} />
            {/* Laid out like the legal documents: "# " headings sit one level under the page title. */}
            {party.description && (
              <PlainText text={party.description} headingLevel={2} className="max-w-[60ch] text-lead" />
            )}
          </header>
          {party.registration && (
            <div className="col-span-4 flex min-w-0 flex-col gap-8 md:col-span-8 lg:col-span-4">
              <PartyRegistration partyId={party.id} summary={party.registration} member={memberRegistration} />
              {memberRegistration?.attendeeNote && <AttendeeNote note={memberRegistration.attendeeNote} />}
            </div>
          )}
        </EditorialGrid>

        <dl className="mt-section-tight grid grid-cols-1 border-t border-line md:grid-cols-2 lg:grid-cols-3">
          {details.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 border-b border-line py-4 md:pr-6">
              <dt>
                <MetaLabel className="inline-flex items-center gap-1.5">
                  <item.icon aria-hidden="true" className="size-3.5 shrink-0" />
                  {item.label}
                </MetaLabel>
              </dt>
              <dd className="text-lead text-ink">{item.value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {subParties.length > 0 && (
        <Section labelledBy="sub-parties-title" ruled>
          <EditorialGrid className="gap-y-8">
            {/* No visible "子派對" heading: each sub-party's own title leads its row. The h2 stays for
                assistive tech, so the section is named and reachable by heading. */}
            <div className="col-span-4 md:col-span-8 lg:col-span-12">
              <Eyebrow>{`Sub-parties / ${formatCount(subParties.length)}`}</Eyebrow>
              <h2 id="sub-parties-title" className="sr-only">
                子派對
              </h2>
            </div>
            <div className="col-span-4 md:col-span-8 lg:col-span-12">
              <SubPartyList
                subParties={subParties}
                registration={party.registration ? { partyId: party.id, member: memberRegistration } : undefined}
              />
            </div>
          </EditorialGrid>
        </Section>
      )}

      {matches.items.length > 0 && (
        <Section labelledBy="matches-title" ruled>
          <EditorialGrid className="gap-y-8">
            <div className="col-span-4 flex flex-col gap-4 md:col-span-8 lg:col-span-4">
              <Eyebrow>{`Matches / ${formatCount(matches.items.length)}`}</Eyebrow>
              <Heading level={2} id="matches-title">
                內戰場次
              </Heading>
            </div>
            <CardGrid className="col-span-4 md:col-span-8 lg:col-span-12">
              {matches.items.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </CardGrid>
          </EditorialGrid>
        </Section>
      )}

      {raceEvents.length > 0 && (
        <Section labelledBy="race-events-title" ruled>
          <EditorialGrid className="gap-y-8">
            <div className="col-span-4 flex flex-col gap-4 md:col-span-8 lg:col-span-4">
              <Eyebrow>{`Races / ${formatCount(raceEvents.length)}`}</Eyebrow>
              <Heading level={2} id="race-events-title">
                賽車賽事
              </Heading>
            </div>
            <CardGrid className="col-span-4 md:col-span-8 lg:col-span-12">
              {raceEvents.map((event) => (
                <RaceEventCard key={event.id} event={event} />
              ))}
            </CardGrid>
          </EditorialGrid>
        </Section>
      )}
    </main>
  );
}
