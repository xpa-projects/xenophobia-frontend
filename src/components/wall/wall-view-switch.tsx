import { Circle, List } from "lucide-react";
import { TextLink } from "@/components/brand/text-link";
import { cn } from "@/lib/utils";
import type { WallView } from "@/utils/wall";

const VIEWS = [
  { view: "bubbles", label: "泡泡", icon: Circle },
  { view: "list", label: "清單", icon: List },
] as const;

/** 泡泡 or 清單, as links; the page keeps everything else in the address. */
export function WallViewSwitch({ view: current, hrefOf }: { view: WallView; hrefOf: (view: WallView) => string }) {
  return (
    <nav aria-label="檢視方式" className="flex flex-wrap gap-x-6 gap-y-2">
      {VIEWS.map(({ view, label, icon }) => (
        <TextLink
          key={view}
          href={hrefOf(view)}
          current={view === current}
          icon={icon}
          className={cn("text-caption", view === current ? "text-ink" : "text-ink-secondary hover:text-ink")}
        >
          {label}
        </TextLink>
      ))}
    </nav>
  );
}
