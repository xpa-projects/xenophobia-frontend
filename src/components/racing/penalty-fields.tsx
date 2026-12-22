import { CheckboxField } from "@/components/member/form-controls";
import type { PenaltyItem } from "@/types/race-profile";

/** What an item does and needs, from the backend's facts (spec race-profiles「設定檔表單的判罰區」). */
function itemNote(item: PenaltyItem): string {
  return [
    item.kicks ? "允許踢人時會踢出伺服器，否則是進站通過" : null,
    item.needsTrackBoundary ? "伺服器要有這條賽道的賽道邊界資料" : null,
    item.hint,
  ]
    .filter(Boolean)
    .join("；");
}

/** The profile form's 判罰 group: every item its own box (off by default), then kicking, the pile-up and money. */
export function PenaltyFields({
  items,
  notes,
  checked,
  error,
}: {
  items: PenaltyItem[];
  /** Boundary reminders for the chosen track (boundaryNotes()). */
  notes: string[];
  checked: (name: string) => boolean;
  /** The backend's error on an item. */
  error?: string;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      )}
      <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2" aria-label="判罰項目">
        {items.map((item) => {
          const note = itemNote(item);
          return (
            <li key={item.code}>
              <CheckboxField
                id={`profile-penalty-${item.code}`}
                name={`penalties.item.${item.code}`}
                defaultChecked={checked(`penalties.item.${item.code}`)}
              >
                {item.label}
                {note && <span className="block text-caption text-ink-muted">{note}</span>}
              </CheckboxField>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="empty:hidden">
        {notes.length > 0 && <BoundaryNotes notes={notes} />}
      </div>
      <div className="flex flex-col gap-4 border-t border-line-subtle pt-6">
        <CheckboxField id="profile-kick" name="penalties.kick" defaultChecked={checked("penalties.kick")}>
          允許踢人
          <span className="block text-caption text-ink-muted">
            沒有完成進站通過的車手會被踢出伺服器；被踢的車手這次開服期間不能再進場，管理員也無法解除
          </span>
        </CheckboxField>
        <CheckboxField
          id="profile-mass-accident"
          name="penalties.massAccidentVsc"
          defaultChecked={checked("penalties.massAccidentVsc")}
        >
          多車事故時自動出虛擬安全車
          <span className="block text-caption text-ink-muted">60 秒，只會出現在遊戲的聊天訊息</span>
        </CheckboxField>
        <CheckboxField id="profile-money" name="penalties.money" defaultChecked={checked("penalties.money")}>
          開啟判罰外掛的金錢系統
        </CheckboxField>
      </div>
    </>
  );
}

/** What the chosen track's missing boundary data means (spec race-profiles「設定檔的邊界資料提醒」); never blocks. */
export function BoundaryNotes({ notes }: { notes: string[] }) {
  return (
    <div role="note" className="border-l-2 border-warning pl-3 text-body text-ink" data-boundary-notes>
      {notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
    </div>
  );
}
