// BeatZ Anime media source. Port of yuzono/anime-extensions src/es/beatzanime v4 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension, type MediaDetail, type MediaItem, MediaSource, type VideoSource } from "@sdk/media";

class BeatZAnime extends MediaSource {
  readonly id = "beatzanime";
  readonly name = "BeatZ Anime";
  readonly lang = "es";
  readonly defaultBaseUrl = "https://www.beatz-anime.net";

  override async search(query: string, page: number): Promise<MediaItem[]> {
    if (page > 1) return [];
    const document = (await this.client.get(`${this.baseUrl}/lista-animes/`)).asJsoup();
    const wanted = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    return document.select("div.anime-card").flatMap((element) => {
      const dataName = element.attr("data-name").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (wanted && !dataName.includes(wanted)) return [];
      const anchor = element.selectFirst("a.anime-poster-link");
      const url = anchor?.attr("abs:href") || "";
      const title = element.selectFirst("span.overlay-title-link")?.text() || anchor?.attr("title") || "";
      return url && title ? [{ id: url.replace(/^https?:\/\/[^/]+\//, ""), title, url, cover: anchor?.selectFirst("img.anime-poster")?.attr("abs:src") || null, type: "anime" as const, sourceId: this.sourceId }] : [];
    });
  }

  override async getDetail(url: string): Promise<MediaDetail> {
    const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
    const document = (await this.client.get(absolute)).asJsoup();
    const episodes = document.select("#collapseExampled tbody tr").flatMap((row, index) => {
      const cells = row.select("td");
      if (cells.length < 5) return [];
      const format = cells[1].text().toLowerCase();
      const type = cells[2].text().toLowerCase();
      if (type !== "video" && format !== "mp4" && format !== "mkv") return [];
      const episodeUrl = cells[4].selectFirst("a.btn-descarga-premium")?.attr("abs:href") || "";
      if (!episodeUrl) return [];
      const title = cells[0].text() || decodeURIComponent(episodeUrl.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "");
      const number = Number(/[Ss]\d+[Ee](\d+)/.exec(title)?.[1] ?? /[Ee](\d+)/.exec(title)?.[1] ?? /(\d+)\s*$/.exec(title)?.[1] ?? index + 1);
      return [{ id: episodeUrl, number, title, url: episodeUrl }];
    }).sort((a, b) => a.number - b.number);
    const info = document.selectFirst("p.post-text");
    return {
      id: absolute, title: document.selectFirst("h1")?.text() || absolute.split("/").pop() || this.name, url: absolute,
      cover: document.selectFirst("div.poster-card img")?.attr("abs:src") || null,
      description: info?.text() || null,
      genres: document.select("p.post-text span:has(b:contains(Generos)) a").eachText(), episodes,
      type: "anime", sourceId: this.sourceId,
    };
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const extension = episodeUrl.split("?")[0].split(".").pop()?.toLowerCase();
    return [{ url: episodeUrl, quality: /\d{3,4}p/i.exec(episodeUrl)?.[0] || "auto", container: extension === "mkv" ? "mkv" : "mp4", headers: { Referer: `${this.baseUrl}/` }, kind: "sub", label: "BeatZ Anime", subtitles: [] }];
  }
}

export default defineMediaExtension(new BeatZAnime());
