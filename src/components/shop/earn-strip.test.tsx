import { render, screen } from "@testing-library/react";
import { EarnStrip } from "./earn-strip";

const EARN = "/shop?view=earn";

describe("EarnStrip", () => {
  it("offers the check-in and what is ready to claim", () => {
    render(<EarnStrip earn={{ checkedInToday: false, claimable: 2 }} signedIn />);
    expect(screen.getByRole("region", { name: "賺點數" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "前往簽到" })).toHaveAttribute("href", "/member?tab=points");
    expect(screen.getByRole("link", { name: "2 項可以領取" })).toHaveAttribute("href", EARN);
    expect(screen.queryByText("今天已簽到")).not.toBeInTheDocument();
  });

  it("says so once checked in, without a count of nothing", () => {
    render(<EarnStrip earn={{ checkedInToday: true, claimable: 0 }} signedIn />);
    expect(screen.getByText("今天已簽到")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "前往簽到" })).not.toBeInTheDocument();
    expect(screen.queryByText(/可以領取/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "看賺點數的方法" })).toHaveAttribute("href", EARN);
  });

  it("asks visitors to sign in", () => {
    render(<EarnStrip earn={{ checkedInToday: null, claimable: null }} signedIn={false} />);
    expect(screen.getByRole("link", { name: "登入會員開始賺點數" })).toHaveAttribute("href", "/member/login");
    expect(screen.queryByRole("link", { name: "前往簽到" })).not.toBeInTheDocument();
  });

  it("only links while an older backend sends nothing", () => {
    render(<EarnStrip earn={undefined} signedIn />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
