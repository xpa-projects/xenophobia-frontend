import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { WallMembersOnly } from "@/components/wall/wall-members-only";
import { WallMessage, WallReplies } from "@/components/wall/wall-thread";
import { fetchWallThread } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";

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

  const href = `/wall/${thread.post.id}`;
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/wall" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 塗鴉牆
        </TextLink>
        <div className="mt-8">
          <WallMessage thread={thread} titleId="page-title" level={1} />
        </div>
      </Section>
      <Section spacing="tight" labelledBy="replies-title">
        <WallReplies
          thread={thread}
          level={2}
          quote={typeof quote === "string" ? quote : null}
          href={href}
          quoteHref={(replyId) => `${href}?quote=${replyId}`}
        />
      </Section>
    </main>
  );
}
