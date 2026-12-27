import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import markdownIt from "markdown-it";
import site from "./src/_data/site.js";

export default function (eleventyConfig) {
  const md = markdownIt({ html: true, typographer: true });
  // Give each section heading an id, so a post can link to its own parts.
  md.renderer.rules.heading_open = (tokens, i, options, env, self) => {
    const id = eleventyConfig.getFilter("slugify")(tokens[i + 1].content);
    if (id) tokens[i].attrSet("id", id);
    return self.renderToken(tokens, i, options);
  };
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addPassthroughCopy("src/assets");

  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/posts/*.md"),
  );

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
  eleventyConfig.addFilter("absolute", (path) => new URL(path, site.url).href);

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
