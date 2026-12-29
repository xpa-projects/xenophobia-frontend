import { Container } from "@/components/brand/container";
import { Eyebrow } from "@/components/brand/eyebrow";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";

/** Rendered with HTTP 404 for an unknown message or one an admin removed. */
export default function WallPostNotFound() {
  return (
    <main id="main" className="py-section-loose">
      <Container className="flex flex-col items-start gap-6">
        <Eyebrow>WALL / 404</Eyebrow>
        <Heading level={1}>找不到這則留言</Heading>
        <p className="text-lead text-ink-secondary">它可能已經被管理員刪除。</p>
        <TextLink href="/wall" className="text-body text-ink">
          <span aria-hidden="true">←</span> 塗鴉牆
        </TextLink>
      </Container>
    </main>
  );
}
