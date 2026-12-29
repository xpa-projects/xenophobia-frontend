import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { MetaLabel } from "@/components/brand/meta-label";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { ClipVoteForm } from "@/components/clips/clip-vote-form";
import { WallPostForm } from "@/components/wall/wall-forms";
import { WallAuthorLine, WallPostBadges } from "@/components/wall/wall-labels";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { WallPager } from "@/components/wall/wall-pager";
import { postWallAction, voteWallAction } from "@/app/wall/actions";
import { fetchWall } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { parseWallQuery, WALL_KIND_LABELS, WALL_SORT_LABELS, wallBlockedReason, wallHref } from "@/utils/wall";

export const metadata: Metadata = pageMetadata({
  title: "Wall",
  description: "XenoPhobiA 會員的塗鴉牆：留下一句話，或許個願望。",
  path: "/wall",
  robots: { index: false },
});

const KINDS = [null, "chat", "wish"] as const;
const SORTS = ["hot", "newest"] as const;

/**
 * /wall (spec member-wall 「塗鴉牆的清單檢視」): members leave a line or a wish. Kind, order and page are links
 * (state in the URL) and every action is a form, so it all works without JavaScript. The backend decides what
 * is hot, who may do what and what an anonymous writer is called.
 */
export default async function WallPage({ searchParams }: PageProps<"/wall">) {
  const query = parseWallQuery(await searchParams);
  const list = await fetchWall(query);
  if (!list) return <WallMembersOnly />;

  const votingBlocked = wallBlockedReason(list.access, "voting");
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader
          eyebrow="WALL / MEMBERS"
          title="塗鴉牆"
          description="留下一句話，或許個願望。被管理員採納的許願會留在貢獻牆，也會得到點數。"
          actions={<TextLink href="/wall/contributions">貢獻牆</TextLink>}
        />
      </Section>
      <Section spacing="tight">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <section aria-labelledby="wall-write" className="flex flex-col gap-4">
            <Heading level={2} size={3} id="wall-write">
              寫一則
            </Heading>
            <WallPostForm
              post={postWallAction}
              left={list.access.postsLeftToday}
              blocked={wallBlockedReason(list.access, "posting")}
            />
          </section>
          <div>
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
            </div>
            {votingBlocked && (
              <p role="note" className="mt-4 border-l-2 border-line-strong pl-3 text-caption text-ink-secondary">
                {votingBlocked}
              </p>
            )}
            {list.items.length === 0 ? (
              <p className="mt-8 text-body text-ink-secondary">還沒有人留言，來寫第一則吧。</p>
            ) : (
              <ul aria-label="留言">
                {list.items.map((post) => (
                  <li key={post.id} className="flex flex-col gap-3 border-b border-line py-6" data-wall-post={post.id}>
                    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                      <WallAuthorLine author={post.author} />
                      <WallPostBadges post={post} />
                    </div>
                    <TextLink
                      href={`/wall/${post.id}`}
                      className="self-start text-lead text-ink [overflow-wrap:anywhere]"
                    >
                      {post.text}
                    </TextLink>
                    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                      <ClipVoteForm
                        vote={voteWallAction.bind(null, post.id)}
                        likes={post.likes}
                        dislikes={post.dislikes}
                        myVote={post.myVote}
                        disabled={votingBlocked !== null}
                      />
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="inline-flex items-center gap-2 text-caption text-ink-secondary">
                          <MessageSquare aria-hidden="true" className="size-4" />
                          {post.replyCount} 則回覆
                        </span>
                        <MetaLabel>
                          <time dateTime={post.createdAt}>{formatTaipeiDateTime(post.createdAt)}</time>
                        </MetaLabel>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <WallPager
              label="留言分頁"
              page={query.page}
              total={list.total}
              pageSize={list.pageSize}
              hrefOf={(page) => wallHref({ ...query, page })}
            />
          </div>
        </div>
      </Section>
    </main>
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
