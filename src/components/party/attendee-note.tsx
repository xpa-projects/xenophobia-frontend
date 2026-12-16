import { Lock } from "lucide-react";
import { MetaLabel } from "@/components/brand/meta-label";
import { PlainText } from "@/components/brand/plain-text";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import type { AttendeeNote as AttendeeNoteData } from "@/types/member";
import { CopyPasswordButton } from "./copy-password-button";

/**
 * 活動訊息 (spec party-attendee-note): what the admins leave for the members who attended, e.g. a
 * photo album. The backend decides who gets the content; here a locked one is only a hint.
 */
export function AttendeeNote({ note }: { note: AttendeeNoteData }) {
  return (
    <section
      id="attendee-note"
      aria-labelledby="attendee-note-title"
      className="flex scroll-mt-24 flex-col gap-4 border-t border-line pt-4"
    >
      <Heading level={2} size={3} id="attendee-note-title">
        活動訊息
      </Heading>
      {note.locked ? (
        <p className="flex items-start gap-2 text-body text-ink-secondary">
          <Lock aria-hidden="true" className="mt-1 size-4 shrink-0" />
          到場的會員可以查看活動訊息。
        </p>
      ) : (
        <>
          {note.message && <PlainText text={note.message} className="[overflow-wrap:anywhere] [&_h3]:text-lead" />}
          {(note.linkUrl || note.password) && (
            <dl className="flex flex-col gap-4">
              {note.linkUrl && (
                <div className="flex flex-col gap-1">
                  <dt>
                    <MetaLabel>連結</MetaLabel>
                  </dt>
                  <dd className="text-body text-ink">
                    <TextLink href={note.linkUrl} className="[overflow-wrap:anywhere]">
                      {note.linkUrl}
                    </TextLink>
                  </dd>
                </div>
              )}
              {note.password && (
                <div className="flex flex-col gap-1">
                  <dt>
                    <MetaLabel>密碼</MetaLabel>
                  </dt>
                  <dd className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <CopyPasswordButton password={note.password} />
                    <noscript>
                      <span className="text-body text-ink-secondary">開啟 JavaScript 才能複製密碼。</span>
                    </noscript>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
