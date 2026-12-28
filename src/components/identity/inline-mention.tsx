import { FaceThumb } from "@/components/identity/face-thumb";
import { splitLead } from "@/utils/inline-mention";

/** The XS face size (spec player-identity-display 身分單元的密度). */
export const INLINE_FACE_SIZE = 20;

/**
 * A sentence led by a member's 20px face (XS): decorative and never a button, so assistive tech reads
 * only the sentence. The face and the sentence's first words never break apart. `faceUrl` null = the
 * person outline (a member who left).
 */
export function InlineMention({
  faceUrl,
  text,
  name,
}: {
  faceUrl: string | null;
  text: string;
  /** The mentioned name when the sentence starts with it (kept whole even with spaces in it). */
  name?: string;
}) {
  const [lead, rest] = name && text.startsWith(name) ? [name, text.slice(name.length)] : splitLead(text);
  return (
    <>
      <span className="whitespace-nowrap" data-inline-mention>
        <FaceThumb src={faceUrl} size={INLINE_FACE_SIZE} className="mr-1.5 inline-block size-5 align-[-0.3em]" />
        {lead}
      </span>
      {rest}
    </>
  );
}
