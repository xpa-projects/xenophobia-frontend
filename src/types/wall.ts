import type { PlayerIdentityView } from "@/types/identity";

/** Shapes of the backend's members wall (spec member-wall). */

export type WallKind = "chat" | "wish";
export type WallStatus = "open" | "adopted" | "done";
export type WallVote = "like" | "dislike";
/** Whether the member may use a feature now (the backend decides): paused site-wide, or not in their role. */
export type WallAccessState = "allowed" | "paused" | "denied";

/** Who wrote something; an anonymous writer is only a label, never anything that identifies them. */
export type WallAuthor =
  { kind: "member"; identity: PlayerIdentityView } | { kind: "anonymous"; label: string } | { kind: "deleted" };

export type WallPost = {
  id: string;
  kind: WallKind;
  text: string;
  author: WallAuthor;
  /** Written by the viewer; only they are told. */
  mine: boolean;
  createdAt: string;
  status: WallStatus;
  adoptedAt: string | null;
  /** The published news a fulfilled wish links to. */
  news: { id: string; title: string } | null;
  likes: number;
  dislikes: number;
  myVote: WallVote | null;
  replyCount: number;
  freshness: "new" | "recent" | "older";
  contested: boolean;
  reported: boolean;
  /** The viewer's own adopted anonymous wish: they may still show their nickname. */
  canReveal: boolean;
};

export type WallListItem = WallPost & { size: "large" | "medium" | "small" };

export type WallReply = {
  id: string;
  text: string;
  author: WallAuthor;
  isOriginalPoster: boolean;
  mine: boolean;
  createdAt: string;
  /** Received points when the wish was adopted. */
  rewarded: boolean;
  /** The quoted reply; `author` null once an admin removed it. */
  quote: { author: WallAuthor | null; excerpt: string } | null;
  reported: boolean;
};

export type WallAccess = {
  posting: WallAccessState;
  voting: WallAccessState;
  reporting: WallAccessState;
  postsLeftToday: number;
  repliesLeftToday: number;
  reportsLeftToday: number;
};

export type WallList = {
  items: WallListItem[];
  total: number;
  page: number;
  pageSize: number;
  access: WallAccess;
};

export type WallThread = { post: WallPost; replies: WallReply[]; access: WallAccess };

export type WallContribution = WallPost & { contributors: WallAuthor[] };

export type WallContributions = { items: WallContribution[]; total: number; page: number; pageSize: number };
