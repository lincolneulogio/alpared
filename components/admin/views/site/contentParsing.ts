import type { SiteContent } from "@/components/admin/data";
import type { SiteHighlight, SiteMilestone } from "@/lib/site/types";

export function formatHighlights(items: SiteHighlight[]): string {
  return items.map(({ title, subtitle }) => `${title} | ${subtitle}`).join("\n");
}

export function parseHighlights(value: string, limit: number): SiteHighlight[] {
  return value
    .split(/\r?\n/)
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator < 0) return null;
      const title = line.slice(0, separator).trim();
      const subtitle = line.slice(separator + 1).trim();
      return title && subtitle ? { title, subtitle } : null;
    })
    .filter((item): item is SiteHighlight => item !== null)
    .slice(0, limit);
}

export function formatMilestones(items: SiteMilestone[]): string {
  return items.map(({ year, title, text }) => `${year} | ${title} | ${text}`).join("\n");
}

export function parseMilestones(value: string, limit: number): SiteMilestone[] {
  return value
    .split(/\r?\n/)
    .map((line) => {
      const firstSeparator = line.indexOf("|");
      const secondSeparator = line.indexOf("|", firstSeparator + 1);
      if (firstSeparator < 0 || secondSeparator < 0) return null;
      const year = line.slice(0, firstSeparator).trim();
      const title = line.slice(firstSeparator + 1, secondSeparator).trim();
      const text = line.slice(secondSeparator + 1).trim();
      return year && title && text ? { year, title, text } : null;
    })
    .filter((item): item is SiteMilestone => item !== null)
    .slice(0, limit);
}

/** Campos de SiteContent que se editan como texto "una línea por elemento". */
export type ContentDrafts = {
  heroStats: string;
  aboutFeatures: string;
  aboutMilestones: string;
  essenceCards: string;
  impactItems: string;
};

export function draftsFromContent(content: SiteContent): ContentDrafts {
  return {
    heroStats: formatHighlights(content.heroStats),
    aboutFeatures: formatHighlights(content.aboutFeatures),
    aboutMilestones: formatMilestones(content.aboutMilestones),
    essenceCards: formatHighlights(content.essenceCards),
    impactItems: formatHighlights(content.impactItems),
  };
}

export function parseDrafts(drafts: ContentDrafts): Pick<SiteContent, "heroStats" | "aboutFeatures" | "aboutMilestones" | "essenceCards" | "impactItems"> {
  return {
    heroStats: parseHighlights(drafts.heroStats, 6),
    aboutFeatures: parseHighlights(drafts.aboutFeatures, 8),
    aboutMilestones: parseMilestones(drafts.aboutMilestones, 8),
    essenceCards: parseHighlights(drafts.essenceCards, 8),
    impactItems: parseHighlights(drafts.impactItems, 8),
  };
}
