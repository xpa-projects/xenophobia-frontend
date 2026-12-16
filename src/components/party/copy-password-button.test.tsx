import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { CopyPasswordButton } from "./copy-password-button";

const setClipboard = (clipboard: unknown) =>
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
const press = () => act(async () => void fireEvent.click(screen.getByRole("button", { name: "複製密碼" })));

describe("CopyPasswordButton", () => {
  afterEach(() => setClipboard(undefined));

  it("copies the password and says so, never showing it", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const { container } = render(<CopyPasswordButton password="xpa2026" />);
    expect(container).not.toHaveTextContent("xpa2026");

    await press();

    expect(container).not.toHaveTextContent("xpa2026");
    expect(writeText).toHaveBeenCalledWith("xpa2026");
    expect(screen.getByRole("status")).toHaveTextContent("已複製");
  });

  it.each([
    ["refused", { writeText: jest.fn().mockRejectedValue(new Error("denied")) }],
    ["missing", undefined],
  ])("shows it to select by hand only when the clipboard is %s", async (_, clipboard) => {
    setClipboard(clipboard);
    render(<CopyPasswordButton password="xpa2026" />);

    await press();

    expect(screen.getByRole("status")).toHaveTextContent("瀏覽器不允許複製，請自行選取：xpa2026");
  });

  it("is not in the server's page, where it could not work without JavaScript", () => {
    expect(renderToString(<CopyPasswordButton password="xpa2026" />)).toBe("");
  });
});
