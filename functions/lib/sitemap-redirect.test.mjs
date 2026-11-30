import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decideHostRedirect, decideRedirect } from "./geo-redirect.mjs";

const SITEMAP_PATH = new URL("../../site/sitemap.xml", import.meta.url);
const GOOGLEBOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function readSitemapLocs() {
  const xml = fs.readFileSync(SITEMAP_PATH, "utf8");
  const locs = [];
  for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    locs.push(match[1]);
  }
  return locs;
}

const locs = readSitemapLocs();

test("sitemap.xml contains at least one <loc>", () => {
  assert.ok(locs.length > 0, "expected at least one <loc> in site/sitemap.xml");
});

for (const loc of locs) {
  test(`sitemap URL ${loc} is canonical and does not redirect Googlebot`, () => {
    const url = new URL(loc);
    assert.equal(url.protocol, "https:", `${loc} must use https://`);
    assert.equal(url.host, "zakariafadli.com", `${loc} must use apex host`);
    assert.ok(
      url.pathname.endsWith("/"),
      `${loc} must end with a trailing slash`
    );
    assert.equal(url.search, "", `${loc} must not have a query string`);
    assert.equal(url.hash, "", `${loc} must not have a fragment`);

    for (const method of ["GET", "HEAD"]) {
      assert.equal(
        decideHostRedirect({
          host: url.host,
          pathname: url.pathname,
          search: url.search,
        }),
        null,
        `${method} ${loc} must not trigger host redirect`
      );
      assert.equal(
        decideRedirect({
          method,
          pathname: url.pathname,
          search: url.search,
          cookieHeader: "lang=fr",
          acceptLanguage: "fr",
          userAgent: GOOGLEBOT_UA,
        }),
        null,
        `${method} ${loc} must not redirect Googlebot even with Accept-Language: fr and lang=fr cookie`
      );
    }
  });
}
