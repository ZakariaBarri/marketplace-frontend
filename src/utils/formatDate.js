/* ─────────────────────────────────────────────────────────────────────────────
   utils/formatDate.js  — Human-readable date formatting

   timeAgo(dateStr)
     "just now" | "3 minutes ago" | "2 hours ago" | "yesterday" |
     "5 days ago" | "3 weeks ago" | "2 months ago" | "Jan 14, 2025"

   formatDate(dateStr)
     "January 14, 2025"

   Both functions are null-safe: return "" on bad/missing input.
───────────────────────────────────────────────────────────────────────────── */

const MINUTE = 60;
const HOUR   = 60  * MINUTE;
const DAY    = 24  * HOUR;
const WEEK   =  7  * DAY;
const MONTH  = 30  * DAY;
const YEAR   = 365 * DAY;

/**
 * Returns a relative time string like "3 minutes ago" or "Jan 14, 2025"
 * for dates older than 6 months.
 *
 * @param {string|number|Date|null|undefined} dateStr
 * @returns {string}
 */
export function timeAgo(dateStr) {
  if (!dateStr) return "";

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";

  const now     = Date.now();
  const seconds = Math.floor((now - date.getTime()) / 1000);

  // Future dates → just show the formatted date
  if (seconds < 0) return formatDate(dateStr);

  if (seconds < 45)          return "à l'instant";
  if (seconds < MINUTE * 2)  return "il y a 1 minute";
  if (seconds < HOUR)        return `il y a ${Math.floor(seconds / MINUTE)} minutes`;
  if (seconds < HOUR * 2)    return "il y a 1 heure";
  if (seconds < DAY)         return `il y a ${Math.floor(seconds / HOUR)} heures`;
  if (seconds < DAY * 2)     return "hier";
  if (seconds < WEEK)        return `il y a ${Math.floor(seconds / DAY)} jours`;
  if (seconds < WEEK * 2)    return "il y a 1 semaine";
  if (seconds < MONTH)       return `il y a ${Math.floor(seconds / WEEK)} semaines`;
  if (seconds < MONTH * 2)   return "il y a 1 mois";
  if (seconds < YEAR)        return `il y a ${Math.floor(seconds / MONTH)} mois`;

  // Older than a year → absolute date
  return formatDate(dateStr);
}

/**
 * Returns a long-form date string like "January 14, 2025".
 *
 * @param {string|number|Date|null|undefined} dateStr
 * @returns {string}
 */
export function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("fr-FR", {
    year:  "numeric",
    month: "long",
    day:   "numeric",
  });
}

/**
 * Returns a short date like "Jan 14".
 *
 * @param {string|number|Date|null|undefined} dateStr
 * @returns {string}
 */
export function formatShortDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });
}
