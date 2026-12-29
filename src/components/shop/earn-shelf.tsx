import { CalendarCheck, Flame, Gift } from "lucide-react";
import { claimPointCampaignAction, claimQuestAction } from "@/app/member/actions";
import { TextLink } from "@/components/brand/text-link";
import { FriendActionButton } from "@/components/member/friend-forms";
import { QuestGoalLink } from "@/components/member/quest-goal-link";
import { ProductCard, ProductGrid, ProductShelf, ShelfStatus } from "@/components/shop/product-card";
import { signIn } from "@/components/shop/sign-in-link";
import type { Shop } from "@/types/ice-cream";
import type { ShopQuest } from "@/types/quest";
import { questIcon } from "@/utils/quests";
import { shopDateText, TASKS_SHELF_ID } from "@/utils/shop-views";

const PICTURE_CLASSES = "size-14";

/**
 * A quest card's action, from the backend's state (null for visitors). A claimed one keeps the same
 * form mounted, so 「已領取 N 點」 survives the refresh that marks it claimed.
 */
function questAction(quest: ShopQuest) {
  if (quest.state === null) return signIn("登入會員後即可領取");
  if (quest.state === "todo") return <QuestGoalLink code={quest.code} />;
  return (
    <FriendActionButton
      action={claimQuestAction.bind(null, quest.code)}
      label="領取"
      primary
      done={quest.state === "claimed" ? <ShelfStatus kind="done">已領取</ShelfStatus> : undefined}
    />
  );
}

/**
 * The 賺點數 view: running 限時領點, the daily check-in, the running streak campaign and the newbie
 * quests. What the member has claimed stays in its place in the list but is folded away by CSS
 * (`.task-shelf` in globals.css) until the checkbox is ticked, except a card whose answer is showing:
 * moving it to another list would drop the form and its 「已領取 N 點」 (spec point-shop 收起已領取的項目).
 */
export function EarnShelf({ shop, signedIn }: { shop: Shop; signedIn: boolean }) {
  const checkInLink = signedIn ? <TextLink href="/member?tab=points">前往簽到</TextLink> : signIn("登入會員後即可簽到");
  const claimed =
    (shop.pointCampaigns ?? []).filter((campaign) => campaign.claimed).length +
    (shop.quests ?? []).filter((quest) => quest.state === "claimed").length;

  return (
    <ProductShelf id={TASKS_SHELF_ID} title="點數任務" grid={false}>
      <div className="task-shelf">
        {claimed > 0 && (
          <label className="task-shelf-toggle mt-4 w-fit cursor-pointer items-center gap-2 text-body text-ink-secondary hover:text-ink">
            <input type="checkbox" data-show-claimed className="size-4 accent-signal" />
            顯示已領取的 {claimed} 項
          </label>
        )}
        <ProductGrid labelledBy={TASKS_SHELF_ID} dense>
          {(shop.pointCampaigns ?? []).map((campaign) => (
            <ProductCard
              dense
              key={campaign.id}
              done={campaign.claimed}
              id={`product-point-campaign-${campaign.id}`}
              tag="期間限定"
              picture={<Gift aria-hidden="true" className={PICTURE_CLASSES} />}
              name={campaign.title}
              price={`+${campaign.points} 點`}
              terms={["每人限領一次", `${shopDateText(campaign.endDate)} 結束`]}
              action={
                !signedIn ? (
                  signIn("登入會員後即可領取")
                ) : (
                  <FriendActionButton
                    action={claimPointCampaignAction.bind(null, campaign.id)}
                    label="領取"
                    primary
                    done={campaign.claimed ? <ShelfStatus kind="done">已領取</ShelfStatus> : undefined}
                  />
                )
              }
            />
          ))}
          <ProductCard
            dense
            id="product-checkin"
            picture={<CalendarCheck aria-hidden="true" className={PICTURE_CLASSES} />}
            name="每日簽到"
            price={`+${shop.checkin.points} 點`}
            terms={["每天一次（台灣時間）"]}
            action={checkInLink}
          />
          {shop.streakCampaign && (
            <ProductCard
              dense
              id="product-streak"
              picture={<Flame aria-hidden="true" className={PICTURE_CLASSES} />}
              name={shop.streakCampaign.title}
              price="+1 點"
              terms={[
                `連續簽到滿 ${shop.streakCampaign.requiredDays} 天`,
                `${shopDateText(shop.streakCampaign.endDate)} 結束`,
              ]}
              action={checkInLink}
            />
          )}
          {(shop.quests ?? []).map((quest) => {
            const Icon = questIcon(quest.code);
            return (
              <ProductCard
                dense
                key={quest.code}
                done={quest.state === "claimed"}
                id={`product-quest-${quest.code}`}
                tag="新手任務"
                picture={<Icon aria-hidden="true" className={PICTURE_CLASSES} />}
                name={quest.title}
                price={`+${quest.points} 點`}
                terms={[quest.description, "每人限領一次"]}
                action={questAction(quest)}
              />
            );
          })}
        </ProductGrid>
      </div>
    </ProductShelf>
  );
}
