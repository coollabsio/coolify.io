import { Marked } from "marked";
import markedAlert from "marked-alert";
import { stripDashes } from "./stripDashes";

export const PER_PAGE = 5;

export type Release = {
  name: string;
  tag: string;
  date: string;
  url: string;
  prerelease: boolean;
  body: string;
};

export type ReleasePage = {
  releases: Release[];
  page: number;
  lastPage: number;
};

const marked = new Marked({ gfm: true }).use(markedAlert());

function toRelease(raw: any): Release {
  return {
    name: stripDashes(raw.name || raw.tag_name),
    tag: raw.tag_name,
    date: raw.published_at || raw.created_at,
    url: raw.html_url,
    prerelease: Boolean(raw.prerelease),
    body: marked.parse(stripDashes(raw.body || "")) as string,
  };
}

// GitHub sends the last page in the Link header. The last page has no rel="last".
function lastPageFrom(link: string | null, page: number): number {
  const match = link?.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return match ? Number(match[1]) : page;
}

export async function fetchReleases(page: number, headers: Record<string, string> = {}): Promise<ReleasePage> {
  const response = await fetch(
    `https://api.github.com/repos/coollabsio/coolify/releases?per_page=${PER_PAGE}&page=${page}`,
    { headers: { Accept: "application/vnd.github+json", ...headers } },
  );
  if (!response.ok) throw new Error(`GitHub releases: ${response.status}`);

  const data = await response.json();
  return {
    releases: Array.isArray(data) ? data.filter((r) => !r.draft).map(toRelease) : [],
    page,
    lastPage: lastPageFrom(response.headers.get("link"), page),
  };
}
