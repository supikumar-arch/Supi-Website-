# Dr. Supi Kumar: Academic Portfolio Website

A fast, single-page portfolio with no frameworks and no build step. Every file sits in this one folder.

## Run it
Open `index.html` in any modern browser. That's it.

## Publish on GitHub Pages
1. Create a new public repository (for example `supikumar.github.io` for a root address).
2. Upload **all files in this folder** to the repository root (keep `.nojekyll`).
3. In the repository go to **Settings > Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute your site is live. Put that address into the `canonical` tag near the top of `index.html`.

## Edit your content
- **Text:** everything is in `index.html`, organised by numbered comment blocks (HERO, ABOUT ME, EDUCATION ...).
- **Placeholders:** search `index.html` for `PLACEHOLDER` to find every item still waiting for your details
  (paper titles, journal articles, books, patents, grants, certifications, FDPs, testimonials, gallery photos, social links).
- **Social links:** replace `href="#"` with your profile URL and delete the `data-ph` attribute.
- **Statistics:** set the number in `data-count="..."`. An empty value shows a dash.
- **Skill bars:** set `data-level="0-100"`.
- **Typing words, email, form service:** `CONFIG` at the top of `script.js`.
- **Colours and fonts:** the `:root` block at the top of `style.css` (dark theme just below it).
- **CV:** replace `cv.pdf` with a new file of the same name. Also replace `resume-thumbnail.png` if you like.
- **Photos:** replace `profile.jpg` (3:4 portrait) and `profile-square.jpg` (square). Add gallery photos by copying the
  first gallery button in `index.html` and pointing it at your new image files.

## Receive contact-form messages directly (optional)
By default the form opens the visitor's email app. To receive messages without that step, create a free form
at a service such as Formspree, then paste its endpoint URL into `CONFIG.formEndpoint` in `script.js`.

## Files
| File | Purpose |
|---|---|
| index.html | Page content and structure |
| style.css | All styles, light and dark themes |
| script.js | Animations, theme toggle, menu, counters, lightbox, form |
| cv.pdf | Downloadable CV |
| profile.jpg, profile-square.jpg | Your photographs |
| gallery-conference.jpg, gallery-conference-thumb.jpg | Gallery photo (full size and preview) |
| resume-thumbnail.png | Preview of the CV's first page |
| og-image.jpg | Preview image when the link is shared on social media |
| favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png, logo.png | Site icons |
| site.webmanifest | Lets phones add the site to the home screen |
| robots.txt, .nojekyll | Search engine and GitHub Pages settings |

Fonts (Newsreader and Figtree, SIL Open Font License) are embedded inside `style.css`, so they also work when you open the page straight from your computer.
Icons are from Font Awesome Free (CC BY 4.0), embedded as inline SVG inside `index.html`.
