import { PageIntro, PageShell } from "@/components/Hero";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <PageIntro title="Page not found" description="This page doesn't exist, or the tool isn't available yet.">
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="primary" size="lg">
            Go to the converter
          </ButtonLink>
          <ButtonLink href="/tools" size="lg">
            Browse all tools
          </ButtonLink>
        </div>
      </PageIntro>
      <div className="pb-20" />
    </PageShell>
  );
}
