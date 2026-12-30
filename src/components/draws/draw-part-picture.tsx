import { AvatarImage } from "@/components/avatar/avatar-image";
import { type AvatarCanvas, type AvatarLayer, FACE_SLOTS } from "@/types/avatar";

/** A part drawn over its base (face parts as the face square), like the shop's cards; decorative. */
export function DrawPartPicture({
  part,
  canvas,
  className,
}: {
  part: { slot: string; imageUrl: string; picture?: AvatarLayer[]; backdrop?: string | null };
  canvas: AvatarCanvas;
  className?: string;
}) {
  const layers = part.picture ?? [
    ...(part.backdrop ? [{ slot: "backdrop", imageUrl: part.backdrop }] : []),
    { slot: part.slot, imageUrl: part.imageUrl },
  ];
  return (
    <AvatarImage avatar={{ canvas, layers }} crop={FACE_SLOTS.has(part.slot) ? "face" : "full"} className={className} />
  );
}
