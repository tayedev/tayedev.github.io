import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import markdownIt from "markdown-it";
import footnotes from "markdown-it-footnote";
import site from "./src/_data/site.js";

export default function (eleventyConfig) {
  const md = markdownIt({ html: true, typographer: true });
  // Give each section heading an id, so a post can link to its own parts.
  md.renderer.rules.heading_open = (tokens, i, options, env, self) => {
    const id = eleventyConfig.getFilter("slugify")(tokens[i + 1].content);
    if (id) tokens[i].attrSet("id", id);
    return self.renderToken(tokens, i, options);
  };
  // Asides are written as [^name] and marked *, †, ‡, so they don't get mixed up with the numbered sources.
  md.use(footnotes);
  const mark = (tokens, i) => {
    const { id } = tokens[i].meta;
    return ["*", "†", "‡"][id % 3].repeat(Math.floor(id / 3) + 1);
  };
  Object.assign(md.renderer.rules, {
    footnote_ref: (tokens, i) => {
      const n = tokens[i].meta.id + 1;
      return `<sup><a href="#note-${n}" id="note-ref-${n}" role="doc-noteref" aria-label="Note ${n}">${mark(tokens, i)}</a></sup>`;
    },
    footnote_block_open: () => '<section class="notes" role="doc-endnotes" aria-label="Notes">\n<ul>\n',
    footnote_block_close: () => "</ul>\n</section>\n",
    footnote_open: (tokens, i) => `<li id="note-${tokens[i].meta.id + 1}"><span aria-hidden="true">${mark(tokens, i)}</span>`,
    footnote_anchor: (tokens, i) =>
      ` <a href="#note-ref-${tokens[i].meta.id + 1}" role="doc-backlink" aria-label="Back to the text">\u21a9\ufe0e</a>`,
  });
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addPassthroughCopy("src/assets");

  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/posts/*.md"),
  );

  // `ai` is on every post, so it says nothing to a reader. It stays in the metadata only.
  const topicsOf = (tags = []) => tags.filter((tag) => tag !== "ai").sort();
  eleventyConfig.addFilter("topicsOf", topicsOf);
  eleventyConfig.addFilter("topicName", (tag) => tag.replaceAll("-", " "));
  eleventyConfig.addCollection("topics", (api) => {
    const posts = api.getFilteredByGlob("src/posts/*.md").reverse();
    const tags = topicsOf([...new Set(posts.flatMap((post) => post.data.tags ?? []))]);
    return tags.map((tag) => ({ tag, posts: posts.filter((post) => post.data.tags?.includes(tag)) }));
  });

  eleventyConfig.addFilter("isoDate", (date) => date.toISOString().slice(0, 10));
  eleventyConfig.addFilter("longDate", (date) =>
    date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }),
  );
  eleventyConfig.addFilter("readingTime", (html) =>
    Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length / 230)),
  );
  eleventyConfig.addFilter("sections", (html) =>
    [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map(([, id, text]) => ({ id, text })),
  );
  // Everything before the first section, or a few paragraphs if there are none.
  eleventyConfig.addFilter("opening", (html) =>
    html.split("<h2")[0].split("</p>").slice(0, 6).join("</p>").trim(),
  );
  // Puts a source's number after each link to it, pointing at the list at the end.
  eleventyConfig.addFilter("citeSources", (html, sources = []) => {
    const seen = new Set();
    return html.replace(/<a href="([^"]+)">.*?<\/a>/g, (link, url) => {
      const n = sources.findIndex((source) => source.url === url) + 1;
      if (!n) return link;
      const id = seen.has(n) ? "" : ` id="cite-${n}"`;
      seen.add(n);
      return `${link}<sup><a href="#source-${n}"${id} role="doc-noteref" aria-label="Source ${n}">${n}</a></sup>`;
    });
  });
  // Adds a tooltip to the first mention of each glossary word. Links, headings, figures, and code are left alone.
  eleventyConfig.addFilter("explainTerms", (html, glossary) => {
    const left = new Set(glossary);
    const skipped = /^(?:a|h[1-6]|figure|pre|code)$/;
    let depth = 0;
    let count = 0;
    return html.replace(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>|[^<]+/gi, (part, slash, tag) => {
      if (tag) {
        if (skipped.test(tag.toLowerCase())) depth += slash ? -1 : 1;
        return part;
      }
      if (depth) return part;
      const found = [];
      for (const term of left) {
        const hit = term.match.exec(part);
        if (hit) found.push({ term, start: hit.index, end: hit.index + hit[0].length });
      }
      found.sort((a, b) => a.start - b.start || b.end - a.end);
      let out = "";
      let at = 0;
      for (const { term, start, end } of found) {
        if (start < at) continue;
        const id = `term-${++count}`;
        out += `${part.slice(at, start)}<dfn tabindex="0" aria-describedby="${id}">${part.slice(start, end)}<span role="tooltip" id="${id}">${term.note}</span></dfn>`;
        at = end;
        left.delete(term);
      }
      return out + part.slice(at);
    });
  });
  eleventyConfig.addFilter("absolute", (path) => new URL(path, site.url).href);

  // Tells search engines who wrote what, and when. Posts can set `updated` after a real edit.
  eleventyConfig.addFilter("structuredData", (page, site, title, description, tags, updated) => {
    const link = (path) => new URL(path, site.url).href;
    const author = { "@type": "Person", name: site.author, url: link("/about/") };
    const blog = { "@type": "Blog", name: site.title, url: link("/") };
    const data =
      page.url === "/"
        ? { ...blog, description, inLanguage: site.lang, author }
        : {
            "@type": "BlogPosting",
            headline: title,
            description,
            url: link(page.url),
            mainEntityOfPage: link(page.url),
            datePublished: page.date.toISOString(),
            dateModified: (updated ?? page.date).toISOString(),
            keywords: tags,
            image: link("/assets/share.png"),
            inLanguage: site.lang,
            author,
            isPartOf: blog,
          };
    return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  });

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "posts", limit: 20 },
    metadata: {
      language: site.lang,
      title: site.title,
      subtitle: site.description,
      base: `${site.url}/`,
      author: { name: site.author },
    },
  });

  return {
    dir: { input: "src", output: "_site" },
    markdownTemplateEngine: false,
  };
}
