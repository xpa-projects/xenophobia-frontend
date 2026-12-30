import type { Metadata } from "next";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { BubblePanel } from "@/components/wall/bubbles/bubble-panel";
import { bubbleUnits } from "@/components/wall/bubbles/bubble-layout";
import { BubbleStage } from "@/components/wall/bubbles/bubble-stage";
import { BubbleNotFound, wallBubbles } from "@/components/wall/bubbles/wall-bubbles";
import { WallPostForm } from "@/components/wall/wall-forms";
import { WallList } from "@/components/wall/wall-list";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { WallPager } from "@/components/wall/wall-pager";
import { WallMessage, WallReplies } from "@/components/wall/wall-thread";
import { WallViewSwitch } from "@/components/wall/wall-view-switch";
import { postWallAction } from "@/app/wall/actions";
import { fetchWall, fetchWallThread } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";
import type { WallList as WallListData, WallThread } from "@/types/wall";
import {
  nextWallPage,
  pagesOf,
  parseWallFocus,
  parseWallQuery,
  WALL_KIND_LABELS,
  WALL_SORT_LABELS,
  wallBlockedReason,
  type WallFocus,
  wallHref,
  type WallQuery,
} from "@/utils/wall";

export const metadata: Metadata = pageMetadata({
  title: "Wall",
  description: "XenoPhobiA 會員的塗鴉牆：留下一句話，或許個願望。",
  path: "/wall",
  robots: { index: false },
});

const KINDS = [null, "chat", "wish"] as const;
const SORTS = ["hot", "newest"] as const;
const PANEL_TITLE = "wall-focus-title";

/**
 * /wall (specs member-wall, member-wall-bubbles): members leave a line or a wish. Bubbles by default, rows with
 * `?view=list`; kind, order, page and the open message (`?post=`) are links, and every action is a form, so it
 * all works without JavaScript. The backend decides what is hot, who may do what and what an anonymous writer
 * is called.
 */
export default async function WallPage({ searchParams }: PageProps<"/wall">) {
  const params = await searchParams;
  const query = parseWallQuery(params);
  const focus = parseWallFocus(params);
  const [list, thread] = await Promise.all([
    fetchWall({ kind: query.kind, sort: query.sort, page: query.page }),
    focus ? fetchWallThread(focus.post) : null,
  ]);
  if (!list || thread === "signed-out") return <WallMembersOnly />;

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader
          eyebrow="WALL / MEMBERS"
          title="塗鴉牆"
          description="留下一句話，或許個願望。被管理員採納的許願會留在貢獻牆，也會得到點數。"
          actions={
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {query.view === "bubbles" && <TextLink href="#wall-write">寫一則</TextLink>}
              <TextLink href="/wall/contributions">貢獻牆</TextLink>
            </div>
          }
        />
      </Section>
      {query.view === "list" ? (
        <Section spacing="tight">
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <WriteBlock list={list} />
            <div>
              <Toolbar query={query} />
              <Rows list={list} query={query} />
            </div>
          </div>
        </Section>
      ) : (
        <>
          <Section spacing="none">
            <Toolbar query={query} />
            <Bubbles list={list} query={query} focus={focus} thread={thread} />
          </Section>
          <Section spacing="tight">
            <div className="max-w-2xl">
              <WriteBlock list={list} />
            </div>
          </Section>
        </>
      )}
    </main>
  );
}

function WriteBlock({ list }: { list: WallListData }) {
  return (
    <section aria-labelledby="wall-write" className="sticky-note flex flex-col gap-4">
      <Heading level={2} size={3} id="wall-write" className="scroll-mt-8">
        寫一則
      </Heading>
      <WallPostForm
        post={postWallAction}
        left={list.access.postsLeftToday}
        blocked={wallBlockedReason(list.access, "posting")}
      />
    </section>
  );
}

const EMPTY = <p className="mt-8 text-body text-ink-secondary">還沒有人留言，來寫第一則吧。</p>;

function Rows({ list, query }: { list: WallListData; query: WallQuery }) {
  const votingBlocked = wallBlockedReason(list.access, "voting");
  return (
    <>
      {votingBlocked && (
        <p role="note" className="mt-4 border-l-2 border-line-strong pl-3 text-caption text-ink-secondary">
          {votingBlocked}
        </p>
      )}
      {list.items.length === 0 ? EMPTY : <WallList items={list.items} votingBlocked={votingBlocked !== null} />}
      <WallPager
        label="留言分頁"
        page={query.page}
        total={list.total}
        pageSize={list.pageSize}
        hrefOf={(page) => wallHref({ ...query, page })}
      />
    </>
  );
}

function Bubbles({
  list,
  query,
  focus,
  thread,
}: {
  list: WallListData;
  query: WallQuery;
  focus: WallFocus | null;
  thread: WallThread | "not-found" | null;
}) {
  if (list.total === 0 && !focus) return EMPTY;
  const focusId = focus?.post ?? null;
  return (
    <div className="mt-6">
      <BubbleStage
        label="留言"
        bubbles={wallBubbles(list.items, focusId, (post) => wallHref(query, { post }))}
        units={bubbleUnits(list.items.map((post) => post.size))}
        page={query.page}
        pages={pagesOf(list.total, list.pageSize)}
        nextHref={wallHref({ ...query, page: nextWallPage(query.page, list.total, list.pageSize) })}
        focusId={focusId}
      >
        {focus && thread && (
          <BubblePanel key={focus.post} labelledBy={PANEL_TITLE} closeHref={wallHref(query)}>
            {thread === "not-found" ? (
              <BubbleNotFound titleId={PANEL_TITLE} />
            ) : (
              <div className="flex flex-col gap-8">
                <WallMessage thread={thread} titleId={PANEL_TITLE} level={2} />
                <WallReplies
                  thread={thread}
                  level={3}
                  quote={focus.quote ?? null}
                  href={wallHref(query, { post: focus.post })}
                  quoteHref={(quote) => wallHref(query, { post: focus.post, quote })}
                  replace
                />
                <TextLink href={`/wall/${thread.post.id}`} className="self-start text-caption text-ink-secondary">
                  在單獨的頁面開啟
                </TextLink>
              </div>
            )}
          </BubblePanel>
        )}
      </BubbleStage>
    </div>
  );
}

function Toolbar({ query }: { query: WallQuery }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line pb-4">
      <nav aria-label="留言分類" className="flex flex-wrap gap-x-6 gap-y-2">
        {KINDS.map((kind) => (
          <FilterLink
            key={kind ?? "all"}
            href={wallHref({ ...query, kind, page: 1 })}
            current={kind === query.kind}
            className="text-body"
          >
            {kind ? WALL_KIND_LABELS[kind] : "全部"}
          </FilterLink>
        ))}
      </nav>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <nav aria-label="排序" className="flex flex-wrap gap-x-6 gap-y-2">
          {SORTS.map((sort) => (
            <FilterLink
              key={sort}
              href={wallHref({ ...query, sort, page: 1 })}
              current={sort === query.sort}
              className="text-caption"
            >
              {WALL_SORT_LABELS[sort]}
            </FilterLink>
          ))}
        </nav>
        <WallViewSwitch view={query.view} hrefOf={(view) => wallHref({ ...query, view })} />
      </div>
    </div>
  );
}

function FilterLink({
  href,
  current,
  className,
  children,
}: {
  href: string;
  current: boolean;
  className: string;
  children: string;
}) {
  return (
    <TextLink
      href={href}
      current={current}
      className={cn(className, current ? "text-ink" : "text-ink-secondary hover:text-ink")}
    >
      {children}
    </TextLink>
  );
}
