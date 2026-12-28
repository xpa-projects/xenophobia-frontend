import { Container } from "@/components/brand/container";
import { Eyebrow } from "@/components/brand/eyebrow";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";

/** Rendered with HTTP 404 for an unknown pool, and for one that ended while its page was open. */
export default function DrawPoolNotFound() {
  return (
    <main id="main" className="py-section-loose">
      <Container className="flex flex-col items-start gap-6">
        <Eyebrow>DRAWS / 404</Eyebrow>
        <Heading level={1}>獎池沒有開放</Heading>
        <p className="text-lead text-ink-secondary">
          這個獎池已經結束，或目前沒有開放。結束後不會扣點，已抽到的部件都還在。
        </p>
        <TextLink href="/shop/draws" className="text-body text-ink">
          <span aria-hidden="true">←</span> 看開放中的獎池
        </TextLink>
      </Container>
    </main>
  );
}
