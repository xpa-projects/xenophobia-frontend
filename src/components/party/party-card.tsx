import Link from "next/link";
import { ArrowRight, PartyPopper } from "lucide-react";
import { CardMedia } from "@/components/brand/card-media";
import { MetaLabel } from "@/components/brand/meta-label";
import type { PartySummary, PastParty } from "@/types/party";
import { resolvePartyLifecycleStatus } from "@/utils/party-lifecycle";
import { UNDECIDED, formatPartyTimeOfDay } from "@/utils/party-time";
import { PartyStatusBadges } from "./party-status-badges";

type PartyCardProps = (
  { party: PartySummary; showLifecycleBadge: false } | { party: PastParty; showLifecycleBadge: true }
) & {
  /** Heading level of the title; follows the page outline. */
  titleAs?: "h2" | "h3" | "h4";
};

/**
 * A party on a card wall (spec 派對卡片資訊層級): cover (or the brand wash with a party icon), date (mono) and time
 * ("待定" while undecided), title, category, format, 會員限定 and lifecycle, then the summary cut at three lines.
 * The whole card is one link to the detail page. Render inside a CardGrid.
 */
export function PartyCard({ party, showLifecycleBadge, titleAs: Title = "h3" }: PartyCardProps) {
  const lifecycle = showLifecycleBadge ? resolvePartyLifecycleStatus((party as PastParty).status) : undefined;

  return (
    <li className="h-full">
      <Link
        href={`/party/${party.id}`}
        className="link-card flex h-full flex-col overflow-clip rounded-sm border bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <CardMedia src={party.coverUrl} icon={PartyPopper} />
        <div className="flex flex-1 flex-col gap-3 p-5">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-label text-ink tabular-nums">{party.startDate || UNDECIDED}</span>
            {party.startDate && <MetaLabel>{formatPartyTimeOfDay(party)}</MetaLabel>}
          </p>
          <Title className="font-heading text-h3 text-ink">{party.title}</Title>
          <MetaLabel>{party.category}</MetaLabel>
          <PartyStatusBadges format={party.format} lifecycle={lifecycle} isPublic={party.isPublic} />
          {party.summary && <p className="line-clamp-3 text-body text-ink-secondary">{party.summary}</p>}
          <ArrowRight aria-hidden="true" className="link-card-arrow mt-auto size-5 self-end" />
        </div>
      </Link>
    </li>
  );
}
