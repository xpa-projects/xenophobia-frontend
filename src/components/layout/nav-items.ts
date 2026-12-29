import {
  BookOpen,
  Clapperboard,
  Car,
  Crosshair,
  Crown,
  Gamepad2,
  Info,
  MessagesSquare,
  Newspaper,
  PartyPopper,
  Store,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { GAME_PAGES } from "@/utils/game-pages";

/** Which waiting count a link shows: Member's ice creams waiting, or News's unread messages. */
export type NavCount = "iceCreams" | "news";

export type NavLink = {
  kind: "link";
  href: string;
  label: string;
  lang: "en";
  icon: LucideIcon;
  count?: NavCount;
  /** Other path prefixes that count as this link's section (a game's tabs live on several paths). */
  sections?: readonly string[];
};

/** Pages that are looked up now and then, behind one button (a popover) instead of side by side. */
export type NavGroup = {
  kind: "group";
  id: string;
  label: string;
  lang: "en";
  icon: LucideIcon;
  items: readonly NavLink[];
};

/**
 * Primary navigation. Kept outside the "use client" NavLinks module so Server Components can
 * read it. Labels are English on a zh-Hant page, so each carries lang for screen readers. The
 * icon is decorative (header and mobile menu); the label stays the link's name. Five items:
 * "Games" first (one item per game, its tabs are on the game's pages), Party, the "Community"
 * group (rankings, clips and the pages about the site), Shop and Member.
 */
export const NAV_ITEMS: readonly (NavLink | NavGroup)[] = [
  {
    kind: "group",
    id: "nav-games",
    label: "Games",
    lang: "en",
    icon: Gamepad2,
    items: [
      {
        kind: "link",
        href: GAME_PAGES.cs2.href,
        label: GAME_PAGES.cs2.name,
        lang: "en",
        icon: Crosshair,
        sections: GAME_PAGES.cs2.sections,
      },
      {
        kind: "link",
        href: GAME_PAGES.ac.href,
        label: GAME_PAGES.ac.name,
        lang: "en",
        icon: Car,
        sections: GAME_PAGES.ac.sections,
      },
    ],
  },
  { kind: "link", href: "/party", label: "Party", lang: "en", icon: PartyPopper },
  {
    kind: "group",
    id: "nav-community",
    label: "Community",
    lang: "en",
    icon: UsersRound,
    items: [
      { kind: "link", href: "/legends", label: "Legends", lang: "en", icon: Crown },
      { kind: "link", href: "/clips", label: "Clips", lang: "en", icon: Clapperboard },
      { kind: "link", href: "/wall", label: "Wall", lang: "en", icon: MessagesSquare },
      { kind: "link", href: "/news", label: "News", lang: "en", icon: Newspaper, count: "news" },
      { kind: "link", href: "/guide", label: "Guide", lang: "en", icon: BookOpen },
      { kind: "link", href: "/about", label: "About", lang: "en", icon: Info },
    ],
  },
  { kind: "link", href: "/shop", label: "Shop", lang: "en", icon: Store },
  { kind: "link", href: "/member", label: "Member", lang: "en", icon: UserRound, count: "iceCreams" },
];

/** The home link the footer lists before the others. */
export const HOME_NAV_ITEM = { href: "/", label: "Home", lang: "en" } as const;

/** Every link in order with the groups opened up (the footer lists them flat). */
export function flatNavLinks(): NavLink[] {
  return NAV_ITEMS.flatMap((item) => (item.kind === "group" ? [...item.items] : [item]));
}
