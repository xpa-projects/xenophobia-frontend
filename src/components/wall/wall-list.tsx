import { MessageSquare } from "lucide-react";
import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { ClipVoteForm } from "@/components/clips/clip-vote-form";
import { WallAuthorLine, WallPostBadges } from "@/components/wall/wall-labels";
import { voteWallAction } from "@/app/wall/actions";
import type { WallListItem } from "@/types/wall";
import { formatTaipeiDateTime } from "@/utils/datetime";

/** The messages as rows (`?view=list`), each linking to its own page. */
export function WallList({ items, votingBlocked }: { items: WallListItem[]; votingBlocked: boolean }) {
  return (
    <ul aria-label="留言">
      {items.map((post) => (
        <li key={post.id} className="flex flex-col gap-3 border-b border-line py-6" data-wall-post={post.id}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <WallAuthorLine author={post.author} />
            <WallPostBadges post={post} />
          </div>
          <TextLink href={`/wall/${post.id}`} className="self-start text-lead text-ink [overflow-wrap:anywhere]">
            {post.text}
          </TextLink>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <ClipVoteForm
              vote={voteWallAction.bind(null, post.id)}
              likes={post.likes}
              dislikes={post.dislikes}
              myVote={post.myVote}
              disabled={votingBlocked}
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
  );
}
