export default {
  layout: "post.njk",
  isPost: true,
  // The date comes from the file name. The URL leaves it out.
  permalink: ({ page }) => `/posts/${page.fileSlug}/`,
};
