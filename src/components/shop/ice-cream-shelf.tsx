import { claimIceCampaignAction } from "@/app/member/actions";
import { TextLink } from "@/components/brand/text-link";
import { FriendActionButton } from "@/components/member/friend-forms";
import { ProductCard, ProductShelf, ShelfStatus } from "@/components/shop/product-card";
import { signIn } from "@/components/shop/sign-in-link";
import type { Shop } from "@/types/ice-cream";
import { ICE_CREAMS_SHELF_ID, shopDateText } from "@/utils/shop-views";

/** The limited ice creams running now, free once per member and period; also on the shop's home page. */
export function iceCampaignCards(shop: Shop, signedIn: boolean) {
  return shop.iceCampaigns.map((campaign) => (
    <ProductCard
      key={campaign.id}
      id={`product-${campaign.id}`}
      tag="期間限定"
      name={`${campaign.title}・冰炫風`}
      price="免費"
      terms={["每人限兌換一次", `${shopDateText(campaign.endDate)} 結束`]}
      action={
        !signedIn ? (
          signIn("登入會員後即可兌換")
        ) : campaign.claimed ? (
          <ShelfStatus kind="done">已兌換</ShelfStatus>
        ) : (
          <FriendActionButton action={claimIceCampaignAction.bind(null, campaign.id)} label="兌換" primary />
        )
      }
    />
  ));
}

/** The 冰炫風 view: the limited ones (tagged 期間限定), then issuing your own. */
export function IceCreamShelf({ shop, signedIn }: { shop: Shop; signedIn: boolean }) {
  return (
    <ProductShelf id={ICE_CREAMS_SHELF_ID} title="冰炫風">
      {iceCampaignCards(shop, signedIn)}
      <ProductCard
        id="product-create"
        name="冰炫風"
        price={`${shop.createCost} 點`}
        terms={["送給好友", "由你兌現"]}
        action={
          signedIn ? <TextLink href="/member?tab=ice-creams">到我的冰炫風建立</TextLink> : signIn("登入會員後即可建立")
        }
      />
    </ProductShelf>
  );
}
