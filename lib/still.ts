/**
 * The still picture behind every page until the 3D loads. Pages are built once
 * and served at any hour, so the page itself can't know which light to show:
 * a small script in its head works that out before any picture is asked for,
 * and again beside the picture's empty frame, which it fills.
 */
import { PHASES, shiftFor, sunAt, type Phase } from "./daylight";
import { viewFor, type ViewId } from "./house";

/** Held until the script has chosen; also what a browser without scripts sees nothing of. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const TALL = "(max-aspect-ratio: 1/1)";

export const stillUrl = (view: ViewId, phase: Phase, tall = false) => `/house/${view}${tall ? "-tall" : ""}-${phase}.webp`;

export const phaseNow = (): Phase => {
  const now = Date.now();
  return forced(window.location.search) ?? sunAt(now + shiftFor(window.location.search, now)).phase;
};
/** "?poster=dusk", for taking the stills. */
export const forced = (search: string) => PHASES.find((p) => new URLSearchParams(search).get("poster") === p);

/** Runs where the picture is, once the parser has reached it. */
const FILL = "window.__still&&__still()";

export const HASHES = ["", "#entry", "#kitchen", "#den", "#bedroom", "#balcony", "#fridge", "#stove", "#fondue", "#things", "#home", "#wardrobe"];

/** The head script for a page: null for pages outside the house. */
export function stillScript(path: string): string | null {
  if (!viewFor(path, "")) return null;
  const views = Object.fromEntries(HASHES.map((h) => [h, viewFor(path, h)]).filter(([h, v], i) => !i || v !== viewFor(path, "")));
  return `(function(sun,shift,views){
var h=document.documentElement,q=location.search,n=Date.now(),p=/[?&]poster=(${PHASES.join("|")})/.exec(q);
p=p?p[1]:sun(n+shift(q,n)).phase;
var v=views[location.hash]||views[""],t=matchMedia("${TALL}").matches,u=function(t){return"/house/"+v+(t?"-tall-":"-")+p+".webp"};
h.dataset.phase=p;if(v!==views[""])h.dataset.arriving="";
var l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href=u(t);document.head.appendChild(l);
window.__still=function(){var i=document.querySelector(".c-house__still");if(!i)return;i.previousElementSibling.srcset=u(1);i.src=u(0)};
})(${sunAt.toString()},${shiftFor.toString()},${JSON.stringify(views)});`;
}
export const STILL_SCRIPTS = (path: string) => [stillScript(path), FILL].filter((s): s is string => !!s);

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
/**
 * The picture as markup, which React puts in once and then leaves alone: with
 * no phase, an empty frame for the script to fill, and dusk for a browser that
 * runs no scripts.
 */
export function stillHtml(view: ViewId, phase: Phase | null, alt: string, page: boolean): string {
  const picture = (wide: string, tall: string | null) =>
    `<picture><source media="${TALL}"${tall ? ` srcset="${tall}"` : ""} width="1100" height="1100"><img class="c-house__still" src="${wide}" alt="${escape(alt)}" width="${page ? 1300 : 2400}" height="1000" fetchpriority="high"></picture>`;
  if (phase) return picture(stillUrl(view, phase), stillUrl(view, phase, true));
  return `<noscript>${picture(stillUrl(view, "dusk"), stillUrl(view, "dusk", true))}</noscript>${picture(BLANK, null)}<script>${FILL}</script>`;
}
