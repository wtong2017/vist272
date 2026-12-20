# VIST 272 — Visual Computing

A responsive course website for VIST 272, with the official course description and Fall 2026 meeting schedule.

## Site contents

- Texas A&M University course description, linked to the official Undergraduate Catalog
- Course overview and visual-computing topics
- Seven browser demos, one for each assignment concept
- Interactive monthly Fall 2026 lecture and lab calendar with a downloadable iCalendar file
- TAMU Office of the Registrar links for semester dates, no-class days, and the redefined day

The design uses TAMU's Aggie Maroon web palette and recommended typefaces. It is a course site, not an official university unit website, and does not reproduce university logo artwork. See the [TAMU web branding guidance](https://marcomm.tamu.edu/creative-platform/visual-style/web-branding/) and [Aggie brand fonts](https://marcomm.tamu.edu/creative-platform/visual-style/aggie-brand-fonts/).

The course description links to the [Texas A&M Undergraduate Catalog](https://catalog.tamu.edu/undergraduate/course-descriptions/vist/). The assignment gallery provides browser-only examples without publishing assignment instructions or source-material links. Course programming uses Python p5; the JavaScript sketches are only lightweight previews.

The class calendar uses the supplied weekly meeting times, bounded by TAMU's August 24 first day and December 3 last day of Fall 2026 classes. Official holidays and the December 1 redefined Friday schedule override the weekly pattern. The TAMU Fall 2026 Semester-at-a-Glance lists November 27 as a no-class Thanksgiving day, but its current PDF URL is unavailable; the site flags that date for confirmation.

Calendar topics follow the Fall 2025 syllabus by semester week; lab topics also draw on available Python p5 practical materials. The same weekly topic is shown for each meeting of that type, including redefined days. Topics and their source are also included in the iCalendar download.

## Development

This is a static site. Open `index.html` in a browser or serve the repository root with any static file server. No build step or package installation is required.
