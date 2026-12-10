// ArabAnime 1, a media source (mediaApi 1). Ported from yuzono/anime-extensions src/ar/arabanime v3 (Apache-2.0, (c) Yuzono contributors).
"use strict";
var __mediaExtension = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/ar/arabanime/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // sdk/src/url.ts
  var QUERY_COMPONENT_ENCODE_SET = " !\"#$&'(),/:;<=>?@[]\\^`{|}~";
  var QUERY_COMPONENT_REENCODE_SET = ` "'<>#&=`;
  var PATH_SEGMENT_ENCODE_SET = ' "<>^`{}|/\\?#';
  var FRAGMENT_ENCODE_SET = "";
  function hex(byte) {
    return "%" + byte.toString(16).toUpperCase().padStart(2, "0");
  }
  function utf8(codePoint) {
    if (codePoint < 128) return [codePoint];
    if (codePoint < 2048) return [192 | codePoint >> 6, 128 | codePoint & 63];
    if (codePoint < 65536) {
      return [224 | codePoint >> 12, 128 | codePoint >> 6 & 63, 128 | codePoint & 63];
    }
    return [
      240 | codePoint >> 18,
      128 | codePoint >> 12 & 63,
      128 | codePoint >> 6 & 63,
      128 | codePoint & 63
    ];
  }
  function canonicalize(input, encodeSet, options = {}) {
    const { alreadyEncoded = false, plusIsSpace = false } = options;
    let out = "";
    for (let i = 0; i < input.length; ) {
      const codePoint = input.codePointAt(i);
      const char = String.fromCodePoint(codePoint);
      i += char.length;
      if (alreadyEncoded && (codePoint === 9 || codePoint === 10 || codePoint === 12 || codePoint === 13)) {
        continue;
      }
      if (codePoint === 43 && plusIsSpace) {
        out += alreadyEncoded ? "+" : "%2B";
      } else if (codePoint < 32 || codePoint === 127 || codePoint >= 128 || encodeSet.includes(char) || codePoint === 37 && (!alreadyEncoded || !/^%[0-9a-fA-F]{2}/.test(input.slice(i - 1, i + 2)))) {
        out += utf8(codePoint).map(hex).join("");
      } else {
        out += char;
      }
    }
    return out;
  }
  function percentDecode(input) {
    try {
      return decodeURIComponent(input.replace(/\+/g, "%2B"));
    } catch {
      return input;
    }
  }
  var HttpUrl = class _HttpUrl {
    constructor(scheme, host2, port, encodedSegments, query, fragment) {
      this.scheme = scheme;
      this.host = host2;
      this.port = port;
      this.encodedSegments = encodedSegments;
      this.query = query;
      this.fragment = fragment;
    }
    /** Parses an absolute http(s) URL, or returns null. */
    static parse(url) {
      const match = /^(https?):\/\/([^/?#:]+)(?::(\d+))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/i.exec(url.trim());
      if (!match) return null;
      const [, scheme, host2, port, path, query, fragment] = match;
      const segments = (path || "/").replace(/^\//, "").split("/");
      const pairs = query === void 0 ? null : query === "" ? [] : query.split("&").map((part) => {
        const index = part.indexOf("=");
        return index < 0 ? [part, null] : [part.slice(0, index), part.slice(index + 1)];
      });
      return new _HttpUrl(
        scheme.toLowerCase(),
        host2.toLowerCase(),
        port ? Number(port) : null,
        segments,
        pairs,
        fragment === void 0 ? null : percentDecode(fragment)
      );
    }
    static get(url) {
      const parsed = _HttpUrl.parse(url);
      if (!parsed) throw new Error(`Invalid URL: ${url}`);
      return parsed;
    }
    get encodedPath() {
      return "/" + this.encodedSegments.join("/");
    }
    get pathSegments() {
      return this.encodedSegments.map(percentDecode);
    }
    get encodedQuery() {
      if (this.query === null) return null;
      return this.query.map(([name, value]) => value === null ? name : `${name}=${value}`).join("&");
    }
    queryParameter(name) {
      const pair = this.query?.find(([key]) => percentDecode(key) === name);
      return pair?.[1] == null ? null : percentDecode(pair[1]);
    }
    newBuilder() {
      return new HttpUrlBuilder(
        this.scheme,
        this.host,
        this.port,
        [...this.encodedSegments],
        this.query ? this.query.map(([name, value]) => [name, value]) : null,
        this.fragment
      );
    }
    /** Resolves `link` against this URL, as a browser does for an `href`. */
    resolve(link) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(link)) return _HttpUrl.parse(link);
      if (link.startsWith("//")) return _HttpUrl.parse(`${this.scheme}:${link}`);
      const origin = `${this.scheme}://${this.host}${this.port ? `:${this.port}` : ""}`;
      if (link.startsWith("/")) return _HttpUrl.parse(origin + link);
      if (link.startsWith("?")) return _HttpUrl.parse(origin + this.encodedPath + link);
      const base = this.encodedPath.replace(/[^/]*$/, "");
      return _HttpUrl.parse(origin + base + link);
    }
    toString() {
      let url = `${this.scheme}://${this.host}`;
      if (this.port !== null && !(this.scheme === "https" && this.port === 443) && !(this.scheme === "http" && this.port === 80)) {
        url += `:${this.port}`;
      }
      url += this.encodedPath;
      const query = this.encodedQuery;
      if (query !== null) url += `?${query}`;
      if (this.fragment !== null) url += `#${canonicalize(this.fragment, FRAGMENT_ENCODE_SET)}`;
      return url;
    }
    toJSON() {
      return this.toString();
    }
  };
  var HttpUrlBuilder = class {
    constructor(scheme, host2, port, segments, query, fragmentValue) {
      this.scheme = scheme;
      this.host = host2;
      this.port = port;
      this.segments = segments;
      this.query = query;
      this.fragmentValue = fragmentValue;
    }
    addQueryParameter(name, value) {
      (this.query ?? (this.query = [])).push([
        canonicalize(name, QUERY_COMPONENT_ENCODE_SET, { plusIsSpace: true }),
        value === null ? null : canonicalize(value, QUERY_COMPONENT_ENCODE_SET, { plusIsSpace: true })
      ]);
      return this;
    }
    addEncodedQueryParameter(name, value) {
      (this.query ?? (this.query = [])).push([
        canonicalize(name, QUERY_COMPONENT_REENCODE_SET, { alreadyEncoded: true, plusIsSpace: true }),
        value === null ? null : canonicalize(value, QUERY_COMPONENT_REENCODE_SET, { alreadyEncoded: true, plusIsSpace: true })
      ]);
      return this;
    }
    setQueryParameter(name, value) {
      this.removeAllQueryParameters(name);
      return this.addQueryParameter(name, value);
    }
    removeAllQueryParameters(name) {
      const encoded = canonicalize(name, QUERY_COMPONENT_ENCODE_SET, { plusIsSpace: true });
      if (this.query) this.query = this.query.filter(([key]) => key !== encoded);
      return this;
    }
    addPathSegment(segment) {
      return this.pushSegment(canonicalize(segment, PATH_SEGMENT_ENCODE_SET));
    }
    /** Adds `/`-separated segments, encoding each. */
    addPathSegments(segments) {
      for (const segment of segments.split("/")) this.addPathSegment(segment);
      return this;
    }
    /** Replaces the path segment at `index`. */
    setPathSegment(index, segment) {
      if (index < 0 || index >= this.segments.length) throw new RangeError(`No path segment ${index} in /${this.segments.join("/")}`);
      this.segments[index] = canonicalize(segment, PATH_SEGMENT_ENCODE_SET);
      return this;
    }
    pushSegment(encoded) {
      if (this.segments.length === 1 && this.segments[0] === "") {
        this.segments[0] = encoded;
      } else if (this.segments[this.segments.length - 1] === "") {
        this.segments[this.segments.length - 1] = encoded;
      } else {
        this.segments.push(encoded);
      }
      return this;
    }
    fragment(fragment) {
      this.fragmentValue = fragment;
      return this;
    }
    build() {
      const port = this.port === null ? "" : `:${this.port}`;
      const query = this.query === null ? "" : "?" + this.query.map(([n, v]) => v === null ? n : `${n}=${v}`).join("&");
      const fragment = this.fragmentValue === null ? "" : `#${this.fragmentValue}`;
      return HttpUrl.get(`${this.scheme}://${this.host}${port}/${this.segments.join("/")}${query}${fragment}`);
    }
  };

  // sdk/src/host.ts
  function host() {
    if (typeof __host === "undefined") {
      throw new Error("The host API is not available here");
    }
    return __host;
  }

  // sdk/src/html.ts
  var Element = class _Element {
    constructor(native) {
      this.native = native;
    }
    select(css) {
      return Elements.wrap(this.native.select(css).map((element) => new _Element(element)));
    }
    selectFirst(css) {
      const found = this.native.selectFirst(css);
      return found ? new _Element(found) : null;
    }
    /**
     * The first match, or an error naming the selector and page. Mirrors Jsoup's `expectFirst`;
     * use it where upstream writes `selectFirst(css)!!`, so a layout change says what broke.
     */
    expectFirst(css) {
      const found = this.selectFirst(css);
      if (!found) throw new SelectorError(css, this.native.location());
      return found;
    }
    /** Normalised text of the element and its children. */
    text() {
      return this.native.text();
    }
    ownText() {
      return this.native.ownText();
    }
    wholeText() {
      return this.native.wholeText();
    }
    html() {
      return this.native.html();
    }
    outerHtml() {
      return this.native.outerHtml();
    }
    /** Attribute value, or "" when absent. `abs:` resolves URLs against the document location. */
    attr(name) {
      if (name.toLowerCase().startsWith("abs:")) return this.absUrl(name.slice(4));
      return this.native.attr(name);
    }
    hasAttr(name) {
      return this.native.hasAttr(name);
    }
    /**
     * The attribute as an absolute URL, or "" when absent. Jsoup ignores surrounding whitespace
     * (`data-src="\n  https://…"` is common); SwiftSoup's Foundation URLs do not, so the SDK
     * retries with the trimmed value.
     */
    absUrl(name) {
      const resolved = this.native.absUrl(name);
      if (resolved !== "") return resolved;
      const raw = this.native.attr(name).replace(/[\t\n\r]/g, "").trim();
      if (raw === "") return "";
      const absolute = HttpUrl.parse(raw);
      if (absolute) return absolute.toString();
      return HttpUrl.parse(this.native.location())?.resolve(raw)?.toString() ?? "";
    }
    tagName() {
      return this.native.tagName();
    }
    id() {
      return this.native.id();
    }
    className() {
      return this.native.attr("class");
    }
    hasClass(name) {
      return this.native.hasClass(name);
    }
    /** Contents of `<script>` and `<style>` elements. */
    data() {
      return this.native.data();
    }
    val() {
      return this.native.val();
    }
    hasText() {
      return this.text().trim().length > 0;
    }
    parent() {
      const parent = this.native.parent();
      return parent ? new _Element(parent) : null;
    }
    children() {
      return Elements.wrap(this.native.children().map((element) => new _Element(element)));
    }
    nextElementSibling() {
      const next = this.native.nextElementSibling();
      return next ? new _Element(next) : null;
    }
    previousElementSibling() {
      const previous = this.native.previousElementSibling();
      return previous ? new _Element(previous) : null;
    }
  };
  var SelectorError = class extends Error {
    constructor(selector, location) {
      super(`Selector '${selector}' matched 0 nodes on ${location || "the parsed HTML"}`);
      this.selector = selector;
      this.location = location;
      this.name = "SelectorError";
    }
  };
  var Document = class extends Element {
    location() {
      return this.native.location();
    }
  };
  var Elements = class _Elements extends Array {
    static wrap(items) {
      const elements = new _Elements();
      elements.push(...items);
      return elements;
    }
    /** Combined text, space-separated. */
    text() {
      return this.map((element) => element.text()).filter((text) => text.length > 0).join(" ");
    }
    html() {
      return this.map((element) => element.html()).join("\n");
    }
    /** The attribute of the first element that has it. */
    attr(name) {
      for (const element of this) {
        if (element.hasAttr(name.replace(/^abs:/, ""))) return element.attr(name);
      }
      return "";
    }
    hasText() {
      return this.some((element) => element.hasText());
    }
    eachText() {
      return this.map((element) => element.text()).filter((text) => text.length > 0);
    }
    /** The first element, or an error naming the selector that found nothing. */
    expectFirst(css = "(selection)") {
      const found = this[0];
      if (!found) throw new SelectorError(css, "");
      return found;
    }
    first() {
      return this[0] ?? null;
    }
    last() {
      return this[this.length - 1] ?? null;
    }
    isEmpty() {
      return this.length === 0;
    }
    isNotEmpty() {
      return this.length > 0;
    }
    select(css) {
      return _Elements.wrap(this.flatMap((element) => [...element.select(css)]));
    }
  };
  function parseHtml(html, baseUri = "") {
    return new Document(host().parseHtml(html, baseUri));
  }

  // sdk/src/http.ts
  var _Fetch = class _Fetch {
    constructor(kind, initiator) {
      this.kind = kind;
      this.initiator = initiator;
    }
    /** The same request, made from the page at `url`. */
    from(url) {
      return new _Fetch(this.kind, url.toString());
    }
  };
  _Fetch.DOCUMENT = new _Fetch("document", null);
  _Fetch.XHR = new _Fetch("xhr", null);
  _Fetch.IMAGE = new _Fetch("image", null);
  var Fetch = _Fetch;
  var FormBody = class {
    constructor() {
      this.pairs = [];
    }
    add(name, value) {
      this.pairs.push([name, value]);
      return this;
    }
    build() {
      const formSet = " \"':;<=>@[]^`{}|/\\?#&!$(),~";
      const encode = (text) => canonicalize(text, formSet, { plusIsSpace: true }).replace(/%20/g, "+");
      return {
        content: this.pairs.map(([name, value]) => `${encode(name)}=${encode(value)}`).join("&"),
        contentType: "application/x-www-form-urlencoded"
      };
    }
  };
  var Response = class {
    constructor(code, url, headerMap, body) {
      this.code = code;
      this.url = url;
      this.headerMap = headerMap;
      this.body = body;
    }
    get isSuccessful() {
      return this.code >= 200 && this.code < 300;
    }
    header(name) {
      return this.headerMap[name.toLowerCase()] ?? null;
    }
    /** Parses the body as HTML; relative links resolve against the final URL. */
    asJsoup() {
      return parseHtml(this.body, this.url);
    }
    /** Parses the body as JSON. A failure names the URL and shows the start of the body. */
    parseAs() {
      try {
        return JSON.parse(this.body);
      } catch (error) {
        const preview = this.body.slice(0, 200).replace(/\s+/g, " ");
        throw new Error(`JSON parse failed at ${this.url} (HTTP ${this.code}): ${error.message}; body starts: ${preview}`);
      }
    }
  };
  var HttpError = class extends Error {
    constructor(message) {
      super(message);
      this.name = "HttpError";
    }
  };

  // sdk/media/prelude.ts
  function prelude() {
    const g = globalThis;
    if (typeof g.fetch !== "function" || typeof g.unpackJs !== "function") {
      throw new Error("The media prelude is not loaded here (media sources run after media-prelude.js)");
    }
    return g;
  }

  // sdk/media/http.ts
  var MediaClient = class {
    constructor(defaultHeaders = () => ({})) {
      this.defaultHeaders = defaultHeaders;
    }
    get(url, options = {}) {
      return this.request("GET", url, null, options);
    }
    post(url, body, options = {}) {
      return this.request("POST", url, body, options);
    }
    async request(method, url, body, options = {}) {
      const headers = { ...this.defaultHeaders(), ...options.headers ?? {} };
      if (options.referer) headers.Referer = options.referer;
      if (options.xhr) headers["X-Requested-With"] = "XMLHttpRequest";
      if (body && !Object.keys(headers).some((name) => name.toLowerCase() === "content-type")) headers["Content-Type"] = body.contentType;
      const response = await prelude().fetch(url, {
        method,
        headers,
        body: body?.content ?? null,
        timeoutMs: options.timeoutMs,
        followRedirects: options.followRedirects
      });
      if ((options.ensureSuccess ?? true) && !response.ok) throw new HttpError(`HTTP ${response.status} (${method} ${url})`);
      return new Response(response.status, response.url, response.headers, response.body);
    }
    /** The body as text, or "" on any failure except a Cloudflare/captcha check (which propagates). */
    async text(url, options = {}) {
      try {
        return (await this.get(url, { ensureSuccess: false, ...options })).body;
      } catch (error) {
        if (error.name === "ChallengeError") throw error;
        return "";
      }
    }
    /** The body parsed as JSON, or null on any failure except a Cloudflare/captcha check. */
    async json(url, options = {}) {
      const text = await this.text(url, options);
      try {
        return JSON.parse(text || "null");
      } catch {
        return null;
      }
    }
  };

  // sdk/media/runtime.ts
  var MEDIA_API = 1;
  function defineMediaExtension(source) {
    return {
      mediaApi: MEDIA_API,
      source,
      getInfo: () => source.getInfo(),
      getHome: (options) => source.getHome(options),
      getHomePage: (rowId, page, options) => source.getHomePage(rowId, page, options),
      search: (query, page, options) => source.search(String(query ?? ""), Number(page) || 1, options),
      getDetail: (url, options) => source.getDetail(String(url), options),
      getEpisodes: (url, options) => source.getEpisodes(String(url), options),
      getVideoSources: (episodeUrl, options) => source.getVideoSources(String(episodeUrl), options),
      getSettings: () => source.getSettings()
    };
  }

  // sdk/media/source.ts
  var MediaSource = class {
    constructor() {
      this.type = "anime";
      /** Shown to users; the build fills it from extension.json when left as is. */
      this.version = "1.0.0";
      this.client = new MediaClient(() => this.headers());
    }
    /** Headers sent with every request through `client`. */
    headers() {
      return {};
    }
    /** The base URL: the `baseUrl` setting when the user set one, else `defaultBaseUrl`. */
    get baseUrl() {
      const override = String(this.setting("baseUrl", "") ?? "").trim().replace(/\/+$/, "");
      return /^https?:\/\/[^/]+/.test(override) ? override : this.defaultBaseUrl;
    }
    /** What items carry as `sourceId`. */
    get sourceId() {
      try {
        return String(prelude().__SOURCE_ID || this.id);
      } catch {
        return this.id;
      }
    }
    /** A setting's value from `__settings[__SOURCE_ID]`, or `fallback`. */
    setting(key, fallback) {
      try {
        const bag = prelude().__settings?.[this.sourceId];
        const value = bag?.[key];
        return value === void 0 || value === null ? fallback : value;
      } catch {
        return fallback;
      }
    }
    getInfo() {
      return { name: this.name, lang: this.lang, baseUrl: this.baseUrl, logo: null, type: this.type, version: this.version };
    }
    getHome(_options) {
      return Promise.resolve([]);
    }
    getHomePage(_rowId, _page, _options) {
      return Promise.resolve([]);
    }
    async getEpisodes(url, options) {
      return (await this.getDetail(url, options)).episodes;
    }
    getSettings() {
      return [];
    }
  };

  // sdk/src/crypto.ts
  var MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  var SBOX = new Uint8Array(256);
  var INV_SBOX = new Uint8Array(256);
  (() => {
    let p = 1;
    let q = 1;
    do {
      p = p ^ p << 1 & 255 ^ (p & 128 ? 27 : 0);
      q ^= q << 1;
      q ^= q << 2;
      q ^= q << 4;
      q &= 255;
      if (q & 128) q ^= 9;
      const x = q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4);
      SBOX[p] = (x ^ 99) & 255;
    } while (p !== 1);
    SBOX[0] = 99;
    for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;
  })();

  // src/ar/arabanime/index.ts
  var ArabAnime = class extends MediaSource {
    constructor() {
      super(...arguments);
      this.id = "arabanime";
      this.name = "ArabAnime";
      this.lang = "ar";
      this.defaultBaseUrl = "https://www.arabanime.net";
    }
    decodeText(encoded) {
      return prelude().atob(encoded);
    }
    decode(encoded) {
      return JSON.parse(this.decodeText(encoded));
    }
    async search(query, page) {
      if (query.trim()) {
        const body = new FormBody().add("searchq", query.trim()).build();
        const document = (await this.client.post(`${this.baseUrl}/searchq`, body)).asJsoup();
        return document.select("div.show").map((element) => {
          const anchor = element.selectFirst("a");
          const url = anchor?.attr("abs:href") || "";
          const title = element.selectFirst("h3")?.text() || "";
          return { id: url.replace(/^https?:\/\/[^/]+\//, ""), title, url, cover: element.selectFirst("img")?.attr("abs:src") || null, type: "anime", sourceId: this.sourceId };
        }).filter((item) => Boolean(item.url && item.title));
      }
      const data = await this.client.json(`${this.baseUrl}/api?page=${page || 1}`);
      return (data?.Shows ?? []).flatMap((encoded) => {
        try {
          const item = this.decode(encoded);
          return [{ id: item.info_src.replace(/^https?:\/\/[^/]+\//, ""), title: item.anime_name, url: item.info_src, cover: item.anime_cover_image_url, type: "anime", sourceId: this.sourceId }];
        } catch {
          return [];
        }
      });
    }
    async getDetail(url) {
      const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
      const document = (await this.client.get(absolute)).asJsoup();
      const encoded = document.selectFirst("div#data")?.text() || "";
      const data = this.decode(encoded);
      const show = data.show[0];
      const episodes = data.EPS.map((episode) => ({
        id: episode["info-src"],
        number: episode.episode_number,
        title: episode.episode_name,
        url: /^https?:/.test(episode["info-src"]) ? episode["info-src"] : `${this.baseUrl}/${episode["info-src"].replace(/^\//, "")}`
      })).sort((a, b) => a.number - b.number);
      return {
        id: absolute,
        title: show.anime_name,
        url: absolute,
        cover: show.anime_cover_image_url,
        description: show.anime_description || null,
        genres: show.anime_genres.split(/\s*,\s*/).filter(Boolean),
        episodes,
        type: "anime",
        sourceId: this.sourceId
      };
    }
    async getVideoSources(episodeUrl) {
      const document = (await this.client.get(episodeUrl)).asJsoup();
      const encoded = document.selectFirst("div#datawatch")?.text();
      if (!encoded) throw new Error("ArabAnime: missing watch data");
      const data = this.decode(encoded);
      const serverPage = this.decodeText(data.ep_info[0]?.stream_servers[0] || "");
      const serverDocument = (await this.client.get(serverPage, { referer: episodeUrl })).asJsoup();
      const sources = [];
      for (const option of serverDocument.select("option")) {
        let embed = "";
        try {
          embed = this.decodeText(option.attr("data-src"));
        } catch {
          continue;
        }
        if (!embed.includes(`${this.baseUrl}/embed`)) continue;
        const embedDocument = (await this.client.get(embed, { referer: serverPage })).asJsoup();
        for (const source of embedDocument.select("source")) {
          const videoUrl = source.attr("abs:src");
          if (!videoUrl || videoUrl.includes("static")) continue;
          const rawQuality = source.attr("label") || "auto";
          sources.push({ url: videoUrl, quality: rawQuality === "auto" || rawQuality.endsWith("p") ? rawQuality : `${rawQuality}p`, container: videoUrl.includes(".m3u8") ? "hls" : "mp4", headers: { Referer: embed }, kind: "sub", label: option.text() || "ArabAnime", subtitles: [] });
        }
      }
      return sources.sort((a, b) => Number.parseInt(b.quality) - Number.parseInt(a.quality));
    }
  };
  var index_default = defineMediaExtension(new ArabAnime());
  return __toCommonJS(index_exports);
})();
