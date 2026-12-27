"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { MemberActionState } from "@/types/member";

export type CardFriendAction = (state: MemberActionState, form: FormData) => Promise<MemberActionState>;

const CardFriendActionContext = createContext<CardFriendAction | null>(null);

/**
 * Hands the player cards their 加好友 Server Action: the root layout (a server component) passes
 * `requestFriendByCardAction` in, so the cards' client module never imports a Server Action (which also
 * keeps Next's server code out of component tests). Without it a card offers no 加好友.
 */
export function PlayerCardActionsProvider({
  requestFriend,
  children,
}: {
  requestFriend: CardFriendAction;
  children: ReactNode;
}) {
  return <CardFriendActionContext value={requestFriend}>{children}</CardFriendActionContext>;
}

export function useCardFriendAction(): CardFriendAction | null {
  return useContext(CardFriendActionContext);
}
