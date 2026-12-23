import { fireEvent, render, screen, within } from "@testing-library/react";
import type { MemberAvatarEditor } from "@/types/avatar";
import { AvatarDressForm, previewOf } from "./avatar-dress-form";

const editor: MemberAvatarEditor = {
  canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } },
  slots: [
    { key: "background", label: "背景", required: false, parts: [], selected: null },
    {
      key: "base",
      label: "基本角色",
      required: true,
      parts: [{ id: "face", name: "標準臉", imageUrl: "/media/images/face.png" }],
      selected: "face",
    },
    {
      key: "mouth",
      label: "嘴巴",
      required: true,
      parts: [
        { id: "smile", name: "微笑", imageUrl: "/media/images/smile.png" },
        { id: "tongue", name: "吐舌", imageUrl: "/media/images/tongue.png" },
      ],
      selected: "smile",
    },
    {
      key: "headwear",
      label: "帽子",
      required: false,
      parts: [{ id: "cap", name: "鴨舌帽", imageUrl: "/media/images/cap.png" }],
      selected: "cap",
    },
  ],
  avatar: { canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } }, layers: [] },
};

const previewLayers = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-avatar-preview] [data-avatar] img")].map((img) =>
    img.getAttribute("data-avatar-layer"),
  );

describe("AvatarDressForm", () => {
  it("lists each slot with parts as named radios, the current choice ticked, none for optional slots", () => {
    render(<AvatarDressForm editor={editor} save={jest.fn()} />);
    expect(screen.queryByRole("group", { name: /背景/ })).not.toBeInTheDocument();
    const mouth = screen.getByRole("group", { name: "嘴巴" });
    expect(within(mouth).getByRole("radio", { name: "微笑" })).toBeChecked();
    expect(within(mouth).getByRole("radio", { name: "吐舌" })).toBeRequired();
    expect(within(mouth).queryByRole("radio", { name: "不使用" })).not.toBeInTheDocument();
    const hat = screen.getByRole("group", { name: /帽子/ });
    expect(within(hat).getByRole("radio", { name: "鴨舌帽" })).toBeChecked();
    expect(within(hat).getByRole("radio", { name: "不使用" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "儲存頭像" })).toBeInTheDocument();
  });

  it("redraws the preview as parts are picked", () => {
    const { container } = render(<AvatarDressForm editor={editor} save={jest.fn()} />);
    expect(previewLayers(container)).toEqual(["base", "mouth", "headwear"]);

    fireEvent.click(screen.getByRole("radio", { name: "吐舌" }));
    const mouth = container.querySelector('[data-avatar-preview] [data-avatar-layer="mouth"]');
    expect(mouth?.getAttribute("src")).toMatch(/tongue\.png$/);

    fireEvent.click(within(screen.getByRole("group", { name: /帽子/ })).getByRole("radio", { name: "不使用" }));
    expect(previewLayers(container)).toEqual(["base", "mouth"]);
  });

  it("shows the backend's refusal under the slot", async () => {
    const save = jest.fn().mockResolvedValue({
      ok: false,
      message: "這個部件不能使用，請重新選擇",
      fields: { "parts.headwear": "這個部件不能使用，請重新選擇" },
      values: { "part.base": "face", "part.mouth": "tongue", "part.headwear": "cap" },
    });
    render(<AvatarDressForm editor={editor} save={save} />);
    fireEvent.click(screen.getByRole("radio", { name: "吐舌" }));
    fireEvent.click(screen.getByRole("button", { name: "儲存頭像" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("這個部件不能使用");
    expect(screen.getByRole("group", { name: /帽子/ })).toHaveAccessibleDescription("這個部件不能使用，請重新選擇");
    expect(screen.getByRole("radio", { name: "吐舌" })).toBeChecked();
    const sent = save.mock.calls[0][1] as FormData;
    expect(sent.get("part.mouth")).toBe("tongue");
    expect(sent.get("part.headwear")).toBe("cap");
  });

  it("shows small face parts' tiles cropped to the face, others whole", () => {
    const { container } = render(<AvatarDressForm editor={editor} save={jest.fn()} />);
    expect(container.querySelector('[data-avatar-part="smile"] [data-avatar]')).toHaveAttribute("data-avatar", "face");
    expect(container.querySelector('[data-avatar-part="cap"] [data-avatar]')).toHaveAttribute("data-avatar", "full");
  });

  it("builds the preview from the picked parts only", () => {
    expect(previewOf(editor, { base: "face", mouth: "", headwear: "gone" }).layers).toEqual([
      { slot: "base", imageUrl: "/media/images/face.png" },
    ]);
  });
});
