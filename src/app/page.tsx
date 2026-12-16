import type { Metadata } from "next";
import { KonamiEasterEgg } from "@/components/easter-eggs/konami-easter-egg";
import { HOME_TITLE, pageMetadata } from "@/lib/page-metadata";
import {
  fetchAboutContent,
  fetchAllParties,
  fetchHomeNews,
  fetchLegends,
  fetchUpcomingParty,
} from "@/lib/public-content-client";
import { Closing } from "./_sections/closing";
import { Events } from "./_sections/events";
import { GameCards } from "./_sections/game-cards";
import { Games } from "./_sections/games";
import { Hero } from "./_sections/hero";
import { Legends } from "./_sections/legends";
import { BrandMarquee } from "./_sections/marquee";
import { News } from "./_sections/news";
import { Start } from "./_sections/start";
import { Statement } from "./_sections/statement";

export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: "XenoPhobiA 玩家社群：派對活動、CS2 內戰、Assetto Corsa 賽車與傳奇榜。",
  path: "/",
  absoluteTitle: true,
});

/**
 * Brand home (spec party-catalog 首頁): Hero, Start (three ways in), Games (game cards, then the carousel), Events,
 * News (最新消息 only; the milestones live on /about), Legends, the scrolling wordmark, the brand statement and
 * Closing. Chapter numbers are given here, in that order. Rendered on the server per request.
 */
export default async function HomePage() {
  const [about, upcoming, parties, legends, news] = await Promise.all([
    fetchAboutContent(),
    fetchUpcomingParty(),
    fetchAllParties(),
    fetchLegends(),
    fetchHomeNews(),
  ]);
  const { teamProfile, games, contactInfo, stats } = about;

  return (
    <main id="main">
      <Hero profile={teamProfile} nextParty={upcoming.nextParty} />
      <Start index={1} />
      <Games games={games} index={2} lead={<GameCards />} />
      <Events
        nextParty={upcoming.nextParty}
        recentParties={upcoming.recentParties}
        pastParties={upcoming.pastParties}
        index={3}
      />
      <News items={news} index={4} />
      <Legends legends={legends} index={5} />
      <BrandMarquee name={teamProfile.name} />
      <Statement
        profile={teamProfile}
        stats={{ members: stats.members, parties: parties.length, games: games.length }}
        index={6}
      />
      <Closing profile={teamProfile} contacts={contactInfo} />
      <KonamiEasterEgg />
    </main>
  );
}
