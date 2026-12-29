import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Gift, type LucideIcon, Scale, Sparkles, Star } from "lucide-react";
import { Heading } from "@/components/brand/typography";
import type { WallContribution, WallListItem } from "@/types/wall";
import { WALL_FOCUS_ID, wallAuthorName } from "@/utils/wall";
import type { StageBubble } from "./bubble-stage";

const SIZE_WORDS = { large: "很熱門", medium: "熱門", small: "" };
const FRESHNESS_WORDS = { new: "", recent: "這週的留言", older: "較早的留言" };

function Mark({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <span className="bubble-mark">
      <Icon aria-hidden="true" />
      {children}
      <span className="sr-only">，</span>
    </span>
  );
}

/** One bubble's link: the text cut to its size, what it is in words and icons, the rest for screen readers. */
function BubbleLink({
  href,
  text,
  author,
  marks,
  details,
  open,
  focusing,
}: {
  href: string;
  text: string;
  author: string;
  marks: ReactNode;
  details: string[];
  open: boolean;
  /** Another message is open: going on to this one replaces it, so back still closes the panel. */
  focusing: boolean;
}) {
  return (
    <Link
      href={`${href}#${WALL_FOCUS_ID}`}
      scroll={false}
      prefetch={false}
      replace={focusing}
      draggable={false}
      aria-current={open ? "true" : undefined}
      className="bubble-link"
    >
      <span className="bubble-marks">{marks}</span>
      <span className="bubble-text">{text}</span>
      <span className="sr-only">，</span>
      <span className="bubble-author">{author}</span>
      <span className="sr-only">，{details.filter(Boolean).join("，")}</span>
    </Link>
  );
}

const statusMark = (status: "adopted" | "done") =>
  status === "done" ? <Mark icon={Gift}>已實現</Mark> : <Mark icon={Check}>已採納</Mark>;

/** The wall's messages for the stage; how prominent and how new each is comes from the backend. */
export function wallBubbles(
  posts: WallListItem[],
  focusId: string | null,
  hrefOf: (id: string) => string,
): StageBubble[] {
  return posts.map((post) => ({
    id: post.id,
    size: post.size,
    tone: post.freshness,
    content: (
      <BubbleLink
        href={hrefOf(post.id)}
        text={post.text}
        author={wallAuthorName(post.author)}
        open={post.id === focusId}
        focusing={focusId !== null}
        marks={
          <>
            {post.kind === "wish" && <Mark icon={Star}>許願</Mark>}
            {post.status !== "open" && statusMark(post.status)}
            {post.contested && <Mark icon={Scale}>有爭議</Mark>}
            {post.freshness === "new" && <Mark icon={Sparkles}>新留言</Mark>}
          </>
        }
        details={[
          `讚 ${post.likes}`,
          `爛 ${post.dislikes}`,
          `${post.replyCount} 則回覆`,
          SIZE_WORDS[post.size],
          FRESHNESS_WORDS[post.freshness],
        ]}
      />
    ),
  }));
}

/** Adopted wishes, lit; all alike in size, since they are not ranked. */
export function contributionBubbles(
  wishes: WallContribution[],
  focusId: string | null,
  hrefOf: (id: string) => string,
): StageBubble[] {
  return wishes.map((wish) => {
    const status = wish.status === "done" ? "done" : "adopted";
    return {
      id: wish.id,
      size: "medium",
      tone: status,
      content: (
        <BubbleLink
          href={hrefOf(wish.id)}
          text={wish.text}
          author={wallAuthorName(wish.author)}
          open={wish.id === focusId}
          focusing={focusId !== null}
          marks={statusMark(status)}
          details={[`讚 ${wish.likes}`, `爛 ${wish.dislikes}`, `${wish.replyCount} 則回覆`]}
        />
      ),
    };
  });
}

/** The panel of a message that is gone (removed since the page was drawn, or a wrong address). */
export function BubbleNotFound({ titleId }: { titleId: string }) {
  return (
    <>
      <Heading level={2} size={3} id={titleId}>
        找不到這則留言
      </Heading>
      <p className="mt-3 text-body text-ink-secondary">它可能剛被管理員刪除。</p>
    </>
  );
}
