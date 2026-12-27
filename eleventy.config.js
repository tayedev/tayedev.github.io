import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import markdownIt from "markdown-it";
import site from "./src/_data/site.js";

export default function (eleventyConfig) {
  eleventyConfig.setLibrary("md", markdownIt({ html: true, typographer: true }));
  eleventyConfig.addPassthroughCopy("src/assets");

  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/posts/*.md"),
  );

  eleventyConfig.addFilter("isoDate", (date) => date.toISOString().slice(0, 10));
  eleventyConfig.addFilter("longDate", (date) =>
    date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }),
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
