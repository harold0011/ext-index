// LuciferDonghua 1, a media source (mediaApi 1). Ported from yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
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

  // src/en/luciferdonghua/index.ts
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
  function toHttpUrlOrNull(url) {
    return HttpUrl.parse(url);
  }

  // sdk/media/hls.ts
  function parseAttributes(list) {
    const out = {};
    const pattern = /([A-Z0-9-]+)=("[^"]*"|[^,]*)/g;
    let match;
    while ((match = pattern.exec(list)) !== null) {
      out[match[1]] = match[2].startsWith('"') ? match[2].slice(1, -1) : match[2];
    }
    return out;
  }
  function removeDotSegments(url) {
    const match = /^(https?:\/\/[^/?#]*)([^?#]*)(.*)$/i.exec(url);
    if (!match) return url;
    const out = [];
    const segments = match[2].split("/");
    segments.forEach((segment, index) => {
      const last = index === segments.length - 1;
      if (segment === "..") {
        if (out.length > 1) out.pop();
        if (last) out.push("");
      } else if (segment === ".") {
        if (last) out.push("");
      } else out.push(segment);
    });
    return match[1] + out.join("/") + match[3];
  }
  function resolve(uri, base) {
    if (/^https?:\/\//i.test(uri)) return uri;
    return removeDotSegments(HttpUrl.parse(base)?.resolve(uri)?.toString() ?? uri);
  }
  var numberOrNull = (value) => value === void 0 || value === "" || Number.isNaN(Number(value)) ? null : Number(value);
  function parseHlsMaster(text, baseUrl) {
    const lines = String(text).split(/\r?\n/).map((line) => line.trim());
    const variants = [];
    const renditions = [];
    let pending = null;
    for (const line of lines) {
      if (line.startsWith("#EXT-X-STREAM-INF:")) {
        pending = parseAttributes(line.slice("#EXT-X-STREAM-INF:".length));
      } else if (line.startsWith("#EXT-X-MEDIA:")) {
        const a = parseAttributes(line.slice("#EXT-X-MEDIA:".length));
        renditions.push({
          type: a.TYPE ?? "AUDIO",
          groupId: a["GROUP-ID"] ?? "",
          name: a.NAME ?? "",
          language: a.LANGUAGE ?? null,
          url: a.URI ? resolve(a.URI, baseUrl) : null,
          isDefault: a.DEFAULT === "YES",
          autoselect: a.AUTOSELECT === "YES"
        });
      } else if (pending && line && !line.startsWith("#")) {
        const [width, height] = (pending.RESOLUTION ?? "").split("x").map((part) => numberOrNull(part));
        variants.push({
          url: resolve(line.split("#")[0], baseUrl),
          bandwidth: numberOrNull(pending.BANDWIDTH),
          averageBandwidth: numberOrNull(pending["AVERAGE-BANDWIDTH"]),
          width: width ?? null,
          height: height ?? null,
          codecs: pending.CODECS ?? null,
          frameRate: numberOrNull(pending["FRAME-RATE"]),
          audio: pending.AUDIO ?? null,
          subtitles: pending.SUBTITLES ?? null,
          name: pending.NAME ?? null
        });
        pending = null;
      }
    }
    return { isMaster: variants.length > 0, variants, renditions };
  }
  function variantHeight(variant) {
    if (variant.height) return variant.height;
    const named = /(\d{3,4})/.exec(variant.name ?? "");
    return named ? Number(named[1]) : null;
  }
  function qualitySources(masterUrl, playlist, template, options = {}) {
    const master = parseHlsMaster(playlist, masterUrl);
    const byHeight = /* @__PURE__ */ new Map();
    for (const variant of master.variants) {
      const height = variantHeight(variant);
      if (!height || options.maxHeight && height > options.maxHeight) continue;
      const seen = byHeight.get(height);
      if (!seen || (variant.bandwidth ?? 0) > (seen.bandwidth ?? 0)) byHeight.set(height, variant);
    }
    const renditions = [...byHeight.entries()].sort((a, b) => b[0] - a[0]).map(([height, variant]) => ({ ...template, url: variant.url, quality: `${height}p` }));
    return options.includeAuto === false ? renditions : [{ ...template, url: masterUrl, quality: "auto" }, ...renditions];
  }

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

  // src/en/luciferdonghua/extractors/dailymotion.ts
  async function dailymotion(client, videoId, embedUrl) {
    const referer = "https://geo.dailymotion.com/";
    const headers = { Referer: referer };
    const geo = await client.json(`https://geo.dailymotion.com/video/${encodeURIComponent(videoId)}.json?legacy=true&embedder=${encodeURIComponent(embedUrl)}`, { headers });
    const master = geo && !geo.error ? geo.qualities?.auto?.[0]?.url : null;
    if (!master) return [];
    const template = { container: "hls", headers, kind: "sub", label: "Dailymotion", subtitles: [] };
    const fallback = [{ ...template, url: master, quality: "auto" }];
    const playlist = await client.text(master, { headers });
    const variants = qualitySources(master, playlist.replace(/#cell=[^\s]*/g, ""), template, { maxHeight: 2160, includeAuto: false });
    return variants.length ? variants : fallback;
  }
  function dailymotionVideoId(embedUrl) {
    const url = toHttpUrlOrNull(embedUrl);
    if (!url) return null;
    return url.queryParameter("video") ?? url.pathSegments.at(-1) ?? null;
  }

  // src/en/luciferdonghua/extractors/okru.ts
  var QUALITY_NAMES = { ultra: "2160p", quad: "1440p", full: "1080p", hd: "720p", sd: "480p", low: "360p", lowest: "240p", mobile: "144p" };
  async function okru(client, embedUrl) {
    const url = embedUrl.startsWith("//") ? `https:${embedUrl}` : embedUrl;
    const document = (await client.get(url)).asJsoup();
    const raw = document.selectFirst("div[data-options]")?.attr("data-options");
    if (!raw) return [];
    let videos;
    try {
      videos = JSON.parse(raw.replace(/\\u0026/g, "&")).videos ?? [];
    } catch {
      return [];
    }
    const headers = { Referer: "https://ok.ru/" };
    return videos.filter((video) => video.url.startsWith("https://")).map((video) => ({ url: video.url, quality: `Okru:${QUALITY_NAMES[video.name] ?? video.name}`, container: "mp4", headers, kind: "sub", label: "Ok.ru", subtitles: [] })).reverse();
  }

  // src/en/luciferdonghua/extractors/rumble.ts
  var EMBED_ID = /rumble\.com\/embed\/v([a-zA-Z0-9]+)/;
  function rumbleId(embedUrl) {
    return EMBED_ID.exec(embedUrl)?.[1] ?? null;
  }
  async function rumble(client, id, referer) {
    const masterUrl = `https://rumble.com/hls-vod/${id}/playlist.m3u8`;
    const headers = { Referer: referer };
    const template = { container: "hls", headers, kind: "sub", label: "Rumble", subtitles: [] };
    const playlist = await client.text(masterUrl, { headers });
    if (!playlist) return [];
    return qualitySources(masterUrl, playlist, template);
  }

  // src/en/luciferdonghua/animestream.ts
  function safeUrl(element, attribute = "src") {
    const value = element.attr(attribute);
    if (value.startsWith("http")) return value;
    if (value.startsWith("//")) return `https:${value}`;
    return element.absUrl(attribute) || value;
  }
  function imageUrl(element) {
    if (!element) return null;
    const url = element.hasAttr("data-src") ? element.attr("abs:data-src") : element.hasAttr("data-lazy-src") ? element.attr("abs:data-lazy-src") : element.hasAttr("srcset") ? element.attr("abs:srcset").split(" ")[0] : element.attr("abs:src");
    return url ? url.split("?resize")[0] || null : null;
  }
  function infoRow(infoBox, label) {
    const span = infoBox?.select("span").find((candidate) => candidate.text().includes(label));
    if (!span) return null;
    const link = span.selectFirst("a");
    return (link ? link.text() : span.ownText()) || null;
  }
  var AnimeStream = class extends MediaSource {
    constructor() {
      super(...arguments);
      // ============================== Settings ==============================
      this.prefQualityValues = ["1080p", "720p", "480p", "360p", "240p", "144p"];
      this.prefQualityDefault = "720p";
      // ============================== Listing ================================
      this.animeListPath = "anime";
      // =========================== Anime details =============================
      this.animeDetailsSelector = "div.info-content, div.right ul.data";
      this.animeAltNameSelector = ".alter";
      this.animeTitleSelector = "h1.entry-title";
      this.animeThumbnailSelector = "div.thumb > img, div.limage > img";
      this.animeGenresSelector = "div.genxed > a, li:contains(Genre:) a";
      this.animeDescriptionSelector = ".entry-content[itemprop=description], .desc";
      this.animeAdditionalInfoSelector = "div.spe > span, li:has(b)";
      this.animeStatusText = "Status";
      this.animeAltNamePrefix = "Alternative name(s): ";
      // ============================== Episodes ================================
      this.episodePrefix = "Episode";
    }
    getSettings() {
      return [{ key: "quality", label: "Preferred quality", type: "enum", default: this.prefQualityDefault, options: this.prefQualityValues.map((value) => ({ value, label: value })) }];
    }
    get animeListUrl() {
      return `${this.baseUrl}/${this.animeListPath}`;
    }
    listSelector() {
      return "div.listupd article a.tip";
    }
    itemFromElement(element) {
      const url = element.attr("abs:href");
      const title = element.selectFirst("div.tt, div.ttl")?.ownText() || element.attr("title");
      return { id: url, title, url, cover: imageUrl(element.selectFirst("img")), type: "anime", sourceId: this.sourceId };
    }
    async listPage(url) {
      const document = (await this.client.get(url)).asJsoup();
      return document.select(this.listSelector()).map((element) => this.itemFromElement(element));
    }
    async getHome() {
      const [popular, latest] = await Promise.all([
        this.listPage(`${this.animeListUrl}/?page=1&order=popular`),
        this.listPage(`${this.animeListUrl}/?page=1&order=update`)
      ]);
      return [{ title: "Popular", items: popular }, { title: "Latest", items: latest }].filter((row) => row.items.length);
    }
    searchUrl(query, page) {
      return `${this.baseUrl}/page/${page}/?s=${encodeURIComponent(query)}`;
    }
    async search(query, page = 1) {
      if (!query.trim()) return [];
      return this.listPage(this.searchUrl(query, page));
    }
    parseStatus(status) {
      switch (status?.trim().toLowerCase()) {
        case "completed":
          return "Completed";
        case "ongoing":
          return "Ongoing";
        default:
          return void 0;
      }
    }
    async getDetail(url) {
      const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
      const document = (await this.client.get(absolute)).asJsoup();
      return this.detailFromDocument(document, absolute);
    }
    detailFromDocument(document, url) {
      const title = document.selectFirst(this.animeTitleSelector)?.text() || this.name;
      const infoBox = document.selectFirst(this.animeDetailsSelector);
      const genres = infoBox?.select(this.animeGenresSelector).eachText() ?? [];
      const status = this.parseStatus(infoRow(infoBox, this.animeStatusText));
      const altName = document.selectFirst(this.animeAltNameSelector)?.text().trim();
      const description = [
        document.select(this.animeDescriptionSelector).last()?.text(),
        altName ? `${this.animeAltNamePrefix}${altName}` : null,
        ...infoBox?.select(this.animeAdditionalInfoSelector).eachText() ?? []
      ].filter((line) => !!line).join("\n\n");
      return {
        id: url,
        title,
        url,
        cover: imageUrl(document.selectFirst(this.animeThumbnailSelector)),
        description: description || null,
        genres,
        status,
        // The site lists newest first; the apps expect ascending episode order.
        episodes: document.select(this.episodeListSelector()).map((element) => this.episodeFromElement(element)).sort((a, b) => a.number - b.number),
        type: "anime",
        sourceId: this.sourceId
      };
    }
    episodeListSelector() {
      return "div.eplister > ul > li > a";
    }
    episodeNumber(epNum) {
      return Number.parseFloat(epNum.split(" ")[0] ?? "") || 0;
    }
    episodeName(_element, epNum) {
      return `${this.episodePrefix} ${epNum}`;
    }
    episodeFromElement(element) {
      const url = element.attr("abs:href");
      const epNum = element.selectFirst(".epl-num")?.text() ?? "";
      return {
        id: url,
        number: this.episodeNumber(epNum),
        title: this.episodeName(element, epNum),
        url,
        airDate: element.selectFirst(".epl-date")?.text() || null
      };
    }
    // ============================ Video links ===============================
    videoListSelector() {
      return "select.mirror > option[data-index], ul.mirror a[data-em]";
    }
    episodeIframeSelector() {
      return "iframe[src~=.]";
    }
    /**
     * Taken from AnimeStream.getHosterUrl(): the option/anchor's encoded payload is either a URL
     * to fetch (the mirror page embeds the actual iframe) or the mirror HTML itself, base64-encoded.
     */
    async hosterUrl(encodedData) {
      let document;
      if (/^https?:\/\//.test(encodedData)) {
        document = (await this.client.get(encodedData)).asJsoup();
      } else {
        let decoded;
        try {
          decoded = prelude().atob(encodedData);
        } catch {
          return null;
        }
        document = parseHtml(decoded, "");
      }
      const iframe = document.selectFirst(this.episodeIframeSelector());
      if (iframe) return safeUrl(iframe, "src");
      const meta = document.selectFirst("meta[content~=.][itemprop=embedUrl]");
      return meta ? safeUrl(meta, "content") : null;
    }
    async getVideoSources(episodeUrl) {
      const document = (await this.client.get(episodeUrl)).asJsoup();
      const mirrors = document.select(this.videoListSelector());
      const jobs = mirrors.map(async (element) => {
        const encoded = element.tagName() === "option" ? element.attr("value") : element.attr("data-em");
        if (!encoded) return [];
        const url = await this.hosterUrl(encoded).catch(() => null);
        if (!url) return [];
        return this.getVideoList(url, element.text(), episodeUrl).catch(() => []);
      });
      return (await Promise.all(jobs)).flat();
    }
  };

  // src/en/luciferdonghua/index.ts
  var LuciferDonghua = class extends AnimeStream {
    constructor() {
      super(...arguments);
      this.id = "luciferdonghua";
      this.name = "LuciferDonghua";
      this.lang = "en";
      this.defaultBaseUrl = "https://luciferdonghua.in";
      this.prefQualityValues = ["2160p", "1440p", "1080p", "720p", "480p", "360p", "240p", "144p"];
      this.episodePrefix = "Episode";
    }
    episodeIframeSelector() {
      return "#embed_holder iframe[src~=.]";
    }
    // The site appends "[4K]" to the raw episode number ("170 [4K]"); strip it before parsing.
    episodeNumber(epNum) {
      return Number.parseFloat(epNum.replace("[4K]", "").trim().split(" ")[0] ?? "") || 0;
    }
    async getVideoList(url, name, embedUrl) {
      if (url.includes("dailymotion")) {
        const videoId = dailymotionVideoId(url);
        return videoId ? dailymotion(this.client, videoId, embedUrl) : [];
      }
      if (url.includes("rumble.com")) {
        const id = rumbleId(url);
        return id ? rumble(this.client, id, embedUrl) : [];
      }
      if (url.includes("ok.ru")) return okru(this.client, url);
      return [];
    }
    async getVideoSources(episodeUrl) {
      const sources = await super.getVideoSources(episodeUrl);
      const quality = String(this.setting("quality", "720p"));
      return sources.sort((a, b) => Number(b.quality.includes(quality)) - Number(a.quality.includes(quality)));
    }
  };
  var index_default = defineMediaExtension(new LuciferDonghua());
  return __toCommonJS(index_exports);
})();
