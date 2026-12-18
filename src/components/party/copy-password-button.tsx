import { CopyButton } from "@/components/brand/copy-button";

/**
 * Copies the password, which is never written on the page (spec party-attendee-note 派對頁的活動訊息區塊):
 * only when the browser refuses the clipboard is it shown, to be selected by hand.
 */
export function CopyPasswordButton({ password }: { password: string }) {
  return <CopyButton value={password} label="複製密碼" />;
}
