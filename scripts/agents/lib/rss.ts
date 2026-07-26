import type { RssItem } from "./types";

const itemPattern = /<item\b[\s\S]*?<\/item>/gi;
const entryPattern = /<entry\b[\s\S]*?<\/entry>/gi;

export async function fetchRss(url: string): Promise<RssItem[]> {
  // 个别 feed 偶发极慢:20 秒拿不到响应就放弃该源,由调用方跳过
  const res = await fetch(url, {
    headers: { "user-agent": "FactSwipe/1.0" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    throw new Error(`RSS fetch failed ${res.status} ${res.statusText}`);
  }
  return parseFeed(await res.text());
}

export function parseFeed(xml: string): RssItem[] {
  const rssItems = xml.match(itemPattern);
  if (rssItems?.length) {
    return rssItems.map(parseRssItem).filter(hasTitleAndLink);
  }

  const atomEntries = xml.match(entryPattern) ?? [];
  return atomEntries.map(parseAtomEntry).filter(hasTitleAndLink);
}

function parseRssItem(raw: string): RssItem {
  return {
    title: text(raw, "title"),
    link: text(raw, "link") || attr(raw, "link", "href"),
    pubDate: text(raw, "pubDate") || text(raw, "published"),
    description: stripTags(text(raw, "description") || text(raw, "summary")),
  };
}

function parseAtomEntry(raw: string): RssItem {
  return {
    title: text(raw, "title"),
    link: attr(raw, "link", "href") || text(raw, "link"),
    pubDate: text(raw, "updated") || text(raw, "published"),
    description: stripTags(text(raw, "summary") || text(raw, "content")),
  };
}

function text(raw: string, tag: string): string {
  const match = raw.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return decodeXml(match?.[1] ?? "").trim();
}

function attr(raw: string, tag: string, name: string): string {
  const tagMatch = raw.match(new RegExp(`<${tag}\\b[^>]*>`, "i"));
  const attrMatch = tagMatch?.[0].match(new RegExp(`${name}=["']([^"']+)["']`, "i"));
  return decodeXml(attrMatch?.[1] ?? "").trim();
}

function stripTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function decodeXml(value: string): string {
  const unwrapped = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return unwrapped
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function hasTitleAndLink(item: RssItem): boolean {
  return Boolean(item.title && item.link);
}
