import { CardGrid } from "@/components/brand/card-grid";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { DrawPoolCard } from "@/components/draws/draw-pool-card";
import { DrawSpotlight } from "@/components/draws/draw-spotlight";
import type { DrawPools } from "@/types/avatar-draw";

/** Pools beside the one that goes first; also how many announced ones stand in while none is open. */
const HOME_POOL_LIMIT = 3;

/** Whether the home page has a pool to lead with: one open, or one announced. */
export function hasHomeDraws(draws: DrawPools | null): draws is DrawPools {
  return !!draws && (draws.pools.length > 0 || draws.others.some((pool) => pool.status === "upcoming"));
}

/**
 * 外觀補給 on the shop's home page (spec point-shop 商店的抽獎入口): the pool that goes first and a few
 * more open ones, or the announced ones while none is open. Every pool leads to its own page, where
 * the chances and pities are; nothing is drawn here.
 */
export function HomeDraws({ draws }: { draws: DrawPools }) {
  const first = draws.pools.find((pool) => pool.id === draws.spotlight?.poolId) ?? draws.pools[0];
  const cards = (
    first ? draws.pools.filter((pool) => pool !== first) : draws.others.filter((pool) => pool.status === "upcoming")
  ).slice(0, HOME_POOL_LIMIT);
  return (
    <div data-home-draws className="flex flex-col gap-6">
      {first ? (
        <DrawSpotlight pool={first} look={draws.spotlight?.look ?? null} compact />
      ) : (
        <Heading level={2} id="home-draws-title">
          即將開放的外觀補給
        </Heading>
      )}
      {cards.length > 0 && (
        <CardGrid aria-label={first ? "其他獎池" : "即將開放的獎池"}>
          {cards.map((pool) => (
            <DrawPoolCard key={pool.id} pool={pool} canvas={draws.canvas} />
          ))}
        </CardGrid>
      )}
      <TextLink href="/shop/draws" className="w-fit text-body">
        看全部獎池
      </TextLink>
    </div>
  );
}
