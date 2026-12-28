import { render, screen, within } from "@testing-library/react";
import PartyDetailPage, { generateMetadata } from "./page";
import PartyNotFound from "./not-found";
import PartyDetailError from "./error";
import { fetchMatches, fetchPartyDetail } from "@/lib/public-content-client";
import { fetchMemberRegistration, fetchRaceEvents } from "@/lib/member-session";
import type { MemberRegistrationView } from "@/types/member";
import { identity } from "@/test-fixtures/identity";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
}));

jest.mock("@/lib/public-content-client", () => ({
  fetchPartyDetail: jest.fn(),
  fetchMatches: jest.fn(() => Promise.resolve({ items: [], total: 0, page: 1, pageSize: 50 })),
}));

jest.mock("@/lib/member-session", () => ({
  fetchMemberRegistration: jest.fn(),
  fetchRaceEvents: jest.fn(() => Promise.resolve([])),
}));
// The 參加 button posts to a Server Action; the page only needs it to exist.
jest.mock("@/app/member/actions", () => ({ registrationAction: jest.fn() }));

const mockedFetchPartyDetail = fetchPartyDetail as jest.Mock;
const mockedFetchMemberRegistration = fetchMemberRegistration as jest.Mock;

const party = {
  id: "1",
  title: "Night of Strategy",
  description: "A tabletop evening.",
  summary: "Strategy night.",
  category: "games",
  format: "offline",
  status: "active",
  startDate: "2026-09-30",
  startTime: "18:30",
  endDate: "",
  endTime: "",
  isPublic: true,
  location: "Red Room Studio, Taipei",
  createdAt: "2026-10-01",
};

const renderPage = async (id = "1") =>
  render(await PartyDetailPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }));

describe("PartyDetailPage", () => {
  beforeEach(() => {
    mockedFetchPartyDetail.mockReset();
    mockedFetchMemberRegistration.mockReset().mockResolvedValue(null);
  });

  it("calls notFound() when the party does not exist", async () => {
    mockedFetchPartyDetail.mockResolvedValue(null);
    await expect(renderPage("missing")).rejects.toBe(NOT_FOUND);
  });

  it("lets a backend failure reach the error boundary", async () => {
    mockedFetchPartyDetail.mockRejectedValue(new Error("HTTP 500"));
    await expect(renderPage()).rejects.toThrow("HTTP 500");
  });

  const subParty = (overrides: Record<string, unknown>) => ({
    id: "s1",
    title: "Setup and greetings",
    description: "Check-in",
    startDateTime: "2026-09-30T18:30:00+08:00",
    endDateTime: "",
    location: "",
    coverUrl: null,
    ...overrides,
  });

  it("renders the title, metadata and the sub-parties in order with fixed-format times", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      subParties: [
        subParty({}),
        subParty({
          id: "s2",
          title: "Game rounds",
          description: "Sessions",
          startDateTime: "2026-09-30T19:00:00+08:00",
        }),
      ],
    });

    await renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Night of Strategy" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Party" })).toHaveAttribute("href", "/party");
    expect(screen.getByText("Red Room Studio, Taipei")).toBeInTheDocument();
    // Never who created or edited it: those are admin accounts.
    expect(screen.queryByText(/_by$/)).not.toBeInTheDocument();
    // The section is still named 子派對 for assistive tech, but the heading is not shown.
    expect(screen.getByRole("heading", { level: 2, name: "子派對" })).toHaveClass("sr-only");
    expect(screen.getByRole("region", { name: "子派對" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Setup and greetings",
      "Game rounds",
    ]);
    // The day is a small label above, the time of day is large; the full range is read out once.
    expect(screen.getAllByRole("listitem").map((li) => li.querySelector("time")?.textContent)).toEqual([
      "18:30",
      "19:00",
    ]);
    expect(screen.getAllByRole("listitem").map((li) => li.querySelector(".sr-only")?.textContent)).toEqual([
      "09/30 18:30",
      "09/30 19:00",
    ]);
  });

  it("puts a decorative icon before every metadata label and each sub-party time and address", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      subParties: [subParty({ location: "台北市信義區" })],
    });

    const { container } = await renderPage();

    const terms = Array.from(container.querySelectorAll("dt"));
    expect(terms.map((dt) => dt.textContent)).toEqual(["Location", "Date", "Time", "Type"]);
    for (const dt of terms) expect(dt.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const [sub] = screen.getAllByRole("listitem");
    expect(sub.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    expect(sub).toHaveTextContent("Where台北市信義區");
  });

  it("shows the party cover with its alt text, and a sub-party's address and cover only when set", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      coverUrl: "/media/images/party.jpg",
      subParties: [
        subParty({ location: "台北市信義區", coverUrl: "/media/images/sub.png" }),
        subParty({ id: "s2", title: "Game rounds" }),
      ],
    });

    await renderPage();

    const cover = screen.getByRole("img", { name: "Night of Strategy 封面" });
    expect(cover.getAttribute("src")).toMatch(/\/media\/images\/party\.jpg$/);
    // Unveils on scroll inside a clipping frame (spec 品牌特效).
    expect(cover).toHaveClass("media-reveal");
    expect(cover.parentElement).toHaveClass("overflow-clip");
    const [withExtras, plain] = screen.getAllByRole("listitem");
    expect(withExtras).toHaveTextContent("台北市信義區");
    expect(withExtras.querySelector("img")).toHaveAttribute("alt", "Setup and greetings 封面");
    expect(plain).not.toHaveTextContent("Where");
    expect(plain.querySelector("img")).toBeNull();
  });

  it("has no cover image when the party has none", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, coverUrl: null, subParties: [] });

    await renderPage();

    expect(screen.queryByRole("img")).toBeNull();
  });

  it("lays out the party description with headings under the page title, lists and kept line breaks", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      description: "歡迎參加\n帶上朋友\n\n# 流程\n- 19:00 報到\n- 19:30 開始",
      subParties: [],
    });

    const { container } = await renderPage();

    expect(screen.getByRole("heading", { level: 2, name: "流程" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["19:00 報到", "19:30 開始"]);
    const intro = within(container.querySelector("header") as HTMLElement).getByText(/歡迎參加/);
    expect(intro.closest("p")?.textContent).toBe("歡迎參加帶上朋友");
    expect(intro.closest("p")?.querySelectorAll("br")).toHaveLength(1);
  });

  it("lays out a sub-party description with headings one level under its title", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      subParties: [subParty({ description: "# 注意事項\n- 自備滑鼠\n\n現場有飲料" })],
    });

    await renderPage();

    const row = screen.getByRole("heading", { level: 3, name: "Setup and greetings" }).closest("li") as HTMLElement;
    expect(within(row).getByRole("heading", { level: 4, name: "注意事項" })).toBeInTheDocument();
    expect(within(row).getByRole("list")).toHaveTextContent("自備滑鼠");
    expect(within(row).getByText("現場有飲料").tagName).toBe("SPAN");
  });

  it("links the location and a sub-party address to their maps, and leaves others as text", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      locationUrl: "https://maps.app.goo.gl/abc",
      subParties: [
        subParty({ location: "Bar 9", locationUrl: "https://maps.app.goo.gl/bar" }),
        subParty({ id: "s2", title: "Park", location: "City Park", locationUrl: "" }),
      ],
    });

    await renderPage();

    const location = screen.getByRole("link", { name: /Red Room Studio, Taipei/ });
    expect(location).toHaveAttribute("href", "https://maps.app.goo.gl/abc");
    expect(location).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: /Bar 9/ })).toHaveAttribute("href", "https://maps.app.goo.gl/bar");
    expect(screen.getByText("City Park").closest("a")).toBeNull();
  });

  it("shows the location as text without a link", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, subParties: [] });

    await renderPage();

    expect(screen.getByText("Red Room Studio, Taipei").closest("a")).toBeNull();
  });

  it("leaves the Location row out when the party has no location", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, location: "", subParties: [] });

    await renderPage();

    expect(screen.queryByText("Location")).toBeNull();
    for (const label of ["Date", "Time", "Type"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("omits the sub-party section when there are none", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, coverUrl: null, subParties: [] });

    await renderPage();

    expect(screen.queryByRole("heading", { name: "子派對" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("party registration block", () => {
  const openSummary = { status: "open", deadline: "2026-09-30T17:00", count: 5, paused: false } as const;
  const view = (overrides: Partial<MemberRegistrationView> = {}): MemberRegistrationView => ({
    ...openSummary,
    registered: false,
    blockedBy: null,
    participants: [
      {
        nickname: "小明",
        discordId: "ming#1",
        registeredAt: "2026-09-01T00:00:00Z",
        guest: false,
        identity: identity("小明"),
      },
      {
        nickname: "小華",
        discordId: "hua#1",
        registeredAt: "2026-09-02T00:00:00Z",
        guest: false,
        identity: identity("小華"),
      },
      {
        nickname: "朋友A",
        discordId: "",
        registeredAt: "2026-09-03T00:00:00Z",
        guest: true,
        identity: identity("朋友A", { kind: "nonmember" }),
      },
    ],
    subParties: [],
    raceEntriesToCancel: 0,
    ...overrides,
  });
  const block = () => screen.getByRole("region", { name: "報名" });

  beforeEach(() => {
    mockedFetchPartyDetail.mockReset().mockResolvedValue({ ...party, subParties: [], registration: openSummary });
    mockedFetchMemberRegistration.mockReset().mockResolvedValue(null);
  });

  it("shows a visitor the count and how to register, but no names", async () => {
    await renderPage();

    expect(block()).toHaveTextContent("開放報名中");
    expect(block()).toHaveTextContent("5 人參加");
    expect(block()).toHaveTextContent("截止：09/30 17:00（台灣時間）");
    expect(within(block()).getByRole("link", { name: "登入會員" })).toHaveAttribute("href", "/member/login");
    expect(within(block()).queryByText("小明")).toBeNull();
    expect(within(block()).queryByRole("button")).toBeNull();
  });

  it("lets a member who may register join, and lists the participants", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(view());
    await renderPage();

    // Right side: the button shares the status row (under the eyebrow), before the count.
    const topRow = within(block()).getByText("開放報名中").closest("p")?.parentElement as HTMLElement;
    expect(within(topRow).getByRole("button", { name: "參加" })).toBeInTheDocument();
    expect(topRow).toHaveTextContent("開放報名中");
    expect(topRow).not.toHaveTextContent("人參加");

    expect(within(block()).getByRole("button", { name: "參加" })).toBeEnabled();
    const names = within(block())
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(names).toEqual(["小明ming#1", "小華hua#1", "朋友A非會員—"]);
  });

  it("makes 「N 人參加」 open the participant list for members, and plain text for visitors", async () => {
    await renderPage();
    expect(within(block()).getByText("5 人參加").closest("summary")).toBeNull();
    expect(within(block()).queryByText(/參加者（/)).toBeNull();

    mockedFetchMemberRegistration.mockResolvedValue(view());
    await renderPage();
    const latest = screen.getAllByRole("region", { name: "報名" }).at(-1) as HTMLElement;
    const summary = within(latest).getByText("5 人參加").closest("summary") as HTMLElement;
    expect(summary).not.toBeNull();
    const list = within(latest).getByRole("list", { name: "5 人參加" });
    expect(summary.closest("details")).toContainElement(list);
    expect(within(latest).queryByText(/參加者（/)).toBeNull();
  });

  it("offers to leave once registered", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(view({ registered: true }));
    await renderPage();

    expect(within(block()).getByText("已報名")).toBeInTheDocument();
    expect(within(block()).getByRole("button", { name: "取消參加" })).toBeEnabled();
    expect(within(block()).queryByText(/場賽車報名/)).toBeNull();
  });

  it("says how many race sign-ups leaving also cancels", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(view({ registered: true, raceEntriesToCancel: 2 }));
    await renderPage();
    expect(within(block()).getByText("也會取消 2 場賽車報名")).toBeInTheDocument();
  });

  it("disables the button and says why when closed or the role does not fit", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(view({ status: "closed", blockedBy: "closed" }));
    await renderPage();
    expect(within(block()).getByRole("button", { name: "參加" })).toBeDisabled();
    expect(within(block()).getAllByText("報名已截止").length).toBeGreaterThan(0);

    mockedFetchMemberRegistration.mockResolvedValue(view({ blockedBy: "role-not-allowed" }));
    await renderPage();
    expect(screen.getAllByRole("region", { name: "報名" }).at(-1)).toHaveTextContent("此活動限定特定角色報名");
  });
  it("tells a visitor registration is paused instead of offering to sign in", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      subParties: [],
      registration: { ...openSummary, paused: true },
    });
    await renderPage();

    expect(block()).toHaveTextContent("活動報名目前暫停");
    expect(block()).not.toHaveTextContent("開放報名中");
    expect(within(block()).queryByRole("link", { name: "登入會員" })).toBeNull();
  });

  it("disables 參加 while paused but lets a registered member leave", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(view({ paused: true, blockedBy: "paused" }));
    await renderPage();
    expect(within(block()).getByRole("button", { name: "參加" })).toBeDisabled();
    expect(within(block()).getAllByText("活動報名目前暫停").length).toBeGreaterThan(0);

    mockedFetchMemberRegistration.mockResolvedValue(view({ paused: true, registered: true }));
    await renderPage();
    const latest = screen.getAllByRole("region", { name: "報名" }).at(-1) as HTMLElement;
    expect(latest).toHaveTextContent("活動報名目前暫停");
    expect(within(latest).getByRole("button", { name: "取消參加" })).toBeEnabled();
  });
});

describe("attendee note (spec party-attendee-note)", () => {
  const summary = { status: "closed", deadline: null, count: 1, paused: false } as const;
  const withNote = (attendeeNote: MemberRegistrationView["attendeeNote"]) =>
    mockedFetchMemberRegistration.mockResolvedValue({
      ...summary,
      registered: true,
      blockedBy: "closed",
      participants: [],
      subParties: [],
      raceEntriesToCancel: 0,
      attendeeNote,
    });
  const note = () => screen.getByRole("region", { name: "活動訊息" });

  beforeEach(() => {
    mockedFetchPartyDetail.mockReset().mockResolvedValue({ ...party, subParties: [], registration: summary });
    mockedFetchMemberRegistration.mockReset();
  });

  it("shows an attendee the message and the link, and the password only as a copy button", async () => {
    withNote({
      locked: false,
      message: "照片在這\n慢慢看",
      linkUrl: "https://photos.example.com/a",
      password: "xpa2026",
    });
    await renderPage();

    expect(note()).toHaveAttribute("id", "attendee-note");
    expect(note()).toHaveTextContent("照片在這慢慢看");
    expect(note().querySelector("br")).toBeInTheDocument();
    const link = within(note()).getByRole("link");
    expect(link).toHaveAttribute("href", "https://photos.example.com/a");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(note()).not.toHaveTextContent("xpa2026");
    expect(within(note()).getByRole("button", { name: "複製密碼" })).toBeInTheDocument();
  });

  it("leaves out what is not set", async () => {
    withNote({ locked: false, message: "", linkUrl: "https://photos.example.com/a", password: "" });
    await renderPage();

    expect(within(note()).getByRole("link")).toBeInTheDocument();
    expect(within(note()).queryByText("密碼")).not.toBeInTheDocument();
    expect(within(note()).queryByRole("button")).not.toBeInTheDocument();
  });

  it("tells a registered member who was not marked only that there is one", async () => {
    withNote({ locked: true });
    await renderPage();

    expect(note()).toHaveTextContent("到場的會員可以查看活動訊息");
    expect(within(note()).queryByRole("link")).not.toBeInTheDocument();
  });

  it.each([
    ["there is none", () => withNote(null)],
    ["an older backend says nothing", () => withNote(undefined)],
    ["nobody is signed in", () => mockedFetchMemberRegistration.mockResolvedValue(null)],
  ])("shows nothing when %s", async (_, arrange) => {
    arrange();
    await renderPage();

    expect(screen.queryByText(/活動訊息/)).not.toBeInTheDocument();
  });
});

describe("sub-party registration", () => {
  const openSummary = { status: "open", deadline: null, count: 3, paused: false } as const;
  const subParty = {
    id: "s1",
    title: "After party",
    description: "Late games",
    startDateTime: "2026-09-30T22:00:00+08:00",
    endDateTime: "2026-10-01T01:00:00+08:00",
    location: "",
    coverUrl: null,
    registration: { ...openSummary, count: 1 },
  };
  const memberView = (overrides: Partial<MemberRegistrationView> = {}): MemberRegistrationView => ({
    ...openSummary,
    registered: false,
    blockedBy: null,
    participants: [],
    subParties: [
      {
        subPartyId: "s1",
        count: 1,
        registered: false,
        blockedBy: "main-required",
        participants: [
          {
            nickname: "小華",
            discordId: "hua#1",
            registeredAt: "2026-09-02T00:00:00Z",
            guest: false,
            identity: identity("小華"),
          },
        ],
      },
    ],
    raceEntriesToCancel: 0,
    ...overrides,
  });
  const subRow = () => screen.getByRole("heading", { level: 3, name: "After party" }).closest("li") as HTMLElement;

  beforeEach(() => {
    mockedFetchPartyDetail
      .mockReset()
      .mockResolvedValue({ ...party, subParties: [subParty], registration: openSummary });
    mockedFetchMemberRegistration.mockReset().mockResolvedValue(null);
  });

  it("puts the party's registration beside its title and each sub-party's at the end of its row", async () => {
    await renderPage();

    // Third column of the top grid: same grid as the title, no separate registration section.
    const titleGrid = screen.getByRole("heading", { level: 1, name: "Night of Strategy" }).closest("header")
      ?.parentElement as HTMLElement;
    expect(within(titleGrid).getByRole("region", { name: "報名" })).toBeInTheDocument();
    expect(screen.getAllByRole("region", { name: "報名" })).toHaveLength(1);

    const row = subRow();
    const columns = Array.from(row.children);
    expect(columns).toHaveLength(3);
    expect(columns[2]).toHaveTextContent("1 人參加");
    expect(columns[1]).not.toHaveTextContent("人參加");
  });

  it("shows a visitor each sub-party's own count and time range, and how to register", async () => {
    await renderPage();

    expect(subRow()).toHaveTextContent("09/30 22:00 – 10/01 01:00");
    expect(subRow()).toHaveTextContent("1 人參加");
    expect(screen.getByRole("region", { name: "報名" })).toHaveTextContent("3 人參加");
    expect(within(subRow()).getByRole("link", { name: "登入會員" })).toBeInTheDocument();
    expect(within(subRow()).queryByText("小華")).toBeNull();
  });

  it("disables a sub-party's 參加 until the member registers for the party", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(memberView());
    await renderPage();

    const join = within(subRow()).getByRole("button", { name: "參加" });
    expect(join).toBeDisabled();
    expect(join).toHaveAccessibleDescription("請先報名主派對");
    expect(within(screen.getByRole("region", { name: "報名" })).getByRole("button", { name: "參加" })).toBeEnabled();
    expect(within(subRow()).getByText("小華")).toBeInTheDocument();
  });

  it("lets a registered member leave a sub-party and warns that leaving the party leaves it too", async () => {
    mockedFetchMemberRegistration.mockResolvedValue(
      memberView({
        registered: true,
        subParties: [{ subPartyId: "s1", count: 2, registered: true, blockedBy: null, participants: [] }],
      }),
    );
    await renderPage();

    expect(within(subRow()).getByText("已報名")).toBeInTheDocument();
    expect(within(subRow()).getByRole("button", { name: "取消參加" })).toBeEnabled();
    expect(subRow()).toHaveTextContent("2 人參加");
    const block = screen.getByRole("region", { name: "報名" });
    // Behind an ⓘ beside 取消參加, not as a sentence in the column.
    const info = within(block).getByRole("button", { name: "「取消參加會一併取消子派對」說明" });
    expect(info).toHaveAttribute("popovertarget", "leave-sub-parties");
    expect(document.getElementById("leave-sub-parties")).toHaveTextContent(
      "取消參加時，會一併取消你報名的 1 個子派對。",
    );
    expect(within(block).queryByRole("heading", { name: "報名" })).toBeNull();
  });
});

describe("undecided times and members-only parties", () => {
  beforeEach(() => {
    mockedFetchPartyDetail.mockReset();
    mockedFetchMemberRegistration.mockReset().mockResolvedValue(null);
  });

  it("says 待定 for an undecided party and 時間待定 for a date without a time", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, startDate: "", startTime: "", subParties: [] });
    await renderPage();
    const dates = screen.getAllByText("待定");
    // The oversized date and the Date and Time rows of the metadata table.
    expect(dates.length).toBeGreaterThanOrEqual(3);

    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      startTime: "",
      subParties: [
        {
          id: "s1",
          title: "Some day",
          description: "",
          startDateTime: "2026-09-30",
          endDateTime: "",
          location: "",
          coverUrl: null,
        },
      ],
    });
    await renderPage();
    expect(screen.getAllByText("時間待定").length).toBeGreaterThan(0);
    expect(screen.getByText("09/30（時間待定）")).toBeInTheDocument();
  });

  it("shows members a members-only party with its badge", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, isPublic: false, subParties: [] });
    await renderPage();
    expect(screen.getByText("會員限定")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Night of Strategy" })).toBeInTheDocument();
  });

  it("shows a visitor only the members-only notice and a sign-in link", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ membersOnly: true });
    const { container } = await renderPage("secret");

    expect(screen.getByRole("heading", { level: 1, name: "此活動僅限會員查看" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "會員登入" })).toHaveAttribute("href", "/member/login");
    expect(container).not.toHaveTextContent("Night of Strategy");
    expect(fetchMatches).not.toHaveBeenCalledWith("secret");
  });
});

describe("party detail fallbacks", () => {
  it("not-found shows the message with a link back to the list", () => {
    render(<PartyNotFound />);
    expect(screen.getByText("Party not found.")).toBeInTheDocument();
    const back = screen.getByRole("link", { name: "Back to Party" });
    expect(back).toHaveAttribute("href", "/party");
    expect(back).toHaveAttribute("lang", "en");
  });

  it("error shows the message with a link back to the list", () => {
    render(<PartyDetailError error={new Error("x")} reset={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load this party.");
    const back = screen.getByRole("link", { name: "Back to Party" });
    expect(back).toHaveAttribute("href", "/party");
    expect(back).toHaveAttribute("lang", "en");
  });
});

describe("party matches block", () => {
  it("lists the party's scrim matches only when there are some", async () => {
    mockedFetchPartyDetail.mockResolvedValue(party);
    (fetchMemberRegistration as jest.Mock).mockResolvedValue(null);
    await renderPage();
    expect(screen.queryByRole("heading", { name: "內戰場次" })).not.toBeInTheDocument();

    (fetchMatches as jest.Mock).mockResolvedValueOnce({
      items: [
        {
          id: "m1",
          title: "第一場",
          status: "lobby",
          game: { id: "cs2", name: "CS2" },
          party: { id: "1", title: party.title },
          playerCount: 7,
          capacity: 10,
          createdAt: "2026-10-25T00:00:00.000Z",
          createdBy: "管理員",
        },
      ],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    await renderPage();
    expect(fetchMatches).toHaveBeenLastCalledWith("1");
    expect(screen.getByRole("heading", { name: "內戰場次" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /第一場/ })).toHaveAttribute("href", "/matches/m1");
    expect(screen.getByText("管理員・2026/10/25 08:00")).toBeInTheDocument();
    expect(screen.getByText("7 / 10").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("報名中")).toBeInTheDocument();
  });

  it("puts the sub-parties before the scrim matches", async () => {
    mockedFetchPartyDetail.mockResolvedValue({
      ...party,
      subParties: [
        {
          id: "s1",
          title: "Opening",
          description: "",
          startDateTime: "",
          endDateTime: "",
          location: "",
          coverUrl: null,
        },
      ],
    });
    (fetchMemberRegistration as jest.Mock).mockResolvedValue(null);
    (fetchMatches as jest.Mock).mockResolvedValueOnce({
      items: [
        {
          id: "m1",
          title: "第一場",
          status: "lobby",
          game: { id: "cs2", name: "CS2" },
          party: { id: "1", title: party.title },
          playerCount: 7,
          capacity: 10,
          createdAt: "2026-10-25T00:00:00.000Z",
          createdBy: "管理員",
        },
      ],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    await renderPage();

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings.indexOf("子派對")).toBeLessThan(headings.indexOf("內戰場次"));
  });
});

describe("party race events block", () => {
  const raceEvent = (id: string, code: string, title: string, extra: Record<string, unknown> = {}) => ({
    id,
    code,
    title,
    kind: "race",
    status: "registering",
    trackName: "Vallelunga Club",
    serverName: "AC #1",
    hostName: "阿明",
    entryCount: 3,
    startsAt: null,
    endsAt: null,
    finishedAt: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    party: { id: "1", title: party.title },
    championship: null,
    ...extra,
  });

  it("is left out when the party has no race events", async () => {
    mockedFetchPartyDetail.mockResolvedValue(party);
    (fetchMemberRegistration as jest.Mock).mockResolvedValue(null);
    await renderPage();
    expect(fetchRaceEvents).toHaveBeenLastCalledWith("1");
    expect(screen.queryByRole("heading", { name: "賽車賽事" })).not.toBeInTheDocument();
  });

  it("lists each race after the scrim matches, with its status and championship round", async () => {
    mockedFetchPartyDetail.mockResolvedValue(party);
    (fetchMemberRegistration as jest.Mock).mockResolvedValue(null);
    (fetchMatches as jest.Mock).mockResolvedValueOnce({
      items: [
        {
          id: "m1",
          title: "第一場",
          status: "lobby",
          game: { id: "cs2", name: "CS2" },
          party: { id: "1", title: party.title },
          playerCount: 7,
          capacity: 10,
          createdAt: "2026-10-25T00:00:00.000Z",
          createdBy: "管理員",
        },
      ],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    (fetchRaceEvents as jest.Mock).mockResolvedValueOnce([
      raceEvent("e12", "R12", "週五 GT3", {
        championship: { id: "winter", title: "冬季盃", round: 1 },
        trackImageUrl: "/media/images/spa.jpg",
      }),
      raceEvent("e13", "R13", "夜衝", { status: "finished" }),
    ]);
    await renderPage();

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings.indexOf("內戰場次")).toBeLessThan(headings.indexOf("賽車賽事"));
    // Each race is one card linking to its event; the championship round is text only.
    const card = (name: RegExp) => screen.getByRole("link", { name });
    expect(card(/R12 週五 GT3/)).toHaveAttribute("href", "/games/assetto-corsa/events/e12");
    expect(card(/R12 週五 GT3/)).toHaveTextContent("冬季盃・第 1 站");
    expect(screen.queryByRole("link", { name: "冬季盃・第 1 站" })).not.toBeInTheDocument();
    const races = within(screen.getByRole("region", { name: "賽車賽事" }));
    expect(races.getByText("報名中")).toBeInTheDocument();
    expect(races.getByText("已完賽")).toBeInTheDocument();
    // The track's photo leads R12's card as decoration; R13's track has none.
    expect(card(/R12 週五 GT3/).querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("/media/images/spa.jpg"),
    );
    expect(card(/R12 週五 GT3/).querySelector("img")).toHaveAttribute("alt", "");
    expect(card(/R13 夜衝/).querySelector("img")).toBeNull();
  });
});

describe("party link preview (spec link-previews)", () => {
  const metadataOf = (id = "1") => generateMetadata({ params: Promise.resolve({ id }) } as PageProps<"/party/[id]">);

  beforeEach(() => mockedFetchPartyDetail.mockReset());

  it("shows a public party's title, summary and cover", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, coverUrl: "/media/images/a.jpg" });
    const metadata = await metadataOf();
    expect(metadata.openGraph).toMatchObject({
      title: "Night of Strategy | XenoPhobiA",
      description: "Strategy night.",
      url: "/party/1",
      images: [{ url: "http://localhost:3001/media/images/a.jpg", alt: "Night of Strategy 封面" }],
    });
  });

  it("uses the default card when the party has no cover", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, coverUrl: null });
    expect((await metadataOf()).openGraph?.images).toEqual([expect.objectContaining({ url: "/og/default" })]);
  });

  it("gives a members-only party a fixed preview, whoever opens it", async () => {
    for (const answer of [{ membersOnly: true }, { ...party, isPublic: false, coverUrl: "/media/images/a.jpg" }]) {
      mockedFetchPartyDetail.mockResolvedValue(answer);
      const metadata = await metadataOf();
      expect(metadata.openGraph?.title).toBe("會員限定活動 | XenoPhobiA");
      expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: "/og/default" })]);
      const preview = JSON.stringify([metadata.openGraph, metadata.twitter, metadata.description]);
      expect(preview).not.toContain("Night of Strategy");
      expect(preview).not.toContain("Strategy night");
    }
  });

  it("keeps a member's tab title for a members-only party they may see", async () => {
    mockedFetchPartyDetail.mockResolvedValue({ ...party, isPublic: false });
    expect((await metadataOf()).title).toBe("Night of Strategy");
  });
});
