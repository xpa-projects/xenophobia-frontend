import type { ReactNode } from "react";
import { CopyButton } from "@/components/brand/copy-button";
import type { ChatAdminView, ChatCommand } from "@/types/race-event";
import { filledCommand } from "@/utils/race-event";

/**
 * A chat admin's part of the event page (spec race-server-chat). While the server runs it is laid out for use:
 * the sign-in command, one row per driver with the commands for that slot, then those for everyone, each ready to
 * copy; the whole list is folded below. Without a password it is the list to read beforehand. The commands, their
 * wording and the slots are the backend's, sent only to the host and the members who may log in.
 */
export function ChatAdminGuide({ chat, headingLevel = 4 }: { chat: ChatAdminView; headingLevel?: 3 | 4 }) {
  const { commands, notes } = chat.guide;
  const noteList = (
    <ul className="list-disc pl-5 text-caption text-ink-secondary">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
  if (!chat.password) {
    return (
      <div className="flex max-w-3xl flex-col gap-4 text-body" data-chat-admin>
        {chat.note && (
          <p role="note" className="text-ink-secondary">
            {chat.note}
          </p>
        )}
        <p className="text-ink-secondary">在遊戲聊天輸入下面的指令，可以在比賽中操作判罰外掛：</p>
        <CommandList commands={commands} />
        {noteList}
      </div>
    );
  }
  const { password, slots } = chat;
  const of = (target: ChatCommand["target"]) => commands.filter((command) => command.target === target);
  return (
    <div className="flex flex-col gap-6 text-body" data-chat-admin>
      <p className="text-ink-secondary">點按鈕複製指令，再貼到遊戲聊天送出。</p>
      <Block level={headingLevel} title="先登入">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p>
            聊天室密碼 <span className="font-mono [overflow-wrap:anywhere] text-ink">{password}</span>
          </p>
          {of("login").map((command) => (
            <CopyButton
              key={command.command}
              value={filledCommand(command, { password })}
              label={`複製${command.label}`}
            />
          ))}
        </div>
      </Block>
      <Block level={headingLevel} title="車手">
        {slots ? (
          <ul aria-label="格位號碼" className="border-t border-line-subtle">
            {slots.map(({ slot, nickname }) => (
              <li
                key={slot}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-subtle py-2"
                data-slot-row
              >
                <span className="min-w-40 flex-1 [overflow-wrap:anywhere]">
                  <span className="inline-block min-w-8 font-mono text-lead text-ink">{slot}</span>
                  <span className="sr-only">：</span>
                  {nickname}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {of("driver").map((command) => (
                    <CopyButton
                      key={command.command}
                      value={filledCommand(command, { slot })}
                      label={`複製${command.label}`}
                      context={nickname}
                    />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-secondary">{chat.slotsNote}</p>
        )}
      </Block>
      {/* Fixed slots mean a race; the safety car works only there. */}
      {slots && (
        <Block level={headingLevel} title="全場">
          <ul className="flex flex-col gap-3">
            {of("everyone").map((command) => (
              <li key={command.command} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <CopyButton value={command.command} label={`複製${command.label}`} />
                <span className="text-caption text-ink-secondary">{command.description}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {noteList}
      {/* Open when there are no slots to fill in: the drivers' commands are only here then. */}
      <details open={!slots} className="border-t border-line-subtle pt-4">
        <summary className="cursor-pointer text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          所有指令
        </summary>
        <div className="mt-4">
          <CommandList commands={commands} />
        </div>
      </details>
    </div>
  );
}

function Block({ level, title, children }: { level: 3 | 4; title: string; children: ReactNode }) {
  const Title = level === 3 ? "h3" : "h4";
  return (
    <div className="flex flex-col gap-3">
      <Title className="text-caption text-ink-muted">{title}</Title>
      {children}
    </div>
  );
}

function CommandList({ commands }: { commands: ChatCommand[] }) {
  return (
    <dl className="flex flex-col gap-3">
      {commands.map((item) => (
        <div key={item.command}>
          <dt className="font-mono [overflow-wrap:anywhere] text-ink">{item.command}</dt>
          <dd className="text-caption text-ink-secondary">{item.description}</dd>
        </div>
      ))}
    </dl>
  );
}
