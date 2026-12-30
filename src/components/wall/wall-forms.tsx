"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Star } from "lucide-react";
import { ConfirmDialog, CONFIRM_TRIGGER_CLASSES } from "@/components/brand/confirm-dialog";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { cn } from "@/lib/utils";
import type { MemberActionState } from "@/types/member";
import type { WallKind } from "@/types/wall";
import { WALL_KIND_LABELS, WALL_POST_MAX, WALL_REPLY_MAX } from "@/utils/wall";

type FormAction = (state: MemberActionState, form: FormData) => Promise<MemberActionState>;

const KIND_HINTS: Record<WallKind, string> = {
  chat: "想說什麼就說什麼",
  wish: "希望網站或社群做的事，管理員可以採納",
};

/** 許願 has the same star on the bubbles and the list. */
const KINDS = [
  { kind: "chat", icon: MessageCircle },
  { kind: "wish", icon: Star },
] as const;

function TextArea({
  id,
  label,
  max,
  rows,
  state,
}: {
  id: string;
  label: string;
  max: number;
  rows: number;
  state: MemberActionState;
}) {
  const error = state.fields?.text;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-body text-ink">
        {label}
      </label>
      <textarea
        id={id}
        name="text"
        required
        maxLength={max}
        rows={rows}
        defaultValue={state.values?.text}
        aria-invalid={error ? true : undefined}
        aria-describedby={[`${id}-hint`, error ? `${id}-error` : null].filter(Boolean).join(" ")}
        className={cn(
          "w-full rounded-sm border border-line-strong bg-surface px-3 py-2.5 text-body text-ink",
          "focus-visible:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          "aria-invalid:border-destructive disabled:opacity-60",
        )}
      />
      <p id={`${id}-hint`} data-text-limit="" className="text-caption text-ink-muted">
        最多 {max} 字。
      </p>
      {error && (
        <p id={`${id}-error`} className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function AnonymousField({ id, state }: { id: string; state: MemberActionState }) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        name="anonymous"
        type="checkbox"
        defaultChecked={state.values?.anonymous === "on"}
        aria-describedby={`${id}-hint`}
        className="mt-1 size-4 shrink-0 accent-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-body text-ink">
          匿名
        </label>
        <p id={`${id}-hint`} className="text-caption text-ink-muted">
          管理員看得到你是誰；被採納得到的點數會計入傳奇榜
        </p>
      </div>
    </div>
  );
}

/** The submit button with what the member must know before pressing it. */
function SendRow({
  pending,
  left,
  unit,
  children,
}: {
  pending: boolean;
  left: number;
  unit: string;
  children: string;
}) {
  return (
    <div className="send-row flex flex-wrap items-center gap-x-4 gap-y-2">
      <SubmitButton pending={pending} className="disabled:cursor-not-allowed">
        {children}
      </SubmitButton>
      <p className="text-caption text-ink-secondary">
        送出後不能修改或刪除。今天還能發表 {left} 則{unit}。
      </p>
    </div>
  );
}

function BlockedNote({ reason }: { reason: string }) {
  return (
    <p role="note" className="border-l-2 border-line-strong pl-3 text-body text-ink-secondary">
      {reason}
    </p>
  );
}

const blockedBy = (reason: string | null, left: number, unit: string) =>
  reason ?? (left > 0 ? null : `今天的${unit}次數已用完，明天可以再發。`);

/**
 * 留言 (spec member-wall 「發表留言」). A refused message keeps its text; paused, without the permission or out
 * of messages for today, the fields are disabled and the reason is said.
 */
export function WallPostForm({ post, left, blocked }: { post: FormAction; left: number; blocked: string | null }) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(post, {});
  const reason = blockedBy(blocked, left, "留言");
  const chosen = state.values?.kind ?? "chat";
  return (
    <form action={action} aria-label="發表留言" className="flex flex-col gap-4">
      {reason && <BlockedNote reason={reason} />}
      <fieldset disabled={reason !== null} className="flex min-w-0 flex-col gap-4">
        <fieldset className="note-kinds min-w-0">
          <legend className="sr-only">分類</legend>
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map(({ kind, icon: Icon }) => (
              <label key={kind} className="note-kind">
                <input
                  type="radio"
                  name="kind"
                  value={kind}
                  defaultChecked={chosen === kind}
                  aria-describedby={`wall-kind-${kind}`}
                  className="sr-only"
                />
                <Icon aria-hidden="true" className="size-4" />
                {WALL_KIND_LABELS[kind]}
              </label>
            ))}
          </div>
          {KINDS.map(({ kind }) => (
            <p key={kind} id={`wall-kind-${kind}`} data-kind-hint={kind} className="mt-2 text-caption text-ink-muted">
              {KIND_HINTS[kind]}
            </p>
          ))}
        </fieldset>
        <TextArea id="wall-text" label="留言" max={WALL_POST_MAX} rows={4} state={state} />
        <AnonymousField id="wall-anonymous" state={state} />
        <SendRow pending={pending} left={left} unit="留言">
          留言
        </SendRow>
      </fieldset>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * 回覆 (spec member-wall 「回覆留言」). `quote` is the reply chosen through `?quote=`, shown above the text by
 * the server; once a quoting reply is in, the address drops it so the next one does not quote too.
 */
export function WallReplyForm({
  reply,
  left,
  blocked,
  quoteReplyId,
  threadHref,
  children,
}: {
  reply: FormAction;
  left: number;
  blocked: string | null;
  quoteReplyId: string | null;
  threadHref: string;
  /** The quoted reply. */
  children?: ReactNode;
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(reply, {});
  const router = useRouter();
  const answered = useRef(state);
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    if (state.ok && quoteReplyId) router.replace(threadHref, { scroll: false });
  }, [state, quoteReplyId, threadHref, router]);
  const reason = blockedBy(blocked, left, "回覆");
  const quoteError = state.fields?.quoteReplyId;
  return (
    <form action={action} aria-label="回覆留言" className="flex flex-col gap-4">
      {reason && <BlockedNote reason={reason} />}
      <fieldset disabled={reason !== null} className="flex min-w-0 flex-col gap-4">
        {quoteReplyId && <input type="hidden" name="quoteReplyId" value={quoteReplyId} />}
        {children}
        {quoteError && <p className="text-caption text-destructive">{quoteError}</p>}
        <TextArea id="wall-reply-text" label="回覆" max={WALL_REPLY_MAX} rows={4} state={state} />
        <AnonymousField id="wall-reply-anonymous" state={state} />
        <SendRow pending={pending} left={left} unit="回覆">
          送出回覆
        </SendRow>
      </fieldset>
      <FormMessage state={state} />
    </form>
  );
}

/** 公開暱稱 on one's own adopted anonymous wish, confirmed first because it cannot be taken back. */
export function RevealForm({ reveal, canReveal }: { reveal: () => Promise<MemberActionState>; canReveal: boolean }) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(reveal, {});
  return (
    <div className="flex flex-col items-start gap-2">
      {canReveal && (
        <>
          <button type="button" popoverTarget="wall-reveal" className={CONFIRM_TRIGGER_CLASSES}>
            公開我的暱稱
          </button>
          <ConfirmDialog
            id="wall-reveal"
            title="公開暱稱"
            confirm={
              <form action={action}>
                <SubmitButton pending={pending} className="px-4 py-2">
                  確認公開
                </SubmitButton>
              </form>
            }
          >
            <p>這則許願的作者會改成顯示你的暱稱，所有會員都看得到，而且不能再改回匿名。</p>
            <p>你在這一串裡標示「原 PO」的回覆，也會因此被認出是你。</p>
          </ConfirmDialog>
        </>
      )}
      <FormMessage state={state} />
    </div>
  );
}
