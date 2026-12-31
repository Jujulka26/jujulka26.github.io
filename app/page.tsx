import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { PageFade } from "@/components/Shared";
import { Sculpture } from "@/components/Sculpture";
import { profile, projects } from "@/lib/content";
import { siteUrl } from "@/lib/site";

/** For search engines: the name to show above the address, and who the site is about. */
const about = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: profile.name, url: `${siteUrl}/` },
    { "@type": "Person", name: profile.name, jobTitle: profile.title, url: `${siteUrl}/`, sameAs: [profile.github, profile.linkedin] },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, "\\u003c") }}
      />
      <PageFade>
        <div>
          <Sculpture />
          <Hero profile={profile} />
          <Projects projects={projects} />
        </div>
      </PageFade>
    </>
  );
}
