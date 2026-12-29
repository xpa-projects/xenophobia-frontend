/** Names of the backend's ledger kinds; an unknown kind (added later) shows its code. */
const POINT_KIND_LABELS: Record<string, string> = {
  checkin: "每日簽到",
  streak_bonus: "連續簽到獎勵",
  ice_create: "建立冰炫風",
  ice_redeem_paid: "兌換冰炫風付出",
  ice_redeem_received: "兌換冰炫風收到",
  manual_grant: "管理員補發",
  admin_grant: "管理員發放",
  party_attend: "派對到場",
  sub_party_attend: "子派對到場",
  attendance_revoked: "取消到場",
  scrim_play: "參加內戰",
  race_play: "賽車出賽",
  video_accepted: "投稿影片入選",
  quest_reward: "新手任務",
  cosmetic_purchase: "購買外觀",
  cosmetic_palette: "購買配色",
  ice_delete_refund: "刪除冰炫風退回",
  video_report_reward: "檢舉影片成立",
  point_campaign: "限時領點",
  avatar_part: "購買頭像部件",
  avatar_draw: "頭像抽獎",
  wall_adopted: "塗鴉牆採納",
};

export function pointKindLabel(kind: string): string {
  return POINT_KIND_LABELS[kind] ?? kind;
}

/** A ledger row's name: the kind, plus what it was for when the backend says (「購買外觀・聖誕杯」). */
export function pointEntryLabel(entry: { kind: string; detail?: string | null }): string {
  const label = pointKindLabel(entry.kind);
  return entry.detail ? `${label}・${entry.detail}` : label;
}

/** A ledger amount with its sign: +1, −3. */
export function formatPointAmount(amount: number): string {
  return amount > 0 ? `+${amount}` : `−${Math.abs(amount)}`;
}
