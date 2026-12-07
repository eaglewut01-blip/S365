import type { SiteContent } from "@/lib/site-content";
import { Container, SectionHeader } from "./primitives";
import { ToolCards } from "./pages/ToolPages";

export function ToolsTeaser({ content }: { content: SiteContent }) {
  const { ui, locale } = content;
  return (
    <section id="tools" className="scroll-mt-20 py-16 md:py-24">
      <Container>
        <SectionHeader eyebrow={ui.toolsEyebrow} title={ui.toolsTitle}>
          {ui.toolsDesc}
        </SectionHeader>
        <div className="mt-9">
          <ToolCards locale={locale} readyOnly />
        </div>
      </Container>
    </section>
  );
}
