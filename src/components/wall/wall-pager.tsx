import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";

/** 上一頁／下一頁 as links; nothing for a single page. */
export function WallPager({
  label,
  page,
  total,
  pageSize,
  hrefOf,
}: {
  label: string;
  page: number;
  total: number;
  pageSize: number;
  hrefOf: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  return (
    <nav aria-label={label} className="mt-8 flex items-center justify-between gap-4 text-body">
      {page > 1 ? <TextLink href={hrefOf(Math.min(page - 1, pages))}>上一頁</TextLink> : <span />}
      <MetaLabel>
        {page} / {pages}
      </MetaLabel>
      {page < pages ? <TextLink href={hrefOf(page + 1)}>下一頁</TextLink> : <span />}
    </nav>
  );
}
