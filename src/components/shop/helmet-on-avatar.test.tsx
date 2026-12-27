import { render } from "@testing-library/react";
import { HelmetOnAvatar } from "./helmet-on-avatar";

const look = {
  template: "helmet.solid",
  params: { lineColor: "#ffffff", shellColor: "#ff0000", visorColor: "#222222" },
  imageUrl: null,
};

it("puts the helmet at the position of the shopper's base (spec member-avatar 頭盔位置依基本角色調整)", () => {
  const { container } = render(
    <HelmetOnAvatar
      name="紅線"
      look={look}
      wearer={{
        canvas: { size: 1024, face: { x: 256, y: 192, size: 448 } },
        layers: [{ slot: "base", imageUrl: "/media/images/her.png" }],
        helmet: null,
        helmetFit: { x: 25, y: 22, scale: 100 },
      }}
    />,
  );
  const helmet = container.querySelector("[data-helmet-on-avatar] [data-avatar-helmet]") as HTMLElement;
  expect(helmet.style.translate).toBe("2.4414% 2.1484%");
});
