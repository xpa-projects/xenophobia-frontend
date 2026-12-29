import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PlayerIdentityView } from "@/types/identity";
import type { MemberActionState } from "@/types/member";
import type { PlayerCard } from "@/types/player-card";
import { PlayerIdentity } from "./player-identity";
import { PlayerCardActionsProvider } from "./player-card-actions";
import { PlayerCardPanel } from "./player-card";

const FACE = "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp";
const title = { template: "title.basic", params: { text: "戰場支配者", textColor: "#ffffff" }, imageUrl: null };

const ming: PlayerIdentityView = {
  kind: "member",
  nickname: "阿明",
  faceUrl: FACE,
  memberTitle: title,
  frame: null,
  cardRef: "11111111-1111-4111-8111-111111111111",
};

const fullCard = (viewer: PlayerCard["viewer"]): PlayerCard => ({
  identity: ming,
  avatar: {
    canvas: { size: 1024, face: { x: 256, y: 192, size: 448 } },
    layers: [{ slot: "base", imageUrl: "/b.png" }],
  },
  iceShowcase: [{ id: "i1", serial: 7, cup: null, issuerName: "管理員" }],
  stats: {
    cs2: { rating: 1052, matches: 30, wins: 17 },
    ac: { starts: 8, wins: 2 },
    legends: { place: 4, points: 23 },
  },
  viewer,
});

function answer(body: unknown, status = 200) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) });
}

/** The browser fires `toggle` when a popover opens; jsdom does not, so the test fires it. */
async function open(card: HTMLElement) {
  const event = new Event("toggle");
  Object.assign(event, { newState: "open", oldState: "closed" });
  await act(async () => {
    card.dispatchEvent(event);
  });
}

const cardOf = (button: HTMLElement) => document.getElementById(button.getAttribute("popovertarget")!)!;

describe("PlayerCardTrigger (spec player-card)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("makes only a member's face a button named for their card; guests' and non-members' stay pictures", () => {
    render(
      <>
        <PlayerIdentity identity={ming} density="M" setting="community" />
        <PlayerIdentity
          identity={{ ...ming, kind: "guest", nickname: "路人", faceUrl: null, memberTitle: null, cardRef: null }}
          density="M"
          setting="community"
        />
        <PlayerIdentity
          identity={{ ...ming, kind: "member", nickname: "沒有名片", cardRef: null }}
          density="M"
          setting="community"
        />
      </>,
    );
    const buttons = screen.getAllByRole("button", { name: /的玩家名片$/ });
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName("查看 阿明 的玩家名片");
    expect(buttons[0].querySelector("[data-face-thumb]")).not.toBeNull();
  });

  it("shows the row's basics before loading, and a note for browsers without JavaScript", () => {
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    expect(card).toHaveAttribute("popover", "auto");
    expect(card).toHaveAttribute("role", "dialog");
    expect(card).toHaveAccessibleName("玩家名片");
    expect(within(card).getByText("阿明")).toBeInTheDocument();
    expect(within(card).getByText("戰場支配者")).toBeInTheDocument();
    expect(card.querySelector("noscript")).not.toBeNull();
    expect(card.querySelector("[data-player-card-stats]")).toBeNull();
  });

  it("reads the whole card once when first opened: avatar, stats and ice creams", async () => {
    answer(fullCard(null));
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    expect(global.fetch).toHaveBeenCalledWith(`/player-cards/${ming.cardRef}`, { cache: "no-store" });
    await waitFor(() => expect(card.querySelector("[data-player-card-stats]")).not.toBeNull());
    const stats = card.querySelector("[data-player-card-stats]")!;
    expect(stats).toHaveTextContent("CS2 評分1052");
    expect(stats).toHaveTextContent("CS2 場次30 場・勝 17");
    expect(stats).toHaveTextContent("賽車出賽8 次・分站冠軍 2");
    expect(stats).toHaveTextContent("傳奇榜第 4 名・23 分");
    expect(card.querySelector("[data-avatar]")).not.toBeNull();
    expect(within(card).getByRole("region", { name: "冰炫風展示" })).toHaveTextContent("管理員 發行");
    expect(within(card).getByRole("link", { name: "登入會員後可以加好友" })).toHaveAttribute("href", "/member/login");

    await open(card);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("leaves out stats and ice creams the member has none of", async () => {
    answer({ ...fullCard(null), iceShowcase: [], stats: { cs2: null, ac: null, legends: null } });
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    await waitFor(() => expect(within(card).getByRole("link", { name: /加好友/ })).toBeInTheDocument());
    expect(card.querySelector("[data-player-card-stats]")).toBeNull();
    expect(card.querySelector("[data-player-card-ice]")).toBeNull();
  });

  it("says when the card cannot be read and keeps the basics", async () => {
    answer({ message: "找不到這位會員" }, 404);
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    await waitFor(() => expect(within(card).getByText("名片暫時無法載入，請稍後再試。")).toBeInTheDocument());
    expect(within(card).getByText("阿明")).toBeInTheDocument();
  });

  it.each([
    [{ relation: "self", friendHref: null }, "link", "前往會員頁", "/member"],
    [{ relation: "friend", friendHref: "/member/friends/m2" }, "link", "查看好友頁", "/member/friends/m2"],
    [{ relation: "received", friendHref: null }, "button", "打開好友側欄回覆", null],
  ] as const)("offers what fits the viewer: %o", async (viewer, role, name, href) => {
    answer(fullCard(viewer));
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    const action = await within(card).findByRole(role, { name });
    if (href) expect(action).toHaveAttribute("href", href);
  });

  it("sends a friend request from the card and reads it again", async () => {
    answer(fullCard({ relation: "none", friendHref: null }));
    const request = jest.fn(async (_: MemberActionState, form: FormData): Promise<MemberActionState> => ({
      ok: true,
      message: `sent ${String(form.get("cardRef"))}`,
    }));
    render(
      <PlayerCardActionsProvider requestFriend={request}>
        <PlayerIdentity identity={ming} density="M" setting="community" />
      </PlayerCardActionsProvider>,
    );
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    const add = await within(card).findByRole("button", { name: "加好友" });
    answer(fullCard({ relation: "sent", friendHref: null }));
    await act(async () => {
      fireEvent.click(add);
    });
    await waitFor(() => expect(within(card).getByText("已送出好友邀請，等待對方回覆。")).toBeInTheDocument());
    expect(request.mock.calls[0][1].get("cardRef")).toBe(ming.cardRef);
  });

  it("offers no 加好友 without the layout's action", async () => {
    answer(fullCard({ relation: "none", friendHref: null }));
    render(<PlayerIdentity identity={ming} density="M" setting="community" />);
    const card = cardOf(screen.getByRole("button", { name: "查看 阿明 的玩家名片" }));
    await open(card);
    await waitFor(() => expect(card.querySelector("[data-player-card-stats]")).not.toBeNull());
    expect(within(card).queryByRole("button", { name: "加好友" })).toBeNull();
  });

  it("lays a card already read on a page, without actions or the JavaScript note", () => {
    const { container } = render(
      <PlayerCardPanel card={fullCard({ relation: "friend", friendHref: "/member/friends/m" })} />,
    );
    const panel = container.querySelector("[data-player-card-panel]")!;
    expect(panel).toHaveTextContent("阿明");
    expect(within(panel as HTMLElement).getByText("1052")).toBeInTheDocument();
    expect(within(panel as HTMLElement).getByRole("region", { name: "冰炫風展示" })).toBeInTheDocument();
    expect(within(panel as HTMLElement).queryByRole("link")).toBeNull();
    expect(panel.querySelector("noscript")).toBeNull();
  });

  it("says how many wishes were adopted, only when the backend does", () => {
    const { rerender } = render(<PlayerCardPanel card={{ ...fullCard(null), wallAdoptions: 2 }} />);
    expect(screen.getByText("許願被採納 2 次")).toBeInTheDocument();
    rerender(<PlayerCardPanel card={{ ...fullCard(null), wallAdoptions: null }} />);
    expect(screen.queryByText("塗鴉牆")).toBeNull();
  });
});
