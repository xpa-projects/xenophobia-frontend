import { Check, Gift, MessageCircle, Scale, Sparkles, Star } from "lucide-react";
import { PlayerIdentity } from "@/components/identity/player-identity";
import { Badge } from "@/components/ui/badge";
import type { PlayerIdentityView } from "@/types/identity";
import type { WallAuthor, WallPost } from "@/types/wall";
import { WALL_KIND_LABELS, wallAuthorName } from "@/utils/wall";

/** A writer without an identity (anonymous, or gone): the outline face and the words, nothing to open. */
function identityOf(author: WallAuthor): PlayerIdentityView {
  if (author.kind === "member") return author.identity;
  return {
    kind: "deleted",
    nickname: wallAuthorName(author),
    faceUrl: null,
    memberTitle: null,
    frame: null,
    cardRef: null,
  };
}

/** Who wrote a message or a reply; `XS` where a name is one of several on a line. */
export function WallAuthorLine({ author, density = "M" }: { author: WallAuthor; density?: "M" | "XS" }) {
  return (
    <PlayerIdentity
      identity={identityOf(author)}
      density={density}
      setting={density === "XS" ? "inline" : "community"}
      className={density === "M" ? "w-fit max-w-full" : undefined}
    />
  );
}

/** What a message is and what became of it, in words with decorative icons (never colour alone). */
export function WallPostBadges({ post }: { post: WallPost }) {
  return (
    <div className="flex flex-wrap items-center gap-2" data-wall-badges>
      <Badge variant="outline">
        {post.kind === "wish" ? <Star aria-hidden="true" /> : <MessageCircle aria-hidden="true" />}
        {WALL_KIND_LABELS[post.kind]}
      </Badge>
      {post.status !== "open" && <WallStatusBadge status={post.status} />}
      {post.contested && (
        <Badge variant="outline">
          <Scale aria-hidden="true" />
          有爭議
        </Badge>
      )}
      {post.freshness === "new" && (
        <Badge variant="secondary">
          <Sparkles aria-hidden="true" />
          新留言
        </Badge>
      )}
      {post.mine && <span className="text-caption text-ink-muted">你的留言</span>}
    </div>
  );
}

export function WallStatusBadge({ status }: { status: "adopted" | "done" }) {
  return (
    <Badge>
      {status === "done" ? <Gift aria-hidden="true" /> : <Check aria-hidden="true" />}
      {status === "done" ? "已實現" : "已採納"}
    </Badge>
  );
}
