# Creative Enterprises website

The website of Creative Enterprises, Pune, a maker of trolleys, storage carts and metal shoe racks. Visitors can browse 46 products, size a product in 3D, and send an enquiry on WhatsApp or by email.

![Home page with the 3D platform trolley](docs/home.webp)

![Size maker with the 3D model and sliders](docs/size-maker.webp)

## What is on the site

- A 3D platform trolley on the home page that folds, loads and changes colour
- A product catalogue with ranges, search and sorting, and a page for each of the 46 products
- A scroll animation that shows a trolley being cut, bent, coated and assembled
- A size maker for seven kinds of product
- Customer reviews, videos, common questions, a map and a brochure
- An enquiry form that writes the message and opens WhatsApp or email

The site also works on phones, for visitors who turn animations off, and on devices without 3D support.

## Run it on your computer

There is nothing to install.

1. Click **Code**, then **Download ZIP**, or clone the repository:
   ```
   git clone https://github.com/Nikhil7353/Creative-enterprices-Website.git
   ```
2. If you downloaded the ZIP, extract it first. The page looks broken if you open it from inside the ZIP.
3. Double-click `index.html`.

You need an internet connection for the fonts, the map and the videos.

## Admin page

The admin page is at `/admin` on the Netlify website. It changes products, prices, photos, reviews, questions, the notice line and the business details (phone, WhatsApp, email, address, map, opening hours, social links, GST number and about text), and lists the enquiries that visitors opened in WhatsApp or email. A change shows on the website without a new deploy.

**Set the password once:**

1. In Netlify, open the project, then **Project configuration** and **Environment variables**.
2. Add `ADMIN_PASSWORD` with a password of at least 10 characters. Never write it in this repository, which is public.
3. Open **Deploys**, choose **Trigger deploy**, then **Deploy project**.

Changing the password the same way signs everyone out.

**How it works:** changes, photos and enquiries are kept in Netlify Blobs. `netlify/functions/site.mjs` lays the changes over `js/data.js` and answers for `/js/data.js`, `/product/*`, `/sitemap.xml` and `/media/*`. On any other host, or when you open `index.html` from a folder, the site shows the content of `js/data.js` and there is no admin page.

To run it on your computer, put `ADMIN_PASSWORD=...` in a file named `.env` (git ignores it), then run `npm install` and `npx netlify-cli dev`.

## Folders

| Path | What it holds |
| --- | --- |
| `index.html` | The home page |
| `product/` | The 46 product pages. A script writes these, so do not edit them by hand |
| `css/style.css` | All the styling |
| `js/data.js` | Products, prices and specifications |
| `js/shared.js` | Enquiry list, product cards and the header |
| `js/app.js` | Catalogue and enquiry form |
| `js/pick.js`, `css/pick.css` | Dropdowns, used by the website and the admin page |
| `js/item.js` | Product page |
| `js/maker.js` | Size maker: products, slider limits and options |
| `js/scenes.js` | 3D models and scenes |
| `js/motion.js` | Scroll and entrance animations |
| `js/three.min.js` | The three.js library, version r149 |
| `img/p/` | Product photos |
| `img/c/` | The same photos trimmed for the product cards |
| `assets/pdf/` | Brochure |
| `admin/` | The admin page |
| `netlify/` | The server side of the admin page: sign-in, saving, photos and enquiries |
| `netlify.toml` | Netlify settings |
| `tools/page.js` | The template of a product page |
| `tools/build.js` | Writes the product pages and `sitemap.xml` |
| `vercel.json` | Vercel settings, and the old page addresses sent to the new ones |
| `.vercelignore` | Files that Vercel leaves out of the live site |
| `_redirects` | The same old addresses for Netlify |

## Change the starting content

Use the admin page for everyday changes. A product that was changed there keeps the admin's version, whatever this file says.

1. Open `js/data.js` and find the line for the product.
2. Edit it. Write a price as a plain number, such as `price: 4500`. Use `price: null` to show "Ask for price".
3. Update the product pages. This needs [Node.js](https://nodejs.org):
   ```
   node tools/build.js
   ```
4. Commit and push all the changed files.

To add a product, copy a line in `js/data.js`, give it a new `id`, and save its photo as `img/p/<id>.webp` and a copy for the card as `img/c/<id>.webp`.

Run the same command after changing the header, the footer or the size maker section in `index.html`, because the product pages copy them.

## Put it online

The site is made of plain files and has no build command. The admin page needs Netlify and the `ADMIN_PASSWORD` variable.

**Vercel** (the website only, without the admin page): sign in with GitHub, choose **Add New**, then **Project**, and import this repository. The settings come from `vercel.json`, so leave everything as it is and press **Deploy**. Every push to `main` then updates the live site.

**Netlify:** add a new project from this repository, leave the build command empty, and set the publish directory to `.` (a single dot).

**Render:** create a Static Site from this repository, leave the build command empty, and set the publish directory to `.`. Render does not read `_redirects` or `vercel.json`, so add those redirects in the Render dashboard.

The page addresses, `sitemap.xml` and `robots.txt` use `https://creativenterprisesindia.in`. If the domain changes, update it in `tools/build.js`, `index.html` and `robots.txt`, then run `node tools/build.js`.

## Contact

Creative Enterprises, Gat No. 1323/1, Matruchaya Building, Zenda Chowk, Kudalwadi, Chikhali, Pune 411062

Phone and WhatsApp: +91 85304 42227
