import { splitLead } from "./inline-mention";

describe("splitLead", () => {
  it("keeps the name before the first space", () => {
    expect(splitLead("阿明 想加你為好友")).toEqual(["阿明", " 想加你為好友"]);
  });

  it("takes one character when there is no early space", () => {
    expect(splitLead("阿明建立了冰炫風")).toEqual(["阿", "明建立了冰炫風"]);
    expect(splitLead("")).toEqual(["", ""]);
  });
});
