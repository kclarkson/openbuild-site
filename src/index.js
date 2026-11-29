// Redirect www to the apex domain, then serve static assets from ./public.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === "www.theopenbuild.com") {
      url.hostname = "theopenbuild.com";
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
