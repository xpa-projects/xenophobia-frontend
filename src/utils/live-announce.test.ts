import type { RaceLiveLine } from "@/types/race-event";
import { announceChanges } from "./live-announce";

const line = (name: string, position: number, over: Partial<RaceLiveLine> = {}): RaceLiveLine => ({
  lineKey: `k-${name}`,
  member: true,
  memberTitle: null,
  frame: null,
  helmet: null,
  helmetName: null,
  position,
  name,
  carName: "MX-5",
  skinName: null,
  laps: 8,
  gap: "—",
  lastLapMs: null,
  lastLapCut: false,
  bestLapMs: null,
  fastest: false,
  status: "running",
  ...over,
});

describe("announceChanges (spec race-live-timing 即時排行的穩定身分與朗讀)", () => {
  const order = (...names: string[]) => names.map((name, index) => line(name, index + 1));

  it("says a new leader once, not also that they moved up", () => {
    expect(announceChanges(order("AKIRA", "Rei", "Nova"), order("Rei", "AKIRA", "Nova"), "RACE", "RACE")).toBe(
      "Rei 取得領先",
    );
  });

  it("says a gain into or within the top three, not below it", () => {
    expect(announceChanges(order("A", "B", "C", "D"), order("A", "B", "D", "C"), "RACE", "RACE")).toBe(
      "D 上升到第 3 名",
    );
    expect(announceChanges(order("A", "B", "C", "D", "E"), order("A", "B", "C", "E", "D"), "RACE", "RACE")).toBeNull();
  });

  it("says finishes and disconnects", () => {
    const prev = order("A", "B", "C");
    const next = [line("A", 1, { status: "finished" }), line("B", 2, { status: "disconnected" }), line("C", 3)];
    expect(announceChanges(prev, next, "RACE", "RACE")).toBe("A 完賽、B 斷線");
  });

  it("lists at most three and counts the rest", () => {
    const prev = order("A", "B", "C", "D", "E");
    const next = prev.map((l) => ({ ...l, status: "finished" as const }));
    expect(announceChanges(prev, next, "RACE", "RACE")).toBe("A 完賽、B 完賽、C 完賽等 2 件變動");
  });

  it("follows drivers by lineKey, not by name", () => {
    const prev = [line("非會員車手", 1, { lineKey: "x" }), line("非會員車手", 2, { lineKey: "y" })];
    const next = [line("非會員車手", 1, { lineKey: "y" }), line("非會員車手", 2, { lineKey: "x" })];
    expect(announceChanges(prev, next, "RACE", "RACE")).toBe("非會員車手 取得領先");
  });

  it("says nothing when only times changed, on the first view or when the session changed", () => {
    const prev = order("A", "B");
    const next = [line("A", 1, { gap: "領先", lastLapMs: 1 }), line("B", 2, { gap: "+1.2" })];
    expect(announceChanges(prev, next, "RACE", "RACE")).toBeNull();
    expect(announceChanges(null, next, null, "RACE")).toBeNull();
    expect(announceChanges(order("B", "A"), next, "QUALIFY", "RACE")).toBeNull();
  });

  it("says a new holder of the best lap in practice and qualifying", () => {
    const prev = [line("A", 1, { fastest: true, bestLapMs: 139_000 }), line("B", 2, { bestLapMs: 139_500 })];
    const next = [line("B", 1, { fastest: true, bestLapMs: 138_402 }), line("A", 2, { bestLapMs: 139_000 })];
    expect(announceChanges(prev, next, "QUALIFY", "QUALIFY")).toBe("B 跑出全場最快圈 2:18.402");
    expect(announceChanges(next, next, "QUALIFY", "QUALIFY")).toBeNull();
  });
});
