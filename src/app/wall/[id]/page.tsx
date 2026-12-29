import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, Quote } from "lucide-react";
import { MetaLabel } from "@/components/brand/meta-label";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { ClipVoteForm } from "@/components/clips/clip-vote-form";
import { ReportDialog } from "@/components/report/report-dialog";
import { Badge } from "@/components/ui/badge";
import { RevealForm, WallReplyForm } from "@/components/wall/wall-forms";
import { WallAuthorLine, WallPostBadges } from "@/components/wall/wall-labels";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { replyWallAction, reportWallAction, revealWallAction, voteWallAction } from "@/app/wall/actions";
import { fetchWallThread } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import type { WallReply } from "@/types/wall";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { reportBlockedReason, WALL_REPORT_CATEGORIES, wallAuthorName, wallBlockedReason } from "@/utils/wall";

/** Fixed words whoever opens it: a pasted link must never preview what a member wrote. */
export async function generateMetadata({ params }: PageProps<"/wall/[id]">): Promise<Metadata> {
  const { id } = await params;
  return pageMetadata({
    title: "塗鴉牆留言",
    description: "XenoPhobiA 會員的塗鴉牆：登入會員後即可查看。",
    path: `/wall/${encodeURIComponent(id)}`,
    robots: { index: false },
  });
}

/**
 * One message with its replies, oldest first (spec member-wall 「單則留言頁」). Quoting is a link
 * (`?quote=<reply>#reply`), so it works without JavaScript. Unknown and removed messages are a real 404.
 */
export default async function WallThreadPage({ params, searchParams }: PageProps<"/wall/[id]">) {
  const [{ id }, { quote }] = await Promise.all([params, searchParams]);
  const thread = await fetchWallThread(id);
  if (thread === "signed-out") return <WallMembersOnly />;
  if (thread === "not-found") notFound();

  const { post, replies, access } = thread;
  const href = `/wall/${post.id}`;
  const quoted = replies.find((reply) => reply.id === quote) ?? null;
  const votingBlocked = wallBlockedReason(access, "voting");
  const reportBlocked = reportBlockedReason(access);
  const notes = [votingBlocked, wallBlockedReason(access, "reporting")].filter(Boolean);

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/wall" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 塗鴉牆
        </TextLink>
        <article className="mt-8 flex max-w-4xl flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <WallAuthorLine author={post.author} />
            <MetaLabel>
              <time dateTime={post.createdAt}>{formatTaipeiDateTime(post.createdAt)}</time>
            </MetaLabel>
          </div>
          <Heading level={1} size={2} id="page-title" className="[overflow-wrap:anywhere]">
            {post.text}
          </Heading>
          <WallPostBadges post={post} />
          {post.news && (
            <p className="text-body text-ink-secondary">
              實現於：<TextLink href={`/news/${post.news.id}`}>{post.news.title}</TextLink>
            </p>
          )}
          {notes.length > 0 && (
            <p role="note" className="border-l-2 border-line-strong pl-3 text-caption text-ink-secondary">
              {notes.join("；")}
            </p>
          )}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <ClipVoteForm
              vote={voteWallAction.bind(null, post.id)}
              likes={post.likes}
              dislikes={post.dislikes}
              myVote={post.myVote}
              disabled={votingBlocked !== null}
            />
            <ReportDialog
              report={reportWallAction.bind(null, post.id, null)}
              dialogId="report-post"
              title="檢舉留言"
              target="這則留言"
              categories={WALL_REPORT_CATEGORIES}
              reported={post.reported}
              disabledReason={reportBlocked}
            >
              {post.mine
                ? "想刪除自己的留言時，也可以在這裡說明原因，請管理員處理。"
                : "管理員會查看這則留言，決定是否刪除。"}
            </ReportDialog>
          </div>
          {post.mine && <RevealForm reveal={revealWallAction.bind(null, post.id)} canReveal={post.canReveal} />}
        </article>
      </Section>
      <Section spacing="tight" labelledBy="replies-title">
        <div className="flex max-w-4xl flex-col gap-6">
          <Heading level={2} size={3} id="replies-title">
            {replies.length} 則回覆
          </Heading>
          {replies.length > 0 && (
            <ol aria-label="回覆" className="border-t border-line">
              {replies.map((reply) => (
                <li
                  key={reply.id}
                  id={`reply-${reply.id}`}
                  className="flex scroll-mt-24 flex-col gap-3 border-b border-line py-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <WallAuthorLine author={reply.author} />
                      <ReplyMarks reply={reply} />
                    </div>
                    <MetaLabel>
                      <time dateTime={reply.createdAt}>{formatTaipeiDateTime(reply.createdAt)}</time>
                    </MetaLabel>
                  </div>
                  {reply.quote && <QuoteBlock quote={reply.quote} />}
                  <p className="text-body whitespace-pre-line text-ink [overflow-wrap:anywhere]">{reply.text}</p>
                  <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
                    <TextLink
                      href={`${href}?quote=${reply.id}#reply`}
                      icon={Quote}
                      className="text-caption text-ink-secondary hover:text-ink"
                    >
                      引用<span className="sr-only">：{wallAuthorName(reply.author)}的回覆</span>
                    </TextLink>
                    <ReportDialog
                      report={reportWallAction.bind(null, post.id, reply.id)}
                      dialogId={`report-reply-${reply.id}`}
                      title="檢舉回覆"
                      target={`${wallAuthorName(reply.author)}的回覆`}
                      categories={WALL_REPORT_CATEGORIES}
                      reported={reply.reported}
                      disabledReason={reportBlocked}
                    >
                      {reply.mine
                        ? "想刪除自己的回覆時，也可以在這裡說明原因，請管理員處理。"
                        : `管理員會查看${wallAuthorName(reply.author)}的這則回覆，決定是否刪除。`}
                    </ReportDialog>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <div id="reply" className="scroll-mt-24">
            <WallReplyForm
              reply={replyWallAction.bind(null, post.id)}
              left={access.repliesLeftToday}
              blocked={wallBlockedReason(access, "posting")}
              quoteReplyId={quoted?.id ?? null}
              threadHref={href}
            >
              {quoted && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-quoting>
                  <QuoteBlock quote={{ author: quoted.author, excerpt: quoted.text }} />
                  <TextLink href={`${href}#reply`} className="text-caption">
                    不引用
                  </TextLink>
                </div>
              )}
            </WallReplyForm>
          </div>
        </div>
      </Section>
    </main>
  );
}

function ReplyMarks({ reply }: { reply: WallReply }) {
  // An anonymous author's own label already says 原 PO.
  const markPoster = reply.isOriginalPoster && reply.author.kind !== "anonymous";
  return (
    <>
      {markPoster && <Badge variant="outline">原 PO</Badge>}
      {reply.rewarded && (
        <Badge variant="secondary">
          <Award aria-hidden="true" />
          有貢獻
        </Badge>
      )}
      {reply.mine && <span className="text-caption text-ink-muted">你的回覆</span>}
    </>
  );
}

/** The quoted reply's writer and opening words, or that it is gone. */
function QuoteBlock({ quote }: { quote: NonNullable<WallReply["quote"]> }) {
  return (
    <blockquote className="min-w-0 border-l-2 border-line-strong pl-3 text-caption text-ink-secondary [overflow-wrap:anywhere]">
      {quote.author ? (
        <span className="line-clamp-2">
          {wallAuthorName(quote.author)}：{quote.excerpt}
        </span>
      ) : (
        "已刪除的回覆"
      )}
    </blockquote>
  );
}
