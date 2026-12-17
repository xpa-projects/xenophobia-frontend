import type { ChatAdminView } from "@/types/race-event";

/**
 * A chat admin's part of the event page (spec race-server-chat): this start's password and the drivers' slot
 * numbers (or why there are none), then how to use the commands. Everything, the wording included, is the
 * backend's; it sends this only to the host and the members who may log in.
 */
export function ChatAdminGuide({ chat }: { chat: ChatAdminView }) {
  return (
    <div className="flex max-w-3xl flex-col gap-4 text-body" data-chat-admin>
      {chat.password ? (
        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[8rem_1fr]">
          <dt className="text-ink-muted">聊天室密碼</dt>
          <dd className="font-mono">{chat.password}</dd>
          <dt className="text-ink-muted">格位號碼</dt>
          <dd>
            {chat.slots ? (
              <ul className="flex flex-wrap gap-x-6 gap-y-1" aria-label="格位號碼">
                {chat.slots.map((slot) => (
                  <li key={slot.slot}>
                    <span className="font-mono">{slot.slot}</span>：{slot.nickname}
                  </li>
                ))}
              </ul>
            ) : (
              chat.slotsNote
            )}
          </dd>
        </dl>
      ) : (
        chat.note && (
          <p role="note" className="text-ink-secondary">
            {chat.note}
          </p>
        )
      )}
      <p className="text-ink-secondary">在遊戲聊天輸入下面的指令，可以在比賽中操作判罰外掛：</p>
      <dl className="flex flex-col gap-3">
        {chat.guide.commands.map((item) => (
          <div key={item.command}>
            <dt className="font-mono [overflow-wrap:anywhere] text-ink">{item.command}</dt>
            <dd className="text-caption text-ink-secondary">{item.description}</dd>
          </div>
        ))}
      </dl>
      <ul className="list-disc pl-5 text-caption text-ink-secondary">
        {chat.guide.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
