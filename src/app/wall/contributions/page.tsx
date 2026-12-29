import type { Metadata } from "next";
import { MetaLabel } from "@/components/brand/meta-label";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { WallAuthorLine, WallStatusBadge } from "@/components/wall/wall-labels";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { WallPager } from "@/components/wall/wall-pager";
import { fetchWallContributions } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { formatTaipeiDate } from "@/utils/datetime";
import { parseWallPage } from "@/utils/wall";

export const metadata: Metadata = pageMetadata({
  title: "塗鴉牆貢獻",
  description: "XenoPhobiA 會員的許願中，被採納與已經實現的那些。",
  path: "/wall/contributions",
  robots: { index: false },
});

const contributionsHref = (page: number) => (page > 1 ? `/wall/contributions?page=${page}` : "/wall/contributions");

/** 貢獻牆 (spec member-wall): adopted and fulfilled wishes, latest first, with who helped; never the points. */
export default async function WallContributionsPage({ searchParams }: PageProps<"/wall/contributions">) {
  const page = parseWallPage((await searchParams).page);
  const list = await fetchWallContributions(page);
  if (!list) return <WallMembersOnly />;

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
      <Section spacing="tight">
        {list.items.length === 0 ? (
          <p className="text-body text-ink-secondary">還沒有許願被採納。</p>
        ) : (
          <ol aria-label="被採納的許願" className="border-t border-line">
            {list.items.map((wish) => (
              <li
                key={wish.id}
                className="grid gap-x-8 gap-y-3 border-b border-line py-6 md:grid-cols-[10rem_minmax(0,1fr)]"
              >
                <div className="flex flex-row flex-wrap items-center gap-3 md:flex-col md:items-start">
                  {wish.adoptedAt && (
                    <MetaLabel>
                      <time dateTime={wish.adoptedAt}>{formatTaipeiDate(wish.adoptedAt)}</time>
                    </MetaLabel>
                  )}
                  <WallStatusBadge status={wish.status === "done" ? "done" : "adopted"} />
                </div>
                <div className="flex flex-col gap-3">
                  <TextLink
                    href={`/wall/${wish.id}`}
                    className="self-start text-lead text-ink [overflow-wrap:anywhere]"
                  >
                    {wish.text}
                  </TextLink>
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
                </div>
              </li>
            ))}
          </ol>
        )}
        <WallPager
          label="貢獻牆分頁"
          page={page}
          total={list.total}
          pageSize={list.pageSize}
          hrefOf={contributionsHref}
        />
      </Section>
    </main>
  );
}
