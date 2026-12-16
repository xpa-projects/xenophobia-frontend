import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialGrid } from "@/components/brand/editorial-grid";
import { Eyebrow } from "@/components/brand/eyebrow";
import { MetaLabel } from "@/components/brand/meta-label";
import { Section } from "@/components/brand/section";
import { Spotlight } from "@/components/brand/spotlight";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { LocationValue } from "@/components/party/location-value";
import { PartyCoverBackdrop } from "@/components/party/party-cover-backdrop";
import { CardGrid } from "@/components/brand/card-grid";
import { PartyCard } from "@/components/party/party-card";
import { PartyStatusBadges } from "@/components/party/party-status-badges";
import type { NextParty, PartySummary, PastParty } from "@/types/party";
import { cn } from "@/lib/utils";
import { formatPartyTime, UNDECIDED } from "@/utils/party-time";

type EventsProps = {
  nextParty: NextParty | null;
  recentParties: PartySummary[];
  /** The newest started parties, sent only without a next party; missing from older backends. */
  pastParties?: PastParty[];
  /** Chapter number in the page's eyebrow sequence. */
  index: number;
};

/**
 * Events: the next party as this issue's cover story, then recent issues; without a
 * next party, 最近辦過的活動 instead (the backend picks them). The whole
 * next-party block is clickable through its one title link (stretched with ::after); any
 * other interactive element added inside must sit above it (`relative z-10`).
 */
export function Events({ nextParty, recentParties, pastParties = [], index }: EventsProps) {
  return (
    <Section labelledBy="events-title" ruled className="reveal" id="events">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-4">
          <Eyebrow index={index}>Events</Eyebrow>
          <Heading level={2} id="events-title">
            活動
          </Heading>
        </div>
        <TextLink href="/party" lang="en" className="cta-secondary text-body text-ink">
          More Party <span aria-hidden="true">→</span>
        </TextLink>
      </div>

      {nextParty ? (
        <Spotlight>
          <article
            aria-labelledby="next-party-title"
            data-spotlight
            className={cn(
              "next-party relative isolate mt-12 overflow-hidden border-t pt-8",
              nextParty.coverUrl && "px-4 pb-8 md:px-6",
            )}
          >
            <PartyCoverBackdrop coverUrl={nextParty.coverUrl} />
            <EditorialGrid className="gap-y-6">
              <div className="col-span-4 md:col-span-2 lg:col-span-3">
                <MetaLabel>Next</MetaLabel>
                <p className="mt-2 font-mono text-h1 leading-none tracking-tight text-ink tabular-nums">
                  {nextParty.startDate.slice(5).replace("-", "/")}
                </p>
              </div>
              <div className="col-span-4 md:col-span-6 lg:col-span-5">
                {/* Beside the date (from md) an invisible copy of the Next label pushes the title down to the
                    date's line, so the two start level; stacked on narrow screens it is not needed. */}
                <div aria-hidden="true" className="invisible hidden md:block">
                  <MetaLabel>Next</MetaLabel>
                </div>
                <div className="flex flex-col gap-3 md:mt-2">
                  <h3 id="next-party-title" className="font-heading text-h2 text-balance text-ink">
                    <Link
                      href={`/party/${nextParty.id}`}
                      className="link-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                    >
                      {nextParty.title}
                    </Link>
                    <ArrowRight aria-hidden="true" className="next-party-arrow ml-3 inline size-6 align-middle" />
                  </h3>
                  {/* The summary, not the description: that one may hold "# " and "- " formatting. */}
                  {nextParty.summary && (
                    <p className="max-w-[60ch] text-body text-ink-secondary">{nextParty.summary}</p>
                  )}
                </div>
              </div>
              <dl className="col-span-4 flex flex-col md:col-span-8 lg:col-span-3 lg:col-start-10">
                {/* No location (e.g. an online party) leaves the Where row out rather than empty. A map link sits
                    above the block's stretched title link (relative z-10), so it opens the map, not the party. */}
                {[
                  { label: "When", value: formatPartyTime(nextParty, UNDECIDED), shown: true },
                  {
                    label: "Where",
                    value: (
                      <LocationValue
                        location={nextParty.location}
                        locationUrl={nextParty.locationUrl}
                        className={nextParty.locationUrl ? "relative z-10" : undefined}
                      />
                    ),
                    shown: Boolean(nextParty.location),
                  },
                  { label: "Type", value: nextParty.category, shown: Boolean(nextParty.category) },
                ]
                  .filter((row) => row.shown)
                  .map((row) => (
                    <div key={row.label} className="flex justify-between gap-4 border-t border-line py-3">
                      <dt>
                        <MetaLabel>{row.label}</MetaLabel>
                      </dt>
                      <dd className="text-right text-body text-ink">{row.value}</dd>
                    </div>
                  ))}
                <div className="border-t border-line pt-3">
                  <PartyStatusBadges format={nextParty.format} isPublic={nextParty.isPublic} />
                </div>
              </dl>
            </EditorialGrid>
          </article>
        </Spotlight>
      ) : (
        <p className="mt-12 border-t border-line-strong pt-8 text-lead text-ink-secondary">目前沒有即將舉辦的活動</p>
      )}

      {!nextParty && pastParties.length > 0 && (
        <div className="mt-section-tight">
          <Heading level={3} id="past-parties-title">
            最近辦過的活動
          </Heading>
          <CardGrid className="mt-6" aria-label="最近辦過的活動">
            {pastParties.map((party) => (
              <PartyCard key={party.id} party={party} showLifecycleBadge titleAs="h4" />
            ))}
          </CardGrid>
        </div>
      )}

      {recentParties.length > 0 && (
        <div className="mt-section-tight">
          <MetaLabel>Recent</MetaLabel>
          <CardGrid className="mt-4">
            {recentParties.map((party) => (
              <PartyCard key={party.id} party={party} showLifecycleBadge={false} />
            ))}
          </CardGrid>
        </div>
      )}
    </Section>
  );
}
