import { render } from "@testing-library/react";
import { BubbleStage } from "./bubble-stage";

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn() }) }));

it("draws the bath behind the bubbles, unseen by assistive tech and by the keyboard", () => {
  const { container } = render(
    <BubbleStage label="留言" bubbles={[]} units={{}} page={1} pages={1} nextHref="/wall" focusId={null} />,
  );
  const bath = container.querySelector(".bath");
  expect(bath).toHaveAttribute("aria-hidden", "true");
  expect(bath).toHaveTextContent("");
  expect(bath?.querySelector("a, button, [tabindex]")).toBeNull();
  expect(bath?.nextElementSibling).toHaveAccessibleName("留言");
});
