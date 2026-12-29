import type { Metadata } from "next";
import { MetaLabel } from "@/components/brand/meta-label";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { bubbleUnits } from "@/components/wall/bubbles/bubble-layout";
import { BubblePanel } from "@/components/wall/bubbles/bubble-panel";
import { BubbleStage } from "@/components/wall/bubbles/bubble-stage";
import { BubbleNotFound, contributionBubbles } from "@/components/wall/bubbles/wall-bubbles";
import { WallAuthorLine, WallStatusBadge } from "@/components/wall/wall-labels";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { WallPager } from "@/components/wall/wall-pager";
import { WallViewSwitch } from "@/components/wall/wall-view-switch";
import { fetchWallContributions, fetchWallThread } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";
import type { WallContribution } from "@/types/wall";
import { formatTaipeiDate } from "@/utils/datetime";
import {
  contributionsHref,
  contributorsOf,
  nextWallPage,
  pagesOf,
  parseWallFocus,
  parseWallPage,
  parseWallView,
} from "@/utils/wall";

export const metadata: Metadata = pageMetadata({
  title: "塗鴉牆貢獻",
  description: "XenoPhobiA 會員的許願中，被採納與已經實現的那些。",
  path: "/wall/contributions",
  robots: { index: false },
});

const PANEL_TITLE = "wall-focus-title";

/**
 * 貢獻牆 (specs member-wall, member-wall-bubbles): adopted and fulfilled wishes, latest first, with who helped;
 * never the points. Lit bubbles by default, rows with `?view=list`.
 */
export default async function WallContributionsPage({ searchParams }: PageProps<"/wall/contributions">) {
  const params = await searchParams;
  const place = { page: parseWallPage(params.page), view: parseWallView(params.view) };
  const list = await fetchWallContributions(place.page);
  if (!list) return <WallMembersOnly />;

  const focusId = parseWallFocus(params)?.post ?? null;
  const open = focusId ? (list.items.find((wish) => wish.id === focusId) ?? (await fetchAdoptedWish(focusId))) : null;

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader
          eyebrow="WALL / CONTRIBUTIONS"
          title="貢獻牆"
          description="被採納的許願，和一起出主意的人。"
          actions={<TextLink href="/wall">回到塗鴉牆</TextLink>}
        />
      </Section>
      <Section spacing="none" className="pb-section-tight">
        <div className="flex justify-end border-b border-line pb-4">
          <WallViewSwitch view={place.view} hrefOf={(view) => contributionsHref({ ...place, view })} />
        </div>
        {list.total === 0 && !focusId ? (
          <p className="mt-8 text-body text-ink-secondary">還沒有許願被採納。</p>
        ) : place.view === "list" ? (
          <>
            <ol aria-label="被採納的許願">
              {list.items.map((wish) => (
                <li
                  key={wish.id}
                  className="grid gap-x-8 gap-y-3 border-b border-line py-6 md:grid-cols-[10rem_minmax(0,1fr)]"
                >
                  <WishState wish={wish} className="md:flex-col md:items-start" />
                  <div className="flex flex-col gap-3">
                    <TextLink
                      href={`/wall/${wish.id}`}
                      className="self-start text-lead text-ink [overflow-wrap:anywhere]"
                    >
                      {wish.text}
                    </TextLink>
                    <WishPeople wish={wish} />
                  </div>
                </li>
              ))}
            </ol>
            <WallPager
              label="貢獻牆分頁"
              page={place.page}
              total={list.total}
              pageSize={list.pageSize}
              hrefOf={(page) => contributionsHref({ ...place, page })}
            />
          </>
        ) : (
          <div className="mt-6">
            <BubbleStage
              label="被採納的許願"
              bubbles={contributionBubbles(list.items, focusId, (post) => contributionsHref(place, { post }))}
              units={bubbleUnits(list.items.map(() => "medium"))}
              page={place.page}
              pages={pagesOf(list.total, list.pageSize)}
              nextHref={contributionsHref({
                ...place,
                page: nextWallPage(place.page, list.total, list.pageSize),
              })}
              focusId={focusId}
            >
              {focusId && (
                <BubblePanel key={focusId} labelledBy={PANEL_TITLE} closeHref={contributionsHref(place)}>
                  {open ? <WishPanel wish={open} /> : <BubbleNotFound titleId={PANEL_TITLE} />}
                </BubblePanel>
              )}
            </BubbleStage>
          </div>
        )}
      </Section>
    </main>
  );
}

/** A wish of another page (a shared address), read on its own; null when it is not an adopted one. */
async function fetchAdoptedWish(id: string): Promise<WallContribution | null> {
  const thread = await fetchWallThread(id);
  if (typeof thread === "string" || thread.post.status === "open") return null;
  return { ...thread.post, contributors: contributorsOf(thread.replies) };
}

function WishPanel({ wish }: { wish: WallContribution }) {
  return (
    <article className="flex flex-col gap-5">
      <WishState wish={wish} />
      <Heading level={2} size={3} id={PANEL_TITLE} className="[overflow-wrap:anywhere]">
        {wish.text}
      </Heading>
      <WishPeople wish={wish} />
      <TextLink href={`/wall/${wish.id}`} className="self-start text-body">
        看回覆與互動
      </TextLink>
    </article>
  );
}

function WishState({ wish, className }: { wish: WallContribution; className?: string }) {
  return (
    <div className={cn("flex flex-row flex-wrap items-center gap-3", className)}>
      {wish.adoptedAt && (
        <MetaLabel>
          <span className="sr-only">採納日期：</span>
          <time dateTime={wish.adoptedAt}>{formatTaipeiDate(wish.adoptedAt)}</time>
        </MetaLabel>
      )}
      <WallStatusBadge status={wish.status === "done" ? "done" : "adopted"} />
    </div>
  );
}

function WishPeople({ wish }: { wish: WallContribution }) {
  return (
    <>
      <WallAuthorLine author={wish.author} />
      {wish.contributors.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-body text-ink-secondary">
          <span className="text-caption text-ink-muted">有貢獻：</span>
          <ul aria-label="有貢獻的回覆者" className="flex flex-wrap gap-x-4 gap-y-2">
            {wish.contributors.map((author, index) => (
              <li key={index}>
                <WallAuthorLine author={author} density="XS" />
              </li>
            ))}
          </ul>
        </div>
      )}
      {wish.news && (
        <p className="text-body text-ink-secondary">
          實現於：<TextLink href={`/news/${wish.news.id}`}>{wish.news.title}</TextLink>
        </p>
      )}
    </>
  );
}
