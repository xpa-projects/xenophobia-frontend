import type { RaceLiveLine, RaceLiveView } from "@/types/race-event";
import { lapTime } from "@/utils/race-event";

type SessionType = NonNullable<RaceLiveView["session"]>["type"];

/** At most this many events in one sentence; the rest are counted. */
export const ANNOUNCE_MAX = 3;

const keyOf = (line: RaceLiveLine) => line.lineKey ?? `${line.name}|${line.carName}`;

/**
 * The one sentence a screen reader hears after an update of the live standings (spec race-live-timing
 * 即時排行的穩定身分與朗讀), or null when nothing important changed. Lines are matched by `lineKey`, so a driver
 * who moved is the same driver. Only consecutive shown states are compared, so nothing is said twice.
 */
export function announceChanges(
  prev: RaceLiveLine[] | null | undefined,
  next: RaceLiveLine[] | null | undefined,
  prevType: SessionType | null | undefined,
  nextType: SessionType | null | undefined,
): string | null {
  if (!prev?.length || !next?.length || !prevType || prevType !== nextType) return null;
  const before = new Map(prev.map((line) => [keyOf(line), line]));
  const events: string[] = [];

  if (nextType === "RACE") {
    const leader = next[0];
    const oldLeader = prev[0];
    const leaderChanged = keyOf(leader) !== keyOf(oldLeader) && before.has(keyOf(leader));
    if (leaderChanged) events.push(`${leader.name} 取得領先`);
    for (const line of next) {
      const old = before.get(keyOf(line));
      if (!old) continue;
      if (line.status === "finished" && old.status !== "finished") events.push(`${line.name} 完賽`);
      else if (line.status === "disconnected" && old.status !== "disconnected") events.push(`${line.name} 斷線`);
      else if (line.position <= 3 && line.position < old.position && !(leaderChanged && line === leader)) {
        events.push(`${line.name} 上升到第 ${line.position} 名`);
      }
    }
  } else {
    // Practice and qualifying: only a new holder of the best clean lap.
    const holder = next.find((line) => line.fastest);
    const oldHolder = prev.find((line) => line.fastest);
    if (holder && holder.bestLapMs !== null && (!oldHolder || keyOf(oldHolder) !== keyOf(holder))) {
      events.push(`${holder.name} 跑出全場最快圈 ${lapTime(holder.bestLapMs)}`);
    }
  }

  if (events.length === 0) return null;
  const shown = events.slice(0, ANNOUNCE_MAX).join("、");
  return events.length > ANNOUNCE_MAX ? `${shown}等 ${events.length - ANNOUNCE_MAX} 件變動` : shown;
}
