import { renderToStaticMarkup } from "react-dom/server";
import { PhysicalArrangementNote } from "@/components/member/member-ice-creams-panel";
import { cleanup, render, screen, within } from "@testing-library/react";
import {
  fetchMemberCosmetics,
  fetchMemberAvatar,
  fetchMemberPendingSummary,
  fetchMemberIceCreams,
  fetchMemberLegalChanges,
  fetchMemberLegends,
  fetchMemberMatches,
  fetchMemberNewsSummary,
  fetchMemberQueueStatus,
  fetchMemberRaceEntries,
  fetchMemberRaceLaps,
  fetchMemberPoints,
  fetchMemberProfile,
  fetchMemberVideoSubmissions,
} from "@/lib/member-session";
import { fetchAboutContent, fetchGuide } from "@/lib/public-content-client";
import type { MemberProfile, MemberVideoSubmissions } from "@/types/member";
import { markIceCreamsSeenAction } from "./actions";
import MemberPage from "./page";
import MemberLoginPage from "./login/page";
import MemberRegisterPage from "./register/page";
import MemberPasswordPage from "./password/page";

jest.mock("@/lib/member-session", () => ({
  fetchMemberProfile: jest.fn(),
  fetchMemberVideoSubmissions: jest.fn(),
  fetchMemberMatches: jest.fn(),
  fetchMemberRaceLaps: jest.fn(),
  fetchMemberPoints: jest.fn(),
  // Newbie quests are covered by their own tests; null leaves the list out here.
  fetchMemberQuests: jest.fn().mockResolvedValue(null),
  fetchMemberIceCreams: jest.fn(),
  fetchMemberCosmetics: jest.fn(),
  fetchMemberAvatar: jest.fn(),
  fetchMemberPendingSummary: jest.fn(),
  fetchMemberLegalChanges: jest.fn(),
  fetchMemberNewsSummary: jest.fn(),
  fetchMemberQueueStatus: jest.fn(),
  fetchMemberLegends: jest.fn(),
  fetchPlayerCard: jest.fn().mockResolvedValue(null),
  fetchMemberRaceEntries: jest.fn(),
}));
jest.mock("@/lib/public-content-client", () => ({
  fetchAboutContent: jest.fn(),
  fetchGuide: jest.fn().mockResolvedValue(null),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }) }));
// The forms call Server Actions; the pages only need them to exist.
jest.mock("./actions", () => ({
  loginAction: jest.fn(),
  logoutAction: jest.fn(),
  registerAction: jest.fn(),
  requestResetAction: jest.fn(),
  setPasswordAction: jest.fn(),
  startSteamLinkAction: jest.fn(),
  updateProfileAction: jest.fn(),
  saveAvatarAction: jest.fn(),
  acceptLegalAction: jest.fn(),
  checkInAction: jest.fn(),
  claimQuestAction: jest.fn(),
  createIceCreamAction: jest.fn(),
  giftIceCreamAction: jest.fn(),
  deleteIceCreamAction: jest.fn(),
  iceCreamStepAction: jest.fn(),
  redeemIceCreamAction: jest.fn(),
  markIceCreamsSeenAction: jest.fn(),
  registrationAction: jest.fn(),
  submitYoutubeVideoAction: jest.fn(),
  sendFriendRequestAction: jest.fn(),
  answerFriendRequestAction: jest.fn(),
  removeFriendAction: jest.fn(),
  acceptMatchInviteAction: jest.fn(),
  dismissMatchInviteAction: jest.fn(),
  equipCosmeticAction: jest.fn(),
  buyCosmeticPaletteAction: jest.fn(),
  setCosmeticPaletteAction: jest.fn(),
  changeCupAction: jest.fn(),
}));

const steamGuide = {
  ref: "steam",
  title: "Steam 登入安全說明",
  content: "我們拿不到你的 Steam 密碼。",
  imageUrl: null,
  imageAlt: "Steam 登入安全說明",
  video: null,
};

/** Page props for /member with an optional ?tab=. */
const memberProps = (tab?: string) =>
  ({
    searchParams: Promise.resolve(tab ? { tab } : {}),
    params: Promise.resolve({}),
  }) as unknown as PageProps<"/member">;

const submissions = (overrides: Partial<MemberVideoSubmissions> = {}): MemberVideoSubmissions => ({
  paused: false,
  canSubmit: true,
  uploadsLeftToday: 5,
  items: [
    {
      id: "s2",
      game: null,
      otherGameName: "Rainbow Six",
      title: "模糊的片段",
      recordedOn: "2026-10-20",
      source: "upload",
      youtubeId: null,
      status: "rejected",
      rejectReason: "畫面太模糊",
      // 04:00Z is 12:00 in Taiwan.
      createdAt: "2026-10-21T04:00:00.000Z",
      reviewedAt: "2026-10-22T04:00:00.000Z",
    },
    {
      id: "s1",
      game: { id: "g1", name: "CS2" },
      otherGameName: "",
      title: "Ace clutch",
      recordedOn: "2026-10-01",
      source: "youtube",
      youtubeId: "dQw4w9WgXcQ",
      status: "pending",
      rejectReason: "",
      createdAt: "2026-10-02T04:00:00.000Z",
      reviewedAt: null,
    },
  ],
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  (fetchAboutContent as jest.Mock).mockResolvedValue({ games: [{ id: "g1", name: "CS2", summary: "", videos: [] }] });
  (fetchMemberPendingSummary as jest.Mock).mockResolvedValue({ pending: 0, friends: 0, iceCreams: 0 });
  // The overview (the default tab) reads these; each test that cares sets its own answer.
  (fetchMemberNewsSummary as jest.Mock).mockResolvedValue({ unread: 0, reminders: [] });
  (fetchMemberQueueStatus as jest.Mock).mockResolvedValue(null);
  (fetchMemberLegends as jest.Mock).mockResolvedValue(null);
  (fetchMemberRaceEntries as jest.Mock).mockResolvedValue(null);
  (fetchMemberPoints as jest.Mock).mockResolvedValue(null);
  (fetchMemberMatches as jest.Mock).mockResolvedValue(null);
  (fetchMemberCosmetics as jest.Mock).mockResolvedValue(null);
});

const profile: MemberProfile = {
  name: "王小明",
  nickname: "小明",
  username: "ming",
  discordId: "ming#1234",
  memberCode: "XPA-0001",
  email: "ming@example.com",
  phone: "0912345678",
  role: { id: "r1", name: "一般會員" },
  parties: [
    {
      id: "p1",
      title: "十一月賽車",
      startDate: "2026-11-01",
      startTime: "19:00",
      endDate: "2026-11-01",
      endTime: "23:00",
      status: "active",
      registeredAt: "",
      subParties: [
        { id: "s1", title: "夜衝", startDateTime: "2026-11-01T22:00:00+08:00", endDateTime: "" },
        { id: "s2", title: "續攤", startDateTime: "", endDateTime: "" },
      ],
    },
  ],
  steam: null,
  canCreateMatch: false,
  canManageRaceProfiles: false,
  canHostRaceEvents: false,
  legalConsent: {
    required: false,
    documents: [
      { key: "privacy", title: "隱私權政策", version: 1, agreedVersion: 1, required: false },
      { key: "terms", title: "使用條款", version: 2, agreedVersion: 2, required: false },
    ],
  },
};

/** The member agreed to terms version 2; version 3 asks for renewed consent. */
const renewedTerms: MemberProfile["legalConsent"] = {
  required: true,
  documents: [
    { key: "privacy", title: "隱私權政策", version: 1, agreedVersion: 1, required: false },
    { key: "terms", title: "使用條款", version: 3, agreedVersion: 2, required: true },
  ],
};

const termsChanges = {
  documents: [
    {
      key: "terms",
      title: "使用條款",
      version: 3,
      agreedVersion: 2,
      comparison: {
        fromVersion: 2,
        blocks: [{ kind: "changed", removed: [], added: [[{ text: "退出條款", change: "added" }]] }],
      },
    },
  ],
};

/** Page props for /member with any query (e.g. ?steam= from /steam/callback). */
const memberQuery = (query: Record<string, string>) =>
  ({ searchParams: Promise.resolve(query), params: Promise.resolve({}) }) as unknown as PageProps<"/member">;

describe("/member", () => {
  it("asks for renewed consent instead of showing the tabs, whatever the tab", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, legalConsent: renewedTerms });
    (fetchMemberLegalChanges as jest.Mock).mockResolvedValue(termsChanges);
    render(await MemberPage(memberProps("points")));

    // The header stays: nickname, sign-out and Steam row.
    expect(screen.getByRole("heading", { level: 1, name: "小明" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登出" })).toBeInTheDocument();

    const panel = screen.getByRole("region", { name: "條款已更新" });
    // Only the document that needs consent is listed, with its version and what changed; its name opens its dialog.
    const items = within(panel).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("使用條款");
    expect(items[0]).toHaveTextContent("第 3 版");
    expect(within(items[0]).getByRole("button", { name: "使用條款" })).toHaveAttribute("popovertarget", "legal-terms");
    expect(items[0]).toHaveTextContent("與你同意的第 2 版相比");
    expect(within(items[0]).getByRole("region", { name: "使用條款的變更" })).toHaveTextContent("新增：退出條款");

    const consent = within(panel).getByRole("checkbox", { name: /我已閱讀並同意更新後的\s*使用條款/ });
    expect(consent).toBeRequired();
    expect(within(panel).queryByText(/隱私權政策/)).not.toBeInTheDocument();
    const form = consent.closest("form") as HTMLFormElement;
    expect(Object.fromEntries(new FormData(form))).toMatchObject({ termsVersion: "3", privacyVersion: "1" });
    expect(within(panel).getByRole("button", { name: "同意並繼續" })).toBeInTheDocument();

    expect(screen.queryByRole("navigation", { name: "會員專區" })).not.toBeInTheDocument();
    expect(fetchMemberPoints).not.toHaveBeenCalled();
    expect(fetchMemberPendingSummary).not.toHaveBeenCalled();
  });

  it("still lets the member read the full text and agree when the changes cannot be loaded", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, legalConsent: renewedTerms });
    (fetchMemberLegalChanges as jest.Mock).mockResolvedValue(null);
    render(await MemberPage(memberProps()));

    const panel = screen.getByRole("region", { name: "條款已更新" });
    const [item] = within(panel).getAllByRole("listitem");
    expect(within(item).getByRole("button", { name: "使用條款" })).toHaveAttribute("popovertarget", "legal-terms");
    expect(within(panel).queryByRole("region", { name: "使用條款的變更" })).not.toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "同意並繼續" })).toBeInTheDocument();
  });

  it("names both documents when both need consent", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({
      ...profile,
      legalConsent: {
        required: true,
        documents: renewedTerms.documents.map((document) => ({ ...document, agreedVersion: null, required: true })),
      },
    });
    render(await MemberPage(memberProps()));

    expect(
      screen.getByRole("checkbox", { name: /我已閱讀並同意更新後的\s*隱私權政策\s*與\s*使用條款/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "個人資料" })).not.toBeInTheDocument();
  });

  it("shows only how to become a member when nobody is signed in, whatever the tab", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
    render(await MemberPage(memberProps("videos")));

    expect(screen.getByText(/此頁僅限會員，請聯絡管理員開通/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /會員登入/ })).toHaveAttribute("href", "/member/login");
    expect(screen.getByRole("link", { name: /註冊會員/ })).toHaveAttribute("href", "/member/register");
    expect(screen.queryByText("ming@example.com")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "會員專區" })).not.toBeInTheDocument();
    expect(fetchMemberVideoSubmissions).not.toHaveBeenCalled();
  });

  it("shows the member's avatar hidden from assistive tech, or a person outline", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({
      ...profile,
      helmet: { template: "helmet.solid", params: { lineColor: "#f4f4f5" }, imageUrl: null },
      avatar: {
        canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } },
        layers: [
          { slot: "base", imageUrl: "/media/images/base.png" },
          { slot: "headwear", imageUrl: "/media/images/cap.png" },
        ],
      },
    });
    const { container, unmount } = render(await MemberPage(memberProps()));
    const avatar = container.querySelector('[data-avatar="full"]') as HTMLElement;
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect([...avatar.querySelectorAll("img")].map((img) => img.dataset.avatarLayer)).toEqual(["base", "headwear"]);
    // The helmet is no longer the member page's avatar.
    expect(container.querySelector("[data-helmet]")).toBeNull();
    // The page title still names the member; the avatar adds nothing to it.
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(profile.nickname);
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, avatar: undefined });
    const plain = render(await MemberPage(memberProps()));
    expect(plain.container.querySelector('[data-avatar="full"] [data-avatar-fallback]')).not.toBeNull();
  });

  it("opens the 頭像 tab with the dress-up form, or says avatars are still being prepared", async () => {
    const canvas = { size: 1024, face: { x: 312, y: 112, size: 400 } };
    (fetchMemberAvatar as jest.Mock).mockResolvedValue({
      canvas,
      slots: [
        {
          key: "base",
          label: "基本角色",
          required: true,
          parts: [{ id: "face", name: "標準臉", imageUrl: "/media/images/face.png" }],
          selected: "face",
        },
      ],
      avatar: { canvas, layers: [{ slot: "base", imageUrl: "/media/images/face.png" }] },
    });
    const { unmount } = render(await MemberPage(memberProps("avatar")));
    const region = screen.getByRole("region", { name: "頭像" });
    expect(within(region).getByRole("radio", { name: "標準臉" })).toBeChecked();
    expect(screen.getByRole("link", { name: "頭像" })).toHaveAttribute("aria-current", "page");
    expect(within(region).queryByRole("link", { name: "點數商店的頭像部件" })).not.toBeInTheDocument();
    unmount();

    (fetchMemberAvatar as jest.Mock).mockResolvedValue({ canvas, slots: [], avatar: { canvas, layers: [] } });
    render(await MemberPage(memberProps("avatar")));
    expect(screen.getByRole("region", { name: "頭像" })).toHaveTextContent("頭像還在準備中");
    expect(screen.queryByRole("button", { name: "儲存頭像" })).not.toBeInTheDocument();
  });

  it("links the 頭像 tab to the shop's shelf when more parts are for sale", async () => {
    const canvas = { size: 1024, face: { x: 312, y: 112, size: 400 } };
    (fetchMemberAvatar as jest.Mock).mockResolvedValue({
      canvas,
      slots: [
        {
          key: "base",
          label: "基本角色",
          required: true,
          parts: [{ id: "face", name: "標準臉", imageUrl: "/media/images/face.png" }],
          selected: "face",
        },
      ],
      avatar: { canvas, layers: [] },
      moreInShop: true,
    });
    render(await MemberPage(memberProps("avatar")));
    const region = screen.getByRole("region", { name: "頭像" });
    expect(within(region).getByRole("link", { name: "點數商店的頭像分頁" })).toHaveAttribute(
      "href",
      "/shop?category=avatar#shelf-cosmetics",
    );
  });

  it("shows the equipped title among the details, or where to equip one", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({
      ...profile,
      memberTitle: { template: "title.basic", params: { text: "派對常客", textColor: "#ffd166" }, imageUrl: null },
    });
    const { unmount } = render(await MemberPage(memberProps("profile")));
    const title = screen.getByText("稱號", { selector: "dt *" }).closest("div") as HTMLElement;
    expect(title).toHaveTextContent("稱號：派對常客");
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, memberTitle: null });
    render(await MemberPage(memberProps("profile")));
    const none = screen.getByText("稱號", { selector: "dt *" }).closest("div") as HTMLElement;
    expect(none).toHaveTextContent("還沒有裝備稱號");
    expect(within(none).getByRole("link", { name: "收藏" })).toHaveAttribute("href", "/member?tab=cosmetics");
  });

  it("opens 個人資料 at ?tab=profile: the details and the 稱呼/nickname form", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps("profile")));
    expect(fetchMemberLegalChanges).not.toHaveBeenCalled();

    const details = screen.getByRole("region", { name: "個人資料" });
    for (const value of ["XPA-0001", "王小明", "ming", "ming#1234", "ming@example.com", "0912345678", "一般會員"]) {
      expect(within(details).getAllByText(value).length).toBeGreaterThan(0);
    }
    expect(within(details).getByLabelText("暱稱")).toHaveValue("小明");
    expect(within(details).getByLabelText("稱呼")).toHaveValue("王小明");
    const tabs = screen.getByRole("navigation", { name: "會員專區" });
    expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["總覽", "/member"],
      ["個人資料", "/member?tab=profile"],
      ["參加的活動", "/member?tab=parties"],
      ["內戰場次", "/member?tab=matches"],
      ["我的最佳圈", "/member?tab=laps"],
      ["投稿影片", "/member?tab=videos"],
      ["點數", "/member?tab=points"],
      ["冰炫風", "/member?tab=ice-creams"],
      ["收藏", "/member?tab=cosmetics"],
      ["頭像", "/member?tab=avatar"],
    ]);
    expect(within(tabs).getByRole("link", { name: "個人資料" })).toHaveAttribute("aria-current", "page");
    expect(within(tabs).getByRole("link", { name: "投稿影片" })).not.toHaveAttribute("aria-current");
    for (const link of within(tabs).getAllByRole("link")) {
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.queryByRole("region", { name: "參加的活動" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登出" })).toBeInTheDocument();
    expect(fetchMemberVideoSubmissions).not.toHaveBeenCalled();
  });

  it("asks for the password again before linking Steam, in a form that works without JavaScript", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps()));

    const password = screen.getByLabelText(/目前的密碼/);
    expect(password).toHaveAttribute("type", "password");
    expect(password).toBeRequired();
    expect(password).toHaveAccessibleDescription(/綁定前請再輸入一次密碼。連續錯誤三次會鎖定帳號/);
    expect(password.closest("form")).toHaveAttribute("action");
    expect(screen.getByRole("button", { name: /綁定 Steam/ })).toHaveAttribute("type", "submit");
    expect(screen.queryByRole("link", { name: /綁定 Steam/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "忘記密碼？" })).toHaveAttribute("href", "/member/login#reset-title");
    expect(screen.getByText(/參加內戰需要綁定 Steam 帳號/)).toBeInTheDocument();
    // The Steam guide is not published in this test, so there is no 「安全嗎？」.
    expect(screen.queryByRole("button", { name: "安全嗎？" })).not.toBeInTheDocument();
  });

  it("puts the published Steam guide's 「安全嗎？」 beside the link form", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchGuide as jest.Mock).mockImplementation((ref: string) => Promise.resolve(ref === "steam" ? steamGuide : null));
    render(await MemberPage(memberProps()));

    expect(screen.getByRole("button", { name: "安全嗎？" })).toBeInTheDocument();
    (fetchGuide as jest.Mock).mockReset().mockResolvedValue(null);
  });

  it("asks for the password again when the link ticket was missing or expired", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberQuery({ steam: "reauth-required" })));

    expect(screen.getByRole("alert")).toHaveTextContent("請先輸入密碼再綁定 Steam；確認後 10 分鐘內有效。");
  });

  it("shows the linked Steam account, and that changing it is up to an admin", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({
      ...profile,
      steam: {
        playerId: "p1",
        steamId: "76561198000000001",
        steamName: "Ace",
        avatarUrl: null,
        profileUrl: "https://steamcommunity.com/profiles/76561198000000001",
        linkedAt: "2026-10-25T00:00:00.000Z",
        rating: 1000,
      },
    });
    render(await MemberPage(memberQuery({ steam: "linked" })));

    expect(screen.getByText("Ace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Steam 個人頁/ })).toHaveAttribute(
      "href",
      "https://steamcommunity.com/profiles/76561198000000001",
    );
    expect(screen.getByText("如需更換請聯絡管理員。")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("已綁定 Steam 帳號。");
    expect(screen.queryByRole("button", { name: /綁定 Steam/ })).not.toBeInTheDocument();
    expect(fetchGuide).not.toHaveBeenCalledWith("steam");
  });

  it("explains a refused Steam link", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberQuery({ steam: "link-refused" })));

    expect(screen.getByRole("alert")).toHaveTextContent(/已被其他會員使用/);
  });

  it("opens 總覽 by default and for an unknown tab", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    const { unmount } = render(await MemberPage(memberProps()));
    expect(screen.getByRole("region", { name: "總覽" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "總覽" })).toHaveAttribute("aria-current", "page");
    unmount();

    render(await MemberPage(memberProps("abc")));
    expect(screen.getByRole("region", { name: "總覽" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "個人資料" })).not.toBeInTheDocument();
  });

  it("lists the joined parties on their tab", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps("parties")));

    expect(screen.getByRole("link", { name: "參加的活動" })).toHaveAttribute("aria-current", "page");
    const joined = screen.getByRole("region", { name: "參加的活動" });
    expect(within(joined).getByRole("link", { name: "十一月賽車" })).toHaveAttribute("href", "/party/p1");
    expect(joined).toHaveTextContent("2026-11-01 19:00 – 23:00");
    const subParties = within(joined).getByRole("list", { name: "「十一月賽車」報名的子派對" });
    expect(
      within(subParties)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["夜衝11/01 22:00", "續攤待定"]);
    expect(screen.queryByLabelText("暱稱")).not.toBeInTheDocument();
  });

  it("offers 建立內戰場次 beside the Steam account only to members who may create scrims", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, canCreateMatch: true });
    const { unmount } = render(await MemberPage(memberProps()));
    expect(screen.getByRole("link", { name: /建立內戰場次/ })).toHaveAttribute("href", "/matches/new");
    // A primary (filled) button, not a plain link.
    expect(screen.getByRole("link", { name: /建立內戰場次/ })).toHaveClass("cta-primary");
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps()));
    expect(screen.queryByRole("link", { name: /建立內戰場次/ })).not.toBeInTheDocument();
  });

  it("offers 開設賽事 only to members who may host racing events", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, canHostRaceEvents: true });
    const { unmount } = render(await MemberPage(memberProps()));
    expect(screen.getByRole("link", { name: /開設賽事/ })).toHaveAttribute("href", "/games/assetto-corsa/new");
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps()));
    expect(screen.queryByRole("link", { name: /開設賽事/ })).not.toBeInTheDocument();
  });

  it("offers 賽車設定檔 only to members who may manage racing profiles", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, canManageRaceProfiles: true });
    const { unmount } = render(await MemberPage(memberProps()));
    expect(screen.getByRole("link", { name: /賽車設定檔/ })).toHaveAttribute("href", "/games/assetto-corsa/profiles");
    expect(screen.getByRole("link", { name: /賽車設定檔/ })).toHaveClass("cta-primary");
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    render(await MemberPage(memberProps()));
    expect(screen.queryByRole("link", { name: /賽車設定檔/ })).not.toBeInTheDocument();
  });

  it("says when the member has not joined anything yet", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ ...profile, parties: [] });
    render(await MemberPage(memberProps("parties")));

    expect(screen.getByText(/還沒有報名任何活動/)).toBeInTheDocument();
  });

  it("lists the member's best laps, or says to link Steam first", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberRaceLaps as jest.Mock).mockResolvedValue({
      steamLinked: true,
      entries: [
        {
          trackId: "spa",
          trackName: "Spa",
          carFolder: "urd_bayro_gt3_v2",
          carName: "URD Bayro GT3",
          lapMs: 139_400,
          place: 3,
          lapAt: null,
        },
      ],
    });
    const { unmount } = render(await MemberPage(memberProps("laps")));
    expect(screen.getByRole("link", { name: "Spa・URD Bayro GT3" })).toHaveAttribute(
      "href",
      `/games/assetto-corsa/tracks/spa?car=urd_bayro_gt3_v2&driver=${encodeURIComponent(profile.nickname)}`,
    );
    expect(screen.getByText("第 3 名")).toBeInTheDocument();
    unmount();
    (fetchMemberRaceLaps as jest.Mock).mockResolvedValue({ steamLinked: false, entries: [] });
    render(await MemberPage(memberProps("laps")));
    expect(screen.getByText(/請先在/)).toHaveTextContent("綁定 Steam");
  });

  it("lists the member's scrims with their rating and team, and links to every match", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberMatches as jest.Mock).mockResolvedValue({
      steamLinked: true,
      rating: 1234,
      items: [
        {
          id: "m1",
          title: "週五晚場",
          status: "teams_confirmed",
          game: { id: "cs2", name: "Counter-Strike 2" },
          party: null,
          playerCount: 10,
          capacity: 10,
          createdAt: "2026-10-25T00:00:00.000Z",
          createdBy: "小華",
          team: "A",
          isCaptain: true,
          ratingChange: { delta: 28, teamPart: 25, personalPart: 3, note: null },
          unscored: false,
        },
        {
          id: "m0",
          title: "十月舊場次",
          status: "completed",
          game: { id: "cs2", name: "Counter-Strike 2" },
          party: null,
          playerCount: 10,
          capacity: 10,
          createdAt: "2026-10-01T00:00:00.000Z",
          createdBy: "小華",
          team: "B",
          isCaptain: false,
          ratingChange: null,
          unscored: true,
        },
        {
          id: "m-won",
          title: "贏的場",
          status: "completed",
          game: { id: "cs2", name: "Counter-Strike 2" },
          party: null,
          playerCount: 10,
          capacity: 10,
          createdAt: "2026-09-20T00:00:00.000Z",
          createdBy: "小華",
          team: "B",
          isCaptain: false,
          ratingChange: { delta: 12, teamPart: 10, personalPart: 2, note: null },
          unscored: false,
          scoreA: 8,
          scoreB: 13,
          winner: "B",
        },
        {
          id: "m-lost",
          title: "輸的場",
          status: "completed",
          game: { id: "cs2", name: "Counter-Strike 2" },
          party: null,
          playerCount: 10,
          capacity: 10,
          createdAt: "2026-09-10T00:00:00.000Z",
          createdBy: "小華",
          team: "A",
          isCaptain: false,
          ratingChange: null,
          unscored: false,
          scoreA: 10,
          scoreB: 13,
          winner: "B",
        },
        {
          id: "m-draw",
          title: "平手的場",
          status: "completed",
          game: { id: "cs2", name: "Counter-Strike 2" },
          party: null,
          playerCount: 10,
          capacity: 10,
          createdAt: "2026-09-01T00:00:00.000Z",
          createdBy: "小華",
          team: "A",
          isCaptain: false,
          ratingChange: null,
          unscored: false,
          scoreA: 12,
          scoreB: 12,
          winner: null,
        },
      ],
      adjustments: [{ before: 1206, after: 1234, delta: 28, at: "2026-11-07T04:00:00.000Z" }],
    });
    render(await MemberPage(memberProps("matches")));

    const panel = screen.getByRole("region", { name: "內戰場次" });
    // The rating sits in the left column, under the heading.
    const heading = within(panel).getByRole("heading", { level: 2, name: "內戰場次" });
    expect(heading.parentElement).toContainElement(within(panel).getByText("1234"));
    const row = within(panel).getByRole("link", { name: /週五晚場/ });
    expect(row).toHaveAttribute("href", "/matches/m1");
    expect(within(row).getByText("A 隊・隊長・評分 +28")).toBeInTheDocument();
    expect(within(row).getByText("小華・2026/10/25 08:00")).toBeInTheDocument();
    // A match an admin closed without a score says so.
    expect(within(panel).getByRole("link", { name: /十月舊場次/ })).toHaveTextContent("B 隊・未記錄比分");
    // A finished match shows the score from the member's side and the outcome.
    expect(within(panel).getByRole("link", { name: /贏的場/ })).toHaveTextContent("B 隊・13 : 8・勝・評分 +12");
    expect(within(panel).getByRole("link", { name: /輸的場/ })).toHaveTextContent("A 隊・10 : 13・負");
    expect(within(panel).getByRole("link", { name: /平手的場/ })).toHaveTextContent("A 隊・12 : 12・平手");
    expect(within(panel).getByRole("link", { name: "查看所有內戰場次" })).toHaveAttribute("href", "/matches");
    expect(within(panel).getByRole("link", { name: "排行與戰績" })).toHaveAttribute("href", "/games/cs2");
    // Admins' adjustments are listed apart.
    expect(within(panel).getByRole("list", { name: "管理員調整" })).toHaveTextContent("+281206 → 1234");
  });

  it("asks a member without Steam to link it before scrims", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberMatches as jest.Mock).mockResolvedValue({
      steamLinked: false,
      rating: null,
      items: [],
      adjustments: [],
    });
    render(await MemberPage(memberProps("matches")));

    const panel = screen.getByRole("region", { name: "內戰場次" });
    expect(panel).toHaveTextContent("參加內戰與評分需要先綁定 Steam 帳號");
    expect(within(panel).getByRole("link", { name: "查看所有內戰場次" })).toBeInTheDocument();
  });

  describe("好友 (moved to the sidebar)", () => {
    it("treats the old ?tab=friends as unknown: the overview, with no 好友 tab", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      render(await MemberPage(memberProps("friends")));

      const tabs = screen.getByRole("navigation", { name: "會員專區" });
      expect(within(tabs).queryByRole("link", { name: /好友/ })).not.toBeInTheDocument();
      expect(within(tabs).getByRole("link", { name: "總覽" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("region", { name: "總覽" })).toBeInTheDocument();
    });

    it("counts only the ice creams beside their tab; friends are counted on the sidebar's handle", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberPendingSummary as jest.Mock).mockResolvedValue({ pending: 5, friends: 3, iceCreams: 2 });
      render(await MemberPage(memberProps("profile")));

      const tabs = screen.getByRole("navigation", { name: "會員專區" });
      expect(within(tabs).getByRole("link", { name: /冰炫風/ })).toHaveTextContent("（2 件待處理）");
      expect(tabs).not.toHaveTextContent("3 件待處理");
    });
  });

  describe("點數 tab", () => {
    const points = (overrides: Record<string, unknown> = {}) => ({
      balance: 7,
      checkedInToday: false,
      campaign: { id: "c1", title: "十一月全勤", endDate: "2026-11-30", requiredDays: 10, streak: 6 },
      entries: {
        items: [
          // 04:00Z is 12:00 in Taiwan.
          { id: "e2", amount: 1, kind: "streak_bonus", createdAt: "2026-11-06T04:00:00.000Z" },
          { id: "e1", amount: 1, kind: "checkin", createdAt: "2026-11-06T04:00:00.000Z" },
          { id: "e0", amount: -3, kind: "future_kind", createdAt: "2026-11-05T04:00:00.000Z" },
        ],
        total: 3,
        page: 1,
        pageSize: 20,
      },
      ...overrides,
    });

    it("shows the balance, the check-in button, the campaign's stamp card and the entries", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberPoints as jest.Mock).mockResolvedValue(points());
      render(await MemberPage(memberProps("points")));

      expect(screen.getByRole("link", { name: "點數" })).toHaveAttribute("aria-current", "page");
      expect(fetchMemberPoints).toHaveBeenCalledWith(1);
      expect(screen.getByText("7", { selector: "p" })).toHaveTextContent("7點");
      expect(screen.getByRole("button", { name: "簽到 +1" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "十一月全勤" })).toBeInTheDocument();
      expect(screen.getByText("6 / 10 天・再 4 天 +1")).toBeInTheDocument();
      expect(document.querySelectorAll("#stamp-card li[data-stamped]")).toHaveLength(6);
      expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
      // The check-in guide is not published here, so there is no 「怎麼玩？」.
      expect(fetchGuide).toHaveBeenCalledWith("checkin");
      expect(screen.queryByRole("button", { name: "怎麼玩？" })).not.toBeInTheDocument();

      const rows = within(screen.getByRole("region", { name: "點數紀錄" })).getAllByRole("listitem");
      expect(rows.map((row) => row.textContent)).toEqual([
        "連續簽到獎勵2026/11/06 12:00+1",
        "每日簽到2026/11/06 12:00+1",
        // A kind the site does not know yet shows its code.
        "future_kind2026/11/05 12:00−3",
      ]);
    });

    it("puts the check-in guide's 「怎麼玩？」 beside the heading once it is published", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberPoints as jest.Mock).mockResolvedValue(points());
      // By ref: the Steam row above the tabs asks for the "steam" guide too.
      (fetchGuide as jest.Mock).mockImplementation((ref: string) =>
        Promise.resolve(
          ref === "checkin"
            ? {
                ref: "checkin",
                title: "每日簽到",
                content: "每天按一次。",
                imageUrl: null,
                imageAlt: "每日簽到",
                video: null,
              }
            : null,
        ),
      );
      render(await MemberPage(memberProps("points")));

      const heading = screen.getByRole("heading", { level: 2, name: "點數" });
      expect(
        within(heading.parentElement as HTMLElement).getByRole("button", { name: "怎麼玩？" }),
      ).toBeInTheDocument();
      (fetchGuide as jest.Mock).mockReset().mockResolvedValue(null);
    });

    it("says today is done and leaves out the campaign when none is running", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberPoints as jest.Mock).mockResolvedValue(points({ checkedInToday: true, campaign: null }));
      render(await MemberPage(memberProps("points")));

      expect(screen.getByText("今天已簽到")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "簽到 +1" })).not.toBeInTheDocument();
      expect(document.querySelector("#stamp-card")).toBeNull();
    });

    it("pages the entries", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberPoints as jest.Mock).mockResolvedValue(
        points({ entries: { items: [], total: 45, page: 2, pageSize: 20 } }),
      );
      render(
        await MemberPage({
          searchParams: Promise.resolve({ tab: "points", page: "2" }),
          params: Promise.resolve({}),
        } as unknown as PageProps<"/member">),
      );

      expect(fetchMemberPoints).toHaveBeenCalledWith(2);
      expect(screen.getByRole("link", { name: "較新的紀錄" })).toHaveAttribute("href", "/member?tab=points");
      expect(screen.getByRole("link", { name: "較早的紀錄" })).toHaveAttribute("href", "/member?tab=points&page=3");
    });

    it("opens the stamp card named by ?card= and ignores one that is not a number", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      const long = { id: "c1", title: "全年全勤", endDate: "2026-12-31", requiredDays: 60, streak: 23 };
      (fetchMemberPoints as jest.Mock).mockResolvedValue(points({ campaign: long }));
      const open = async (card: string) =>
        render(
          await MemberPage({
            searchParams: Promise.resolve({ tab: "points", card }),
            params: Promise.resolve({}),
          } as unknown as PageProps<"/member">),
        );

      const first = await open("2");
      expect(screen.getByRole("navigation", { name: "集點卡分頁" })).toHaveTextContent("第 2 / 6 張");
      first.unmount();

      await open("abc");
      expect(screen.getByRole("navigation", { name: "集點卡分頁" })).toHaveTextContent("第 3 / 6 張");
    });
  });

  describe("冰炫風 tab", () => {
    const token = (serial: number, overrides: Record<string, unknown> = {}) => ({
      id: `i${serial}`,
      serial,
      origin: "member",
      status: "held",
      issuer: { nickname: "小明" },
      holder: { nickname: "小明" },
      giftTo: null,
      giftExpiresAt: null,
      confirmExpiresAt: null,
      disputed: false,
      createdAt: "2026-11-06T04:00:00.000Z",
      endedAt: null,
      actions: [],
      isNew: false,
      events: [
        {
          id: `e${serial}`,
          serial,
          iceCreamId: `i${serial}`,
          type: "created",
          actor: { nickname: "小明" },
          target: null,
          note: "",
          createdAt: "2026-11-06T04:00:00.000Z",
        },
      ],
      ...overrides,
    });
    const iceCreams = (overrides: Record<string, unknown> = {}) => ({
      issuing: { active: 2, limit: 10 },
      balance: 5,
      createCost: 3,
      create: { allowed: true, reason: null },
      held: [
        token(12, { actions: ["gift", "delete"], deleteRefund: 3 }),
        token(3, { issuer: { nickname: "管理員" }, actions: ["gift", "requestRedeem"] }),
        token(14, {
          status: "gifting",
          giftTo: { nickname: "小華" },
          // 04:00Z is 12:00 in Taiwan.
          giftExpiresAt: "2026-11-08T04:00:00.000Z",
        }),
      ],
      incoming: [
        token(20, { issuer: { nickname: "小華" }, holder: { nickname: "小華" }, actions: ["accept", "decline"] }),
      ],
      redeemRequests: [token(9, { holder: { nickname: "小美" }, status: "redeeming", actions: ["redeem"] })],
      toConfirm: [],
      friends: [{ memberId: "hua", nickname: "小華" }],
      ...overrides,
    });

    it("shows the admins' physical arrangement on the holder's redeeming card and in its dialog", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      const redeeming = (serial: number, physicalArrangement: unknown) =>
        token(serial, {
          issuer: { nickname: "管理員" },
          status: "redeeming",
          actions: ["cancelRedeem"],
          physicalArrangement,
        });
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({
          held: [
            redeeming(3, { publicNote: "12/6 派對當面給" }),
            redeeming(4, { publicNote: null }),
            redeeming(5, null),
          ],
        }),
      );
      render(await MemberPage(memberProps("ice-creams")));
      // A server component: plain markup, so it shows without JavaScript.
      expect(
        renderToStaticMarkup(<PhysicalArrangementNote ice={{ physicalArrangement: { publicNote: "12/6" } }} />),
      ).toContain("管理員已安排實體兌換：12/6");

      const cards = Array.from(screen.getByRole("list", { name: "我的冰庫裡的冰炫風" }).children) as HTMLElement[];
      const notes = (card: HTMLElement) =>
        Array.from(card.querySelectorAll("[data-physical-arrangement]")).map((note) => note.textContent);
      // On the card and again in its detail dialog.
      expect(notes(cards[0])).toEqual([
        "管理員已安排實體兌換：12/6 派對當面給",
        "管理員已安排實體兌換：12/6 派對當面給",
      ]);
      expect(cards[0].querySelector("[data-physical-arrangement] svg")).toHaveAttribute("aria-hidden", "true");
      expect(notes(cards[1])).toEqual(["管理員已安排實體兌換", "管理員已安排實體兌換"]);
      expect(notes(cards[2])).toEqual([]);
      // The holder can still withdraw.
      expect(within(cards[0]).getByRole("button", { name: "撤回兌換申請" })).toBeInTheDocument();
    });

    it("shows issuing, held tokens with their actions, gifts to accept and redemptions to complete", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(iceCreams());
      render(await MemberPage(memberProps("ice-creams")));

      expect(screen.getByRole("link", { name: "冰炫風" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByText("已發出 2 / 10 支")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "建立冰炫風（3 點）" })).toBeInTheDocument();

      const held = screen.getByRole("list", { name: "我的冰庫裡的冰炫風" });
      const cards = Array.from(held.children) as HTMLElement[];
      expect(cards[0]).toHaveTextContent("冰炫風 #12小明 發行在你手上");
      // Giving and deleting open dialogs; the forms live inside them.
      expect(within(cards[0]).getByRole("button", { name: "贈送" })).toHaveAttribute("popovertarget", "ice-gift-i12");
      const gift = within(cards[0]).getByRole("dialog", { name: "贈送冰炫風 #12" });
      expect(within(gift).getByRole("form", { name: "把冰炫風 #12送給好友" })).toBeInTheDocument();
      expect(within(gift).getByRole("option", { name: "小華" })).toBeInTheDocument();
      expect(within(cards[0]).getByRole("button", { name: "刪除" })).toHaveAttribute("popovertarget", "ice-delete-i12");
      const remove = within(cards[0]).getByRole("dialog", { name: "刪除冰炫風 #12" });
      expect(remove).toHaveTextContent("要刪除冰炫風 #12嗎？");
      expect(remove).toHaveTextContent("建立時付的 3 點會退還給你");
      expect(within(remove).queryByRole("checkbox")).not.toBeInTheDocument();
      expect(within(remove).getByRole("button", { name: "確認刪除" })).toHaveAttribute("type", "submit");
      expect(within(cards[0]).queryByRole("button", { name: "兌換" })).not.toBeInTheDocument();
      // Redeeming asks again, naming the issuer.
      expect(within(cards[1]).getByText("管理員 發行")).toBeInTheDocument();
      expect(within(cards[1]).getByRole("button", { name: "兌換" })).toHaveAttribute("popovertarget", "ice-redeem-i3");
      const redeem = within(cards[1]).getByRole("dialog", { name: "兌換冰炫風 #3" });
      expect(redeem).toHaveTextContent("要向「管理員」申請兌換冰炫風 #3嗎？");
      expect(within(redeem).getByRole("button", { name: "確認申請" })).toBeInTheDocument();
      expect(cards[2]).toHaveTextContent("贈送中：正飛去「小華」那裡");
      expect(cards[2]).toHaveTextContent("2026/11/08 12:00 前沒被收下就會飛回來");
      // Every card carries the hidden ice cream icon.
      expect(cards[0].querySelector("svg")).toHaveAttribute("aria-hidden", "true");

      // Clicking a held card (not its buttons) opens the token's life.
      expect(within(cards[0]).getByRole("button", { name: /冰炫風 #12/ })).toHaveAttribute(
        "popovertarget",
        "ice-detail-i12",
      );
      expect(within(cards[0]).getByRole("dialog", { name: "冰炫風 #12" })).toHaveTextContent("小明 建立了這支冰炫風");

      // The right column is cards too, in a lighter voice.
      const incoming = within(screen.getByRole("region", { name: "有人塞冰給你" })).getByRole("list", {
        name: "等你收下的冰炫風",
      });
      const present = Array.from(incoming.children)[0] as HTMLElement;
      expect(present).toHaveTextContent("「小華」塞給你的");
      expect(within(present).getByRole("button", { name: /冰炫風 #20/ })).toHaveAttribute(
        "popovertarget",
        "ice-detail-i20",
      );
      expect(within(present).getByRole("button", { name: "收下" })).toBeInTheDocument();
      expect(within(present).getByRole("button", { name: "退回去" })).toBeInTheDocument();
      const requests = within(screen.getByRole("region", { name: "有人來討冰了" })).getByRole("list", {
        name: "等你兌現的冰炫風",
      });
      expect(requests).toHaveTextContent("「小美」拿著它來討了");
      expect(within(requests).getByRole("button", { name: "給 3 點" })).toBeInTheDocument();
      expect(within(requests).getByRole("button", { name: "請吃一支" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "冰炫風成長史冊" })).toHaveAttribute("href", "/ice-creams");
      expect(screen.getByRole("link", { name: "點數商店" })).toHaveAttribute("href", "/shop?view=ice-creams");
      // Nothing new, so nothing is marked as seen.
      expect(screen.queryByText("新")).not.toBeInTheDocument();
      expect(markIceCreamsSeenAction).not.toHaveBeenCalled();
    });

    it("shows the scrim room showcase and offers the held tokens for each place", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({
          showcase: ["i3", "i12"],
          toConfirm: [token(30, { status: "confirming", confirmExpiresAt: "2026-11-09T04:00:00.000Z" })],
        }),
      );
      render(await MemberPage(memberProps("ice-creams")));

      const section = screen.getByRole("region", { name: "比賽室展示" });
      const shown = within(section).getByRole("list", { name: "展示中的冰炫風" });
      expect(
        within(shown)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(["冰炫風 #3", "冰炫風 #12"]);
      const form = within(section).getByRole("form", { name: "設定比賽室展示" });
      const first = within(form).getByRole("combobox", { name: /第 1 支/ });
      expect(first).toHaveValue("i3");
      expect(within(form).getByRole("combobox", { name: /第 2 支/ })).toHaveValue("i12");
      expect(within(form).getByRole("combobox", { name: /第 3 支/ })).toHaveValue("");
      expect(
        within(first)
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toEqual(["不展示", "冰炫風 #12・預設杯", "冰炫風 #3・預設杯", "冰炫風 #14・預設杯", "冰炫風 #30・預設杯"]);
      expect(within(form).getByRole("button", { name: "儲存展示" })).toBeInTheDocument();
    });

    it("says when nothing is shown", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(iceCreams({ held: [], showcase: [] }));
      render(await MemberPage(memberProps("ice-creams")));

      const section = screen.getByRole("region", { name: "比賽室展示" });
      expect(section).toHaveTextContent("還沒有展示的冰炫風");
      expect(section).toHaveTextContent("先拿到一支冰炫風才能展示");
      expect(within(section).queryByRole("form")).not.toBeInTheDocument();
    });

    it("marks tokens from the admins as new and tells the backend they were seen", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({ held: [token(3, { issuer: { nickname: "管理員" }, isNew: true }), token(12)] }),
      );
      render(await MemberPage(memberProps("ice-creams")));

      const rows = Array.from(screen.getByRole("list", { name: "我的冰庫裡的冰炫風" }).children) as HTMLElement[];
      expect(within(rows[0]).getByText("新")).toBeInTheDocument();
      expect(within(rows[1]).queryByText("新")).not.toBeInTheDocument();
      expect(markIceCreamsSeenAction).toHaveBeenCalledTimes(1);
    });

    it("explains empty blocks and why a token cannot be issued", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({
          held: [],
          incoming: [],
          redeemRequests: [],
          create: { allowed: false, reason: "點數不足，建立冰炫風需要 3 點" },
        }),
      );
      render(await MemberPage(memberProps("ice-creams")));

      expect(screen.getByText("點數不足，建立冰炫風需要 3 點")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /建立冰炫風/ })).not.toBeInTheDocument();
      expect(screen.getByText("冰庫空空的，自己發一支，或等朋友塞冰給你。")).toBeInTheDocument();
      expect(screen.getByText("還沒有人塞冰炫風給你，先去多交幾個朋友吧。")).toBeInTheDocument();
      expect(screen.getByText("目前沒人來討冰，荷包很安全。")).toBeInTheDocument();
      expect(screen.getByText("沒有等你驗收的冰，嘴巴先休息一下。")).toBeInTheDocument();
    });

    it("asks again before a physical redemption and warns against claiming one never bought", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(iceCreams());
      render(await MemberPage(memberProps("ice-creams")));

      const requests = within(screen.getByRole("region", { name: "有人來討冰了" })).getByRole("list", {
        name: "等你兌現的冰炫風",
      });
      // 請吃一支 only opens the dialog; the submit lives inside it.
      expect(within(requests).getByRole("button", { name: "請吃一支" })).toHaveAttribute(
        "popovertarget",
        "ice-treat-i9",
      );
      const treat = within(requests).getByRole("dialog", { name: "請吃一支" });
      expect(treat).toHaveTextContent("真的要請「小美」吃一支冰炫風 #9嗎？");
      // What follows is short keyed lines, the warning a framed line of its own.
      const after = treat.querySelector("dl") as HTMLElement;
      expect(after).toHaveAccessibleName("請吃一支之後");
      expect(
        within(after)
          .getAllByRole("term")
          .map((t) => t.textContent),
      ).toEqual(["驗收", "沒吃到", "還沒買"]);
      expect(after).toHaveTextContent("先按「給 3 點」最安全。");
      expect(treat).toHaveTextContent("冰炫風之神在看著你：還沒請就按，是詐騙行為。");
      expect(within(treat).getByRole("button", { name: "我請了，等對方驗收" })).toHaveAttribute("type", "submit");
      expect(within(treat).getByRole("button", { name: "再等等" })).toHaveAttribute("popovertargetaction", "hide");

      // Asking to redeem explains the confirmation that follows a physical one.
      const ask = screen.getByRole("dialog", { name: "兌換冰炫風 #3" });
      const ways = ask.querySelector("dl") as HTMLElement;
      expect(ways).toHaveAccessibleName("對方會選一種方式兌現");
      expect(
        within(ways)
          .getAllByRole("term")
          .map((t) => t.textContent),
      ).toEqual(["給 3 點", "請吃一支", "反悔"]);
      expect(ways).toHaveTextContent("72 小時沒回應，就當你吃得很滿足。");
    });

    it("lets the holder confirm or, after asking again, dispute a physical redemption", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({
          toConfirm: [
            token(15, {
              status: "confirming",
              holder: { nickname: "小明" },
              issuer: { nickname: "阿明" },
              // 06:30Z is 14:30 in Taiwan.
              confirmExpiresAt: "2026-11-15T06:30:00.000Z",
              actions: ["confirmPhysical", "disputePhysical"],
            }),
          ],
        }),
      );
      render(await MemberPage(memberProps("ice-creams")));

      const list = within(screen.getByRole("region", { name: "冰送到了嗎？" })).getByRole("list", {
        name: "等你驗收的冰炫風",
      });
      expect(list).toHaveTextContent("「阿明」說已經請你吃了");
      expect(list).toHaveTextContent("2026/11/15 14:30 前沒回應，就當你吃到了");
      expect(within(list).getByRole("button", { name: "確認吃到了" })).toHaveAttribute("type", "submit");
      expect(within(list).getByRole("button", { name: "我沒吃到啊" })).toHaveAttribute(
        "popovertarget",
        "ice-dispute-i15",
      );
      const dispute = within(list).getByRole("dialog", { name: "確定沒吃到嗎？" });
      expect(dispute).toHaveTextContent("吃了說沒吃，冰炫風之神一樣看得到。");
      expect(within(dispute).getByRole("button", { name: "真的沒吃到" })).toHaveAttribute("type", "submit");
      expect(within(dispute).getByRole("button", { name: "啊我吃到了" })).toHaveAttribute(
        "popovertargetaction",
        "hide",
      );
    });

    it("shows the issuer a claimed redemption waiting, and warns after the holder said they never got it", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberIceCreams as jest.Mock).mockResolvedValue(
        iceCreams({
          redeemRequests: [
            token(9, {
              holder: { nickname: "小美" },
              status: "confirming",
              confirmExpiresAt: "2026-11-15T06:30:00.000Z",
            }),
            token(10, { holder: { nickname: "小華" }, status: "redeeming", disputed: true, actions: ["redeem"] }),
          ],
        }),
      );
      render(await MemberPage(memberProps("ice-creams")));

      const cards = Array.from(screen.getByRole("list", { name: "等你兌現的冰炫風" }).children) as HTMLElement[];
      expect(cards[0]).toHaveTextContent("等「小美」驗收");
      expect(cards[0]).toHaveTextContent("2026/11/15 14:30 前沒回應就算吃到了");
      expect(within(cards[0]).queryByRole("button", { name: "給 3 點" })).not.toBeInTheDocument();
      expect(within(cards[0]).queryByRole("button", { name: "請吃一支" })).not.toBeInTheDocument();
      expect(cards[1]).toHaveTextContent("「小華」說還沒吃到！不准詐騙喔。重新請一支，或乾脆給 3 點了事。");
      expect(within(cards[1]).getByRole("button", { name: "給 3 點" })).toBeInTheDocument();
    });
  });

  describe("投稿影片 tab", () => {
    it("explains the review, the YouTube channel and the limits above both forms", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions());
      render(await MemberPage(memberProps("videos")));

      expect(screen.getByRole("link", { name: "投稿影片" })).toHaveAttribute("aria-current", "page");
      const clipsLink = screen.getByRole("link", { name: "精彩片段" });
      expect(clipsLink).toHaveAttribute("href", "/clips");
      expect(clipsLink.closest("p")).toHaveTextContent(
        "為遊戲項目投稿你的 highlight 影片。投稿需經管理員審核，通過後會出現在精彩片段，讓會員按讚決定是否上首頁，並陸續上傳至官網 YouTube 頻道。",
      );
      // The upload limits sit under the file field, where they apply.
      expect(screen.getByLabelText("影片檔")).toHaveAccessibleDescription(
        "MP4 或 WebM，500 MB 以內；每天最多 5 部，今天還能上傳 5 部。",
      );
      expect(screen.getByRole("form", { name: "以 YouTube 連結投稿" })).toBeInTheDocument();
      expect(screen.getByRole("form", { name: "上傳影片檔投稿" })).toBeInTheDocument();
      // Where the video is comes first: each form opens with its source field.
      for (const [form, first] of [
        ["以 YouTube 連結投稿", "youtube-url"],
        ["上傳影片檔投稿", "upload-file"],
      ]) {
        expect(screen.getByRole("form", { name: form }).querySelector("input, select")).toHaveAttribute("id", first);
      }
    });

    it("points a member with Steam to their own Leetify page to find highlights", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue({
        ...profile,
        steam: {
          playerId: "p1",
          steamId: "76561198000000001",
          steamName: "Ace",
          avatarUrl: null,
          profileUrl: "https://steamcommunity.com/profiles/76561198000000001",
          linkedAt: "2026-10-25T00:00:00.000Z",
          rating: 1000,
        },
      });
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions());
      render(await MemberPage(memberProps("videos")));

      // A button opens the guide as a popover dialog.
      expect(screen.getByRole("button", { name: "從 Leetify 找片段" })).toHaveAttribute(
        "popovertarget",
        "leetify-guide",
      );
      const guide = screen.getByRole("dialog", { name: "從 Leetify 找你的精彩片段", hidden: true });
      const link = within(guide).getByRole("link", { name: /開啟我的 Leetify 頁面/, hidden: true });
      expect(link).toHaveAttribute("href", "https://leetify.com/app/profile/76561198000000001");
      expect(link).toHaveAttribute("target", "_blank");
      expect(
        within(guide)
          .getAllByRole("listitem", { hidden: true })
          .map((item) => item.textContent),
      ).toEqual([
        expect.stringContaining("到 Leetify 打開你的精彩片段"),
        "在片段頁下載影片，或分享到 YouTube 後複製連結。",
        "回到投稿表單，上傳影片檔或貼上 YouTube 連結。",
      ]);
      expect(within(guide).queryByText(/綁定 Steam 後/)).not.toBeInTheDocument();
    });

    it("still guides a member without Steam, to Leetify's front page", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions());
      render(await MemberPage(memberProps("videos")));

      const guide = screen.getByRole("dialog", { name: "從 Leetify 找你的精彩片段", hidden: true });
      expect(within(guide).getByRole("link", { name: /前往 Leetify/, hidden: true })).toHaveAttribute(
        "href",
        "https://leetify.com",
      );
      expect(guide).toHaveTextContent("綁定 Steam 後，這裡會直接連到你的 Leetify 頁面。");
    });

    it("lists the member's submissions with status text and the rejection reason", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions());
      render(await MemberPage(memberProps("videos")));

      const rows = within(screen.getByRole("region", { name: "投稿紀錄" })).getAllByRole("listitem");
      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveTextContent("模糊的片段");
      expect(rows[0]).toHaveTextContent("其他：Rainbow Six");
      expect(rows[0]).toHaveTextContent("已退回");
      expect(rows[0]).toHaveTextContent("退回原因：畫面太模糊");
      expect(rows[0]).toHaveTextContent("投稿 2026/10/21 12:00");
      expect(rows[1]).toHaveTextContent("待審核");
      expect(rows[1]).toHaveTextContent("YouTube 連結");
      expect(rows[1]).not.toHaveTextContent("退回原因");
    });

    it("puts the forms in the main column and the history in the side column", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions());
      render(await MemberPage(memberProps("videos")));

      const history = screen.getByRole("region", { name: "投稿紀錄" });
      const form = screen.getByRole("form", { name: "以 YouTube 連結投稿" });
      expect(history.parentElement).toHaveClass("lg:col-start-8");
      expect(history.parentElement).not.toContainElement(form);
    });

    it("shows a member without the permission why there is no form, but still their history", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions({ canSubmit: false }));
      render(await MemberPage(memberProps("videos")));

      expect(screen.getByText(/目前的角色不能投稿影片/)).toBeInTheDocument();
      expect(screen.queryByRole("form", { name: "以 YouTube 連結投稿" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "從 Leetify 找片段" })).not.toBeInTheDocument();
      expect(within(screen.getByRole("region", { name: "投稿紀錄" })).getAllByRole("listitem")).toHaveLength(2);
      expect(fetchAboutContent).not.toHaveBeenCalled();
    });

    it("says submissions are paused, with no form but the history kept", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions({ paused: true, canSubmit: false }));
      render(await MemberPage(memberProps("videos")));

      expect(screen.getByText("影片投稿目前暫停，恢復後即可投稿。")).toBeInTheDocument();
      expect(screen.queryByText(/目前的角色不能投稿影片/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "從 Leetify 找片段" })).not.toBeInTheDocument();
      expect(screen.queryByRole("form", { name: "以 YouTube 連結投稿" })).not.toBeInTheDocument();
      expect(within(screen.getByRole("region", { name: "投稿紀錄" })).getAllByRole("listitem")).toHaveLength(2);
    });

    it("says so when nothing has been submitted yet", async () => {
      (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
      (fetchMemberVideoSubmissions as jest.Mock).mockResolvedValue(submissions({ items: [] }));
      render(await MemberPage(memberProps("videos")));

      expect(screen.getByText("還沒有投稿。")).toBeInTheDocument();
    });
  });
});

describe("/member 收藏 tab", () => {
  const look = (text: string) => ({ template: "title.basic", params: { text, textColor: "#ffd166" }, imageUrl: null });
  const collectionProps = (kind?: string) =>
    ({
      searchParams: Promise.resolve({ tab: "cosmetics", ...(kind ? { kind } : {}) }),
      params: Promise.resolve({}),
    }) as unknown as PageProps<"/member">;
  const frame = {
    id: "f1",
    kind: "frame",
    name: "霓虹框",
    look: {
      template: "frame.line",
      params: { mainColor: "#00e5ff", borderStyle: "solid", glow: false },
      imageUrl: null,
    },
    onSale: true,
    equipped: false,
  };
  const collection = {
    owned: [
      { id: "t1", kind: "title", name: "派對常客", look: look("派對常客"), onSale: true, equipped: true },
      { id: "t2", kind: "title", name: "內戰鐵人", look: look("內戰鐵人"), onSale: false, equipped: false },
      frame,
    ],
    cups: [{ item: { id: "c1", name: "聖誕杯", template: "cup.classic", params: { lineColor: "#ffffff" } }, count: 2 }],
  };
  const kindTabs = () => within(screen.getByRole("navigation", { name: "收藏分類" })).getAllByRole("link");

  it("shows what is worn, the kind tabs with counts, and the first kind with something in it", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue(collection);

    render(await MemberPage(collectionProps()));

    expect(screen.getByRole("link", { name: "收藏" })).toHaveAttribute("aria-current", "page");
    const equipped = screen.getByRole("region", { name: "目前裝備" });
    expect(within(equipped).getByRole("link", { name: "稱號：派對常客" })).toHaveAttribute(
      "href",
      "/member?tab=cosmetics&kind=title#collection-items",
    );
    expect(within(equipped).getByRole("link", { name: "玩家框：未裝備" })).toBeInTheDocument();
    expect(within(equipped).getByRole("link", { name: "集點卡外觀：未裝備" })).toBeInTheDocument();
    expect(within(equipped).getByRole("link", { name: "頭盔：未裝備" })).toHaveAttribute(
      "href",
      "/member?tab=cosmetics&kind=helmet#collection-items",
    );

    expect(kindTabs().map((link) => link.textContent)).toEqual([
      "稱號2",
      "玩家框1",
      "集點卡外觀0",
      "頭盔0",
      "冰炫風杯1",
    ]);
    expect(kindTabs()[0]).toHaveAttribute("aria-current", "page");
    expect(kindTabs()[4]).toHaveAttribute("href", "/member?tab=cosmetics&kind=cup#collection-items");

    const cards = within(screen.getByRole("list", { name: "稱號" })).getAllByRole("listitem");
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent("派對常客");
    expect(cards[0]).toHaveTextContent("裝備中");
    expect(within(cards[0]).getByRole("button", { name: "卸下" })).toBeInTheDocument();
    expect(cards[1]).toHaveTextContent("已下架");
    expect(within(cards[1]).getByRole("button", { name: "裝備" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "玩家框" })).not.toBeInTheDocument();
  });

  it("opens the kind named in the URL, and the first kind with something in it for an unknown one", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue({ owned: [frame], cups: [] });

    render(await MemberPage(collectionProps("frame")));
    const frames = screen.getByRole("list", { name: "玩家框" });
    // 玩家框 shows in the scrim room and on Assetto Corsa driver lists (spec member-cosmetics 玩家框的種類名稱).
    expect(screen.getByRole("region", { name: "玩家框" })).toHaveTextContent("內戰比賽室與 Assetto Corsa 的車手名單");
    expect(frames.querySelector("[data-preview-name]")).toHaveTextContent("小明");
    cleanup();

    render(await MemberPage(collectionProps("xyz")));
    expect(screen.getByRole("list", { name: "玩家框" })).toBeInTheDocument();
    expect(kindTabs()[1]).toHaveAttribute("aria-current", "page");
  });

  it("points an empty kind to that kind in the shop", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue(collection);

    render(await MemberPage(collectionProps("stamp")));

    const stamps = screen.getByRole("region", { name: "集點卡外觀" });
    expect(stamps).toHaveTextContent("還沒有集點卡外觀");
    expect(within(stamps).getByRole("link", { name: "點數商店" })).toHaveAttribute(
      "href",
      "/shop?category=stamp#shelf-cosmetics",
    );
  });

  it("lists the cups in stock as their own tab, pointing to the 冰炫風 tab", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue(collection);

    render(await MemberPage(collectionProps("cup")));

    const cups = within(screen.getByRole("list", { name: "冰炫風杯" })).getAllByRole("listitem");
    expect(cups).toHaveLength(1);
    expect(cups[0]).toHaveTextContent("聖誕杯× 2");
    expect(within(cups[0]).queryByRole("button")).not.toBeInTheDocument();
    const region = screen.getByRole("region", { name: "冰炫風杯" });
    expect(within(region).getByRole("link", { name: "冰炫風分頁" })).toHaveAttribute("href", "/member?tab=ice-creams");
  });

  it("lists owned helmets with where they show, marking the one worn", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    const helmet = (template: string, params: Record<string, string>) => ({ template, params, imageUrl: null });
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue({
      owned: [
        {
          id: "h1",
          kind: "helmet",
          name: "終點旗",
          look: helmet("helmet.pattern", { lineColor: "#f4f4f5", pattern: "checker" }),
          onSale: true,
          equipped: false,
        },
        {
          id: "h2",
          kind: "helmet",
          name: "紅線",
          look: helmet("helmet.solid", { lineColor: "#f4f4f5", shellColor: "#c62a2f" }),
          onSale: true,
          equipped: true,
        },
      ],
      cups: [],
    });

    render(await MemberPage(collectionProps("helmet")));

    const region = screen.getByRole("region", { name: "頭盔" });
    expect(region).not.toHaveTextContent("會員頁與好友頁");
    expect(region).toHaveTextContent("Assetto Corsa");
    expect(region).toHaveTextContent("抱在胸前");
    expect(within(region).getByRole("link", { name: "頭像分頁" })).toHaveAttribute("href", "/member?tab=avatar");
    const cards = within(screen.getByRole("list", { name: "頭盔" })).getAllByRole("listitem");
    const flag = cards.find((card) => card.textContent?.includes("終點旗"))!;
    const red = cards.find((card) => card.textContent?.includes("紅線"))!;
    expect(red).toHaveTextContent("裝備中");
    expect(within(red).getByRole("button", { name: "卸下" })).toBeInTheDocument();
    expect(within(flag).getByRole("button", { name: "裝備" })).toBeInTheDocument();
    expect(flag.querySelector("[data-helmet-icon][data-helmet='helmet.pattern']")).not.toBeNull();
    expect(screen.getByRole("link", { name: "頭盔：紅線" })).toBeInTheDocument();
  });

  it("chooses palettes with swatches, each with its preview and action, the current one chosen", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    const blue = { ...look("派對常客"), params: { text: "派對常客", textColor: "#7dd3fc" } };
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue({
      owned: [
        {
          id: "t1",
          kind: "title",
          name: "派對常客",
          look: blue,
          originalLook: look("派對常客"),
          onSale: true,
          equipped: true,
          paletteId: "p-blue",
          palettes: [
            { id: "p-blue", name: "冰藍", price: 10, onSale: false, owned: true, current: true, look: blue },
            { id: "p-lava", name: "熔岩", price: 15, onSale: true, owned: false, current: false, look: blue },
            { id: "p-gold", name: "舊金", price: 8, onSale: false, owned: false, current: false, look: blue },
          ],
        },
        { id: "t2", kind: "title", name: "內戰鐵人", look: look("內戰鐵人"), onSale: true, equipped: false },
      ],
      cups: [],
    });

    render(await MemberPage(collectionProps()));

    const group = screen.getByRole("group", { name: "「派對常客」的配色" });
    const swatches = within(group).getAllByRole("radio");
    expect(swatches.map((swatch) => swatch.closest("label")?.textContent)).toEqual([
      "原色（已擁有）",
      "冰藍（使用中）",
      "熔岩（15 點）",
    ]);
    expect(swatches.map((swatch) => (swatch as HTMLInputElement).checked)).toEqual([false, true, false]);
    expect(swatches.map((swatch) => swatch.getAttribute("data-pick-input"))).toEqual(["0", "1", "2"]);

    const card = group.closest("li")!;
    expect(card).toHaveClass("pick-scope");
    expect(card).toHaveTextContent("派對常客");
    expect(within(card).getByRole("button", { name: "卸下" })).toBeInTheDocument();
    // Each option has two panels: its preview and its action.
    expect(card.querySelectorAll("[data-pick-panel='1']")).toHaveLength(2);
    const actionPanel = (index: number) => card.querySelectorAll(`[data-pick-panel='${index}']`)[1] as HTMLElement;
    expect(within(actionPanel(0)).getByRole("button", { name: "套用" })).toBeInTheDocument();
    expect(actionPanel(1)).toHaveTextContent("使用中");
    expect(within(actionPanel(1)).queryByRole("button")).not.toBeInTheDocument();
    expect(actionPanel(2)).toHaveTextContent("15 點");
    expect(within(actionPanel(2)).getByRole("button", { name: "購買" })).toHaveAttribute(
      "popovertarget",
      "buy-palette-p-lava",
    );
    expect(document.getElementById("buy-palette-p-lava")).toHaveTextContent(
      "要用 15 點購買「派對常客」的「熔岩」配色嗎？",
    );

    // A card without palettes has the same structure, just no swatches.
    const plain = screen.getByText("內戰鐵人", { selector: "span.text-lead" }).closest("li")!;
    expect(plain).not.toHaveClass("pick-scope");
    expect(within(plain).queryByRole("group")).not.toBeInTheDocument();
    expect(within(plain).getByRole("button", { name: "裝備" })).toBeInTheDocument();
  });

  it("points to the shop when the member owns nothing", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(profile);
    (fetchMemberCosmetics as jest.Mock).mockResolvedValue({ owned: [], cups: [] });

    render(await MemberPage(collectionProps()));

    expect(screen.getByText(/還沒有任何外觀/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "點數商店" })[0]).toHaveAttribute(
      "href",
      "/shop?view=looks#shelf-cosmetics",
    );
    expect(screen.queryByRole("region", { name: "目前裝備" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "收藏分類" })).not.toBeInTheDocument();
  });
});

describe("/member/login", () => {
  const loginProps = (steam?: string, via?: string) =>
    ({
      searchParams: Promise.resolve({ ...(steam ? { steam } : {}), ...(via ? { via } : {}) }),
      params: Promise.resolve({}),
    }) as unknown as PageProps<"/member/login">;

  it("warns about the three-attempt lock and offers a reset request", async () => {
    render(await MemberLoginPage(loginProps()));

    expect(screen.getByRole("note")).toHaveTextContent("密碼連續輸入錯誤三次，帳號會被鎖定，需聯絡管理員解鎖");
    expect(screen.getByRole("button", { name: "登入" }).querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "申請重設密碼" })).toBeInTheDocument();
    expect(screen.getByText(/每個帳號一天只能申請一次/)).toBeInTheDocument();
  });

  it("offers guests a Steam sign-in as a plain link to /steam/login", async () => {
    render(await MemberLoginPage(loginProps()));

    expect(screen.getByRole("heading", { name: "訪客以 Steam 登入" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "以 Steam 登入" })).toHaveAttribute("href", "/steam/login?intent=guest");
    expect(screen.getByRole("link", { name: "以 Steam 登入" }).querySelector("svg[data-icon=steam]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explains why a Steam sign-in did not finish, and ignores unknown codes", async () => {
    render(await MemberLoginPage(loginProps("disabled")));
    expect(screen.getByRole("alert")).toHaveTextContent("這個訪客帳號已被停用，請聯絡管理員。");

    render(await MemberLoginPage(loginProps("<script>")));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("offers members whose Steam is linked a Steam sign-in in the login area", async () => {
    render(await MemberLoginPage(loginProps()));

    const loginArea = screen.getByRole("region", { name: "登入" });
    expect(within(loginArea).getByRole("link", { name: "以 Steam 登入會員" })).toHaveAttribute(
      "href",
      "/steam/login?intent=member",
    );
    expect(screen.getByRole("region", { name: "訪客以 Steam 登入" })).toHaveTextContent("以 Steam 登入會員");
  });

  it("puts 「安全嗎？」 beside both Steam buttons once the Steam guide is published, each with its own dialog", async () => {
    (fetchGuide as jest.Mock).mockResolvedValueOnce(steamGuide);
    render(await MemberLoginPage(loginProps()));

    const buttons = screen.getAllByRole("button", { name: "安全嗎？" });
    expect(buttons).toHaveLength(2);
    const targets = buttons.map((b) => b.getAttribute("popovertarget"));
    expect(new Set(targets).size).toBe(2);
    for (const target of targets) {
      const dialog = document.getElementById(target ?? "") as HTMLElement;
      expect(within(dialog).getByRole("link", { name: "看完整手冊" })).toHaveAttribute("href", "/guide/steam");
    }
  });

  it("leaves the Steam buttons alone while the Steam guide is unpublished", async () => {
    render(await MemberLoginPage(loginProps()));

    expect(screen.queryByRole("button", { name: "安全嗎？" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "以 Steam 登入" })).toBeInTheDocument();
  });

  it("shows a member Steam sign-in error in the login area, not the guest one", async () => {
    render(await MemberLoginPage(loginProps("not-linked", "member")));

    const alert = within(screen.getByRole("region", { name: "登入" })).getByRole("alert");
    expect(alert).toHaveTextContent("這個 Steam 帳號還沒綁定會員。請先用帳號密碼登入，再到會員頁綁定 Steam。");
    expect(within(screen.getByRole("region", { name: "訪客以 Steam 登入" })).queryByRole("alert")).toBeNull();
  });
});

describe("/member/register", () => {
  it("explains that an admin must activate the account, and asks for no password", () => {
    render(<MemberRegisterPage />);

    expect(screen.getByText(/註冊後需聯絡管理員開通/)).toBeInTheDocument();
    // 稱呼 is only for admins to tell sign-ups apart: no real name, and no autofill of one.
    expect(screen.getByLabelText("稱呼")).toHaveAccessibleDescription("讓管理員辨識你，不必填真名。");
    expect(screen.getByLabelText("稱呼")).toHaveAttribute("autocomplete", "off");
    for (const label of ["稱呼", "暱稱", "帳號", "Discord ID", "Email"]) {
      expect(screen.getByLabelText(label)).toBeRequired();
      expect(screen.getByLabelText(label).closest("div")).toHaveTextContent("必填");
    }
    expect(screen.getByLabelText("手機")).not.toBeRequired();
    expect(screen.getByLabelText("手機").closest("div")).toHaveTextContent("選填");
    expect(document.querySelector('input[type="password"]')).toBeNull();

    const consent = screen.getByRole("checkbox", { name: /我已閱讀並同意\s*使用條款\s*與\s*隱私權政策/ });
    expect(consent).toBeRequired();
    expect(consent).toHaveAttribute("name", "acceptTerms");
    expect(consent.closest("div")).toHaveTextContent("必填");
    expect(screen.getByRole("button", { name: "使用條款" })).toHaveAttribute("popovertarget", "legal-terms");
    expect(screen.getByRole("button", { name: "隱私權政策" })).toHaveAttribute("popovertarget", "legal-privacy");
  });
});

describe("/member/password", () => {
  const props = (token?: string) =>
    ({
      searchParams: Promise.resolve(token ? { token } : {}),
      params: Promise.resolve({}),
    }) as unknown as PageProps<"/member/password">;

  it("says the link is invalid without a token", async () => {
    render(await MemberPasswordPage(props()));
    expect(screen.getByRole("alert")).toHaveTextContent("連結已失效，請聯絡管理員重發");
  });

  it("carries the token in the form", async () => {
    render(await MemberPasswordPage(props("abc123")));
    expect(document.querySelector('input[name="token"]')).toHaveValue("abc123");
    expect(screen.getByLabelText("新密碼")).toHaveAttribute("minlength", "8");
    // The password is asked twice; both stay hidden until their own toggle is pressed.
    for (const label of ["新密碼", "再次輸入新密碼"]) {
      expect(screen.getByLabelText(label)).toHaveAttribute("type", "password");
      expect(screen.getByLabelText(label)).toBeRequired();
    }
    expect(screen.getByLabelText("再次輸入新密碼")).toHaveAttribute("name", "passwordConfirm");
  });
});
