// Trims Bootstrap's CSS to what the site uses. Only bootstrap.css goes through this (see
// layouts/_partials/css.html); the site's own CSS is never trimmed.
//
// A Bootstrap class is kept if it appears in either of these, so using one in a template
// or page is enough:
//   - hugo_stats.json, where Hugo lists the tags, classes and ids it rendered (this covers
//     class names that templates put together)
//   - the template and page files themselves (Hugo's list leaves out classes on table
//     parts such as <caption>, <th> and <td>)
// Classes that only JavaScript adds are in neither, so list them in "safelist".
const purgeCSSPlugin = require("@fullhuman/postcss-purgecss");

module.exports = {
  plugins: [
    purgeCSSPlugin({
      content: ["./hugo_stats.json", "./layouts/**/*.html", "./content/**/*.html"],
      defaultExtractor: (content) => content.match(/[\w-]+/g) || [],
      safelist: [
        // Offcanvas (the mobile menu): states and backdrop added by bootstrap.js.
        "show", "showing", "hiding", "fade", "offcanvas-backdrop",
        // Adding a modal? Also list "modal-backdrop", "modal-open" and "modal-static".
        // Collapse or accordion? "collapsing" and "collapsed". Tooltips? /^tooltip/ and /^bs-tooltip/.
      ],
    }),
  ],
};
