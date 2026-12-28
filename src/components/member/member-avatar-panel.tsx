import { saveAvatarAction } from "@/app/member/actions";
import { TextLink } from "@/components/brand/text-link";
import type { MemberAvatarEditor } from "@/types/avatar";
import { AvatarDressForm } from "./avatar-dress-form";
import { MemberTabWide } from "./member-tabs";
import { WaitingParts } from "./waiting-parts";

/** The member page's 頭像 tab (spec member-avatar 換裝頁): the parts the member may use, a link to the shop's shelf, and owned parts still waiting for their character. */
export function MemberAvatarPanel({ editor }: { editor: MemberAvatarEditor | null }) {
  const ready = editor !== null && editor.slots.some((slot) => slot.parts.length > 0);
  return (
    <MemberTabWide id="avatar-title" eyebrow="Avatar" title="頭像">
      {editor?.moreInShop && (
        <p className="text-body text-ink-secondary" data-avatar-shop-link>
          這裡列出你能用的部件；更多部件可以到
          <TextLink href="/shop?category=avatar#shelf-cosmetics">點數商店的頭像分頁</TextLink>
          用點數購買，參加活動也可能拿到獎勵部件。
        </p>
      )}
      {editor && ready ? (
        <AvatarDressForm editor={editor} save={saveAvatarAction} />
      ) : (
        <p className="text-body text-ink-secondary">
          {editor === null ? "目前無法讀取頭像，請稍後再試。" : "頭像還在準備中，部件上架後就能在這裡換裝。"}
        </p>
      )}
      {editor && <WaitingParts parts={editor.waiting ?? []} canvas={editor.canvas} />}
    </MemberTabWide>
  );
}
