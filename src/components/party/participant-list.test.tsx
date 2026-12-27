import { render, screen, within } from "@testing-library/react";
import { ParticipantList } from "@/components/party/party-registration";

jest.mock("@/app/member/actions", () => ({ registrationAction: jest.fn() }));

const flame = { template: "frame.flame", params: { mainColor: "#ff5a1f", position: "all" }, imageUrl: null };
const title = { template: "title.basic", params: { text: "派對常客", textColor: "#ffd166" }, imageUrl: null };

describe("ParticipantList (spec party-registration 參加者名單的稱號)", () => {
  it("draws a member as an M identity with the Discord ID, and a guest as 非會員", () => {
    const { container } = render(
      <>
        <h3 id="list">名單</h3>
        <ParticipantList
          labelledBy="list"
          participants={[
            {
              nickname: "阿明",
              discordId: "amin#1",
              registeredAt: "2026-12-01T00:00:00.000Z",
              guest: false,
              memberTitle: title,
              identity: {
                kind: "member",
                nickname: "阿明",
                faceUrl: `/api/avatar-thumbs/${"c".repeat(32)}.webp`,
                memberTitle: title,
                frame: flame,
                cardRef: "c",
              },
            },
            {
              nickname: "小胖",
              discordId: "",
              registeredAt: "2026-12-02T00:00:00.000Z",
              guest: true,
              memberTitle: null,
              identity: {
                kind: "nonmember",
                nickname: "小胖",
                faceUrl: null,
                memberTitle: null,
                frame: null,
                cardRef: null,
              },
            },
          ]}
        />
      </>,
    );
    const [ming, guest] = within(screen.getByRole("list", { name: "名單" })).getAllByRole("listitem");
    expect(ming.querySelector("[data-identity='M']")).toHaveAttribute("data-frame", "frame.flame");
    expect(ming).toHaveTextContent("派對常客");
    expect(ming).toHaveTextContent("amin#1");
    expect(guest).toHaveTextContent("小胖非會員");
    expect(guest).toHaveTextContent("—");
    expect(guest.querySelector("[data-frame]")).toBeNull();
    expect(container.querySelectorAll("[data-identity='M']")).toHaveLength(2);
  });
});
