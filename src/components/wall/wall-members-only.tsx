import { CtaLink } from "@/components/brand/cta-link";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";

/** What a visitor sees on every wall page: what this is and a way in, never a message, a name or a count. */
export function WallMembersOnly() {
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader
          eyebrow="WALL / MEMBERS"
          title="塗鴉牆"
          description="會員專屬：留下一句話、許個願望，或回覆別人。登入會員後即可查看。"
          actions={<CtaLink href="/member/login" label="會員登入" />}
        />
      </Section>
    </main>
  );
}
