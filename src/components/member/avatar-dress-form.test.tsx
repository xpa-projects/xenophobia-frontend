import { fireEvent, render, screen, within } from "@testing-library/react";
import type { MemberAvatarEditor } from "@/types/avatar";
import { AvatarDressForm, pick, previewOf } from "./avatar-dress-form";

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
      required: false,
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
    const base = screen.getByRole("group", { name: "基本角色" });
    expect(within(base).getByRole("radio", { name: "標準臉" })).toBeRequired();
    expect(within(base).queryByRole("radio", { name: "不使用" })).not.toBeInTheDocument();
    const mouth = screen.getByRole("group", { name: /嘴巴/ });
    expect(within(mouth).getByRole("radio", { name: "微笑" })).toBeChecked();
    expect(within(mouth).getByRole("radio", { name: "吐舌" })).not.toBeRequired();
    expect(within(mouth).getByRole("radio", { name: "不使用" })).not.toBeChecked();
    const hat = screen.getByRole("group", { name: /帽子/ });
    expect(within(hat).getByRole("radio", { name: "鴨舌帽" })).toBeChecked();
    expect(within(hat).getByRole("radio", { name: "不使用" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "儲存頭像" })).toBeInTheDocument();
  });

  it("draws every part tile but the base's over the chosen base (spec member-avatar 部件圖示的襯底)", () => {
    const { container } = render(<AvatarDressForm editor={editor} save={jest.fn()} />);
    const tile = (id: string) =>
      [...container.querySelectorAll(`[data-avatar-part="${id}"] img`)].map((img) => img.getAttribute("src"));
    expect(tile("smile")).toEqual([
      "http://localhost:3001/media/images/face.png",
      "http://localhost:3001/media/images/smile.png",
    ]);
    expect(tile("cap")).toEqual([
      "http://localhost:3001/media/images/face.png",
      "http://localhost:3001/media/images/cap.png",
    ]);
    expect(tile("face")).toEqual(["http://localhost:3001/media/images/face.png"]);
  });

  it("changes a hair's three pictures at once, back hair behind the base (spec member-avatar 髮型的三張圖)", () => {
    const layer = (slot: string, key: string, order: number, file: string) => ({
      slot,
      layer: key,
      order,
      imageUrl: `/media/images/${file}.png`,
    });
    const front = (id: string) => layer("hair", "hair", 10, id);
    const bob = { id: "bob", name: "短髮", imageUrl: "/media/images/bob.png", layers: [front("bob")] };
    const tail = {
      id: "tail",
      name: "馬尾",
      imageUrl: "/media/images/tail.png",
      layers: [layer("hair", "hair-back", 1, "back"), layer("hair", "hair-shadow", 8, "shade"), front("tail")],
    };
    const base = editor.slots[1];
    const face = { ...base.parts[0], layers: [layer("base", "base", 2, "face")] };
    const slots = [
      { ...base, parts: [face] },
      { key: "hair", label: "髮型", required: false, parts: [bob, tail], selected: "bob" },
    ];
    const { container } = render(<AvatarDressForm editor={{ ...editor, slots }} save={jest.fn()} />);
    expect(previewLayers(container)).toEqual(["base", "hair"]);
    fireEvent.click(screen.getByRole("radio", { name: "馬尾" }));
    expect(previewLayers(container)).toEqual(["hair-back", "base", "hair-shadow", "hair"]);
    const tile = [...container.querySelectorAll('[data-avatar-part="tail"] img')];
    expect(tile.map((img) => img.getAttribute("data-avatar-layer"))).toEqual([
      "hair-back",
      "base",
      "hair-shadow",
      "hair",
    ]);
    fireEvent.click(screen.getByRole("radio", { name: "短髮" }));
    expect(previewLayers(container)).toEqual(["base", "hair"]);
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

  describe("parts bound to a base and a wardrobe per base (spec member-avatar 部件綁定基本角色, 每個角色的衣櫃)", () => {
    const bound: MemberAvatarEditor = {
      ...editor,
      slots: [
        {
          key: "base",
          label: "基本角色",
          required: true,
          parts: [
            { id: "girl", name: "女", imageUrl: "/media/images/girl.png", baseId: null, isDefault: true },
            { id: "boy", name: "男", imageUrl: "/media/images/boy.png", baseId: null, isDefault: false },
          ],
          selected: "girl",
        },
        {
          key: "outfit",
          label: "服裝",
          required: false,
          parts: [
            { id: "girlTee", name: "T 恤", imageUrl: "/media/images/gt.png", baseId: "girl", isDefault: true },
            { id: "girlCoat", name: "外套", imageUrl: "/media/images/gc.png", baseId: "girl", isDefault: false },
            { id: "boyTee", name: "T 恤", imageUrl: "/media/images/bt.png", baseId: "boy", isDefault: true },
            { id: "cape", name: "披風", imageUrl: "/media/images/cape.png", baseId: null, isDefault: false },
          ],
          selected: "girlCoat",
        },
        {
          key: "hair",
          label: "髮型",
          required: false,
          parts: [
            { id: "girlBob", name: "短髮", imageUrl: "/media/images/gb.png", baseId: "girl", isDefault: true },
            { id: "boyBob", name: "短髮", imageUrl: "/media/images/bb.png", baseId: "boy", isDefault: true },
          ],
          selected: "girlBob",
        },
        {
          key: "glasses",
          label: "臉部飾品",
          required: false,
          parts: [
            { id: "round", name: "圓框", imageUrl: "/media/images/round.png", baseId: null, isDefault: false },
            { id: "boySpecs", name: "方框", imageUrl: "/media/images/bs.png", baseId: "boy", isDefault: false },
          ],
          selected: "round",
        },
        { key: "foreground", label: "前景", required: false, parts: [], selected: null },
      ],
    };

    it("dresses a base worn for the first time in its defaults, the foreground staying", () => {
      expect(
        pick(
          bound,
          { base: "girl", outfit: "cape", hair: "girlBob", glasses: "round", foreground: "thumb" },
          "base",
          "boy",
        ),
      ).toEqual({ base: "boy", outfit: "boyTee", hair: "boyBob", glasses: "", foreground: "thumb" });
    });

    it("brings back the wardrobe the backend remembers, leaving out parts no longer offered", () => {
      const remembered = {
        ...bound,
        looks: [{ baseId: "boy", parts: { outfit: "cape", hair: null, glasses: "boySpecs", headwear: "gone" } }],
      };
      expect(
        pick(remembered, { base: "girl", outfit: "girlCoat", hair: "girlBob", glasses: "round" }, "base", "boy"),
      ).toEqual({ base: "boy", outfit: "cape", hair: "", glasses: "boySpecs" });
    });

    it("prefers what a base wore earlier in this visit", () => {
      const drafts = { girl: { outfit: "girlTee", hair: "", glasses: "round" } };
      expect(pick(bound, { base: "boy", outfit: "boyTee" }, "base", "girl", drafts)).toEqual({
        base: "girl",
        outfit: "girlTee",
        hair: "",
        glasses: "round",
      });
      expect(pick(bound, { base: "girl", outfit: "girlCoat" }, "base", "girl")).toEqual({
        base: "girl",
        outfit: "girlCoat",
      });
    });

    it("restores the edits of a base switched away from and back to", () => {
      render(<AvatarDressForm editor={bound} save={jest.fn()} />);
      const base = screen.getByRole("group", { name: "基本角色" });
      const outfits = screen.getByRole("group", { name: /服裝/ });
      fireEvent.click(within(outfits).getByRole("radio", { name: "披風" }));
      fireEvent.click(within(base).getByRole("radio", { name: "男" }));
      expect(within(outfits).getByRole("radio", { name: "T 恤（適用：男）" })).toBeChecked();
      fireEvent.click(within(base).getByRole("radio", { name: "女" }));
      expect(within(outfits).getByRole("radio", { name: "披風" })).toBeChecked();
    });

    it("names each outfit's base and shows only those for the chosen base", () => {
      render(<AvatarDressForm editor={bound} save={jest.fn()} />);
      const outfits = screen.getByRole("group", { name: /服裝/ });
      expect(within(outfits).getByRole("radio", { name: "外套（適用：女）" })).toBeChecked();
      expect(within(outfits).queryByRole("radio", { name: "T 恤（適用：男）" })).not.toBeInTheDocument();
      expect(within(outfits).getByRole("radio", { name: "披風" })).toBeInTheDocument();

      fireEvent.click(within(screen.getByRole("group", { name: "基本角色" })).getByRole("radio", { name: "男" }));
      expect(within(outfits).getByRole("radio", { name: "T 恤（適用：男）" })).toBeChecked();
      expect(within(outfits).queryByRole("radio", { name: "外套（適用：女）" })).not.toBeInTheDocument();
      const hair = screen.getByRole("group", { name: /髮型/ });
      expect(within(hair).getByRole("radio", { name: "短髮（適用：男）" })).toBeChecked();
      expect(within(hair).queryByRole("radio", { name: "短髮（適用：女）" })).not.toBeInTheDocument();
    });
  });

  describe("the helmet switches (spec member-avatar 換裝頁的頭盔開關)", () => {
    const look = { template: "helmet.solid", params: { shellColor: "#ff0000" } };
    const withHelmet = (helmet: MemberAvatarEditor["helmet"]): MemberAvatarEditor => ({ ...editor, helmet });

    it("disables both switches without an equipped helmet and links to the collection", () => {
      render(
        <AvatarDressForm
          editor={withHelmet({
            on: false,
            visorUp: false,
            allowed: false,
            reason: "no-helmet",
            message: "請先到收藏裝備一頂頭盔",
            look: null,
          })}
          save={jest.fn()}
        />,
      );
      const group = screen.getByRole("group", { name: "頭盔" });
      expect(within(group).getByRole("radio", { name: "不戴" })).toBeChecked();
      expect(within(group).getByRole("radio", { name: "戴在頭上" })).toBeDisabled();
      expect(within(group).getByRole("radio", { name: "抱在胸前" })).toBeDisabled();
      expect(within(group).getByRole("checkbox", { name: "掀起面罩" })).toBeDisabled();
      expect(group).toHaveAccessibleDescription(/請先到收藏裝備一頂頭盔/);
      expect(within(group).getByRole("link", { name: "前往收藏的頭盔" })).toHaveAttribute(
        "href",
        "/member?tab=cosmetics&kind=helmet#collection-items",
      );
      expect(document.querySelector('input[name="helmet.present"]')).toBeNull();
    });

    it("puts the helmet on the preview instead of the hat, and raises the visor", () => {
      const { container } = render(
        <AvatarDressForm
          editor={withHelmet({ on: false, visorUp: false, allowed: true, reason: null, message: null, look })}
          save={jest.fn()}
        />,
      );
      expect(container.querySelector('input[name="helmet.present"]')).not.toBeNull();
      expect(previewLayers(container)).toContain("headwear");
      fireEvent.click(screen.getByRole("radio", { name: "戴在頭上" }));
      expect(previewLayers(container)).not.toContain("headwear");
      fireEvent.click(screen.getByRole("checkbox", { name: "掀起面罩" }));
      expect(previewOf(editor, { base: "face", headwear: "cap" }, { mode: "head", visorUp: true }).helmet).toBeNull();
      const allowed = withHelmet({ on: true, visorUp: true, allowed: true, reason: null, message: null, look });
      const preview = previewOf(allowed, { base: "face", headwear: "cap" }, { mode: "head", visorUp: true });
      expect(preview.helmet).toEqual({ ...look, visor: "up", placement: "head" });
      expect(preview.layers.map((layer) => layer.slot)).toEqual(["base"]);
    });

    it("moves the helmet to the picked base's position at once (spec member-avatar 頭盔位置依基本角色調整)", () => {
      const worn = withHelmet({ on: true, visorUp: false, allowed: true, reason: null, message: null, look });
      const her = { id: "her", name: "女", imageUrl: "/media/images/her.png", helmetFit: { x: 25, y: 22, scale: 100 } };
      const both: MemberAvatarEditor = {
        ...worn,
        slots: worn.slots.map((slot) => (slot.key === "base" ? { ...slot, parts: [...slot.parts, her] } : slot)),
      };
      const { container } = render(<AvatarDressForm editor={both} save={jest.fn()} />);
      const helmet = () => container.querySelector("[data-avatar-preview] [data-avatar-helmet]") as HTMLElement;
      expect(helmet().style.translate).toBe("");
      fireEvent.click(screen.getByRole("radio", { name: "女" }));
      expect(helmet().style.translate).toBe("2.4414% 2.1484%");
    });

    it("holds the helmet at the chest: visor down and disabled, the hat stays (spec member-avatar 換裝頁的頭盔開關)", () => {
      const { container } = render(
        <AvatarDressForm
          editor={withHelmet({ on: true, held: true, visorUp: true, allowed: true, reason: null, message: null, look })}
          save={jest.fn()}
        />,
      );
      expect(screen.getByRole("radio", { name: "抱在胸前" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "掀起面罩" })).toBeDisabled();
      expect(previewLayers(container)).toContain("headwear");
      const allowed = withHelmet({ on: true, visorUp: true, allowed: true, reason: null, message: null, look });
      const preview = previewOf(allowed, { base: "face", headwear: "cap" }, { mode: "chest", visorUp: true });
      expect(preview.helmet).toEqual({ ...look, visor: "down", placement: "chest" });
      expect(preview.layers.map((layer) => layer.slot)).toEqual(["base", "headwear"]);
      fireEvent.click(screen.getByRole("radio", { name: "不戴" }));
      expect(screen.getByRole("checkbox", { name: "掀起面罩" })).toBeEnabled();
    });

    it("shows the backend's refusal under the switches", async () => {
      const save = jest.fn().mockResolvedValue({
        ok: false,
        message: "這款頭盔還沒有頭像版本",
        fields: { helmetOn: "這款頭盔還沒有頭像版本" },
        values: { "part.base": "face", "helmet.present": "1", "helmet.mode": "head", "helmet.visorUp": "" },
      });
      render(
        <AvatarDressForm
          editor={withHelmet({ on: false, visorUp: false, allowed: true, reason: null, message: null, look })}
          save={save}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "儲存頭像" }));
      await screen.findAllByText("這款頭盔還沒有頭像版本");
      const group = screen.getByRole("group", { name: "頭盔" });
      expect(within(group).getByText("這款頭盔還沒有頭像版本")).toBeInTheDocument();
      expect(within(group).getByRole("radio", { name: "戴在頭上" })).toBeChecked();
    });
  });
});
