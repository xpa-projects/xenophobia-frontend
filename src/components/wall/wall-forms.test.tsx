import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WallPostForm, WallReplyForm } from "./wall-forms";

const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: mockReplace }) }));

describe("wall forms", () => {
  beforeEach(() => mockReplace.mockClear());

  it("shows a refusal with the text, kind and anonymity still there", async () => {
    const post = jest.fn().mockResolvedValue({
      ok: false,
      message: "資料有誤",
      fields: { text: "留言最多 100 字" },
      values: { kind: "wish", text: "我的願望", anonymous: "on" },
    });
    render(<WallPostForm post={post} left={5} blocked={null} />);
    fireEvent.change(screen.getByRole("textbox", { name: "留言" }), { target: { value: "我的願望" } });
    fireEvent.submit(screen.getByRole("form", { name: "發表留言" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("資料有誤");
    expect(screen.getByRole("textbox", { name: "留言" })).toHaveValue("我的願望");
    expect(screen.getByRole("textbox", { name: "留言" })).toHaveAccessibleDescription(/留言最多 100 字/);
    expect(screen.getByRole("radio", { name: /許願/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "匿名" })).toBeChecked();
  });

  it("drops the quote from the address once the quoting reply is in", async () => {
    const reply = jest.fn().mockResolvedValue({ ok: true, message: "已送出回覆。" });
    render(<WallReplyForm reply={reply} left={3} blocked={null} quoteReplyId="r1" threadHref="/wall/p1" />);
    fireEvent.submit(screen.getByRole("form", { name: "回覆留言" }));
    expect(await screen.findByRole("status")).toHaveTextContent("已送出回覆。");
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/wall/p1", { scroll: false }));
    expect((reply.mock.calls[0][1] as FormData).get("quoteReplyId")).toBe("r1");
  });
});
