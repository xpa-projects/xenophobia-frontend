import { Container } from "@/components/brand/container";
import { Eyebrow } from "@/components/brand/eyebrow";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";

/** Rendered with HTTP 404 for an unknown pool and for one the admins switched off. */
export default function DrawPoolNotFound() {
  return (
    <main id="main" className="py-section-loose">
      <Container className="flex flex-col items-start gap-6">
        <Eyebrow>SUPPLY / 404</Eyebrow>
        <Heading level={1}>找不到這個獎池</Heading>
        <p className="text-lead text-ink-secondary">這個獎池不存在，或目前沒有公開。已抽到的部件都還在。</p>
        <TextLink href="/shop/draws" className="text-body text-ink">
          <span aria-hidden="true">←</span> 外觀補給
        </TextLink>
      </Container>
    </main>
  );
}
