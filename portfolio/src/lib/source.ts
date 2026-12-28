export type Source = {
  name: "YouTube" | "Instagram" | "LinkedIn" | "GitHub" | "Link";
  embed?: string;
  thumbnail?: string;
  vertical?: boolean;
};

const on = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** Works out where a post lives and, when the service allows it, how to show it on our page. */
export function sourceOf(link: string): Source | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const { hostname: host, pathname: path } = url;

  if (on(host, "youtube.com") || host === "youtu.be") {
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : (url.searchParams.get("v") ?? path.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]);
    if (!id || !/^[\w-]{11}$/.test(id)) return { name: "YouTube" };
    return {
      name: "YouTube",
      embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      vertical: path.startsWith("/shorts/"),
    };
  }
  if (on(host, "instagram.com")) {
    const m = path.match(/\/(p|reel|tv)\/([\w-]+)/);
    return {
      name: "Instagram",
      embed: m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed` : undefined,
      vertical: true,
    };
  }
  if (on(host, "linkedin.com")) {
    const m = decodeURIComponent(path).match(/(activity|share|ugcPost)[:-](\d{10,25})/);
    return {
      name: "LinkedIn",
      embed: m ? `https://www.linkedin.com/embed/feed/update/urn:li:${m[1]}:${m[2]}` : undefined,
      vertical: true,
    };
  }
  if (on(host, "github.com")) return { name: "GitHub" };
  return { name: "Link" };
}
