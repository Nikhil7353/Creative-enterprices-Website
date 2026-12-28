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

## Folders

| Path | What it holds |
| --- | --- |
| `index.html` | The home page |
| `product/` | The 46 product pages. A script writes these, so do not edit them by hand |
| `css/style.css` | All the styling |
| `js/data.js` | Products, prices and specifications |
| `js/shared.js` | Enquiry list, product cards and the header |
| `js/app.js` | Catalogue and enquiry form |
| `js/item.js` | Product page |
| `js/maker.js` | Size maker: products, slider limits and options |
| `js/scenes.js` | 3D models and scenes |
| `js/motion.js` | Scroll and entrance animations |
| `js/three.min.js` | The three.js library, version r149 |
| `img/p/` | Product photos |
| `img/c/` | The same photos trimmed for the product cards |
| `assets/pdf/` | Brochure |
| `tools/build.js` | Writes the product pages and `sitemap.xml` |
| `vercel.json` | Vercel settings, and the old page addresses sent to the new ones |
| `.vercelignore` | Files that Vercel leaves out of the live site |
| `_redirects` | The same old addresses for Netlify |

## Change a product or a price

1. Open `js/data.js` and find the line for the product.
2. Edit it. Write a price as a plain number, such as `price: 4500`. Use `price: null` to show "Ask for price".
3. Update the product pages. This needs [Node.js](https://nodejs.org):
   ```
   node tools/build.js
   ```
4. Commit and push all the changed files.

To add a product, copy a line in `js/data.js`, give it a new `id`, and save its photo as `img/p/<id>.webp` and a copy for the card as `img/c/<id>.webp`. Then update the "46 products" text in `index.html` if the total changes.

Run the same command after changing the header, the footer or the size maker section in `index.html`, because the product pages copy them.

## Put it online

The site is made of plain files. It has no build command, no database and no environment variables.

**Vercel:** sign in with GitHub, choose **Add New**, then **Project**, and import this repository. The settings come from `vercel.json`, so leave everything as it is and press **Deploy**. Every push to `main` then updates the live site.

**Netlify:** add a new project from this repository, leave the build command empty, and set the publish directory to `.` (a single dot).

**Render:** create a Static Site from this repository, leave the build command empty, and set the publish directory to `.`. Render does not read `_redirects` or `vercel.json`, so add those redirects in the Render dashboard.

The page addresses, `sitemap.xml` and `robots.txt` use `https://creativenterprisesindia.in`. If the domain changes, update it in `tools/build.js`, `index.html` and `robots.txt`, then run `node tools/build.js`.

## Contact

Creative Enterprises, Gat No. 1323/1, Matruchaya Building, Zenda Chowk, Kudalwadi, Chikhali, Pune 411062

Phone and WhatsApp: +91 85304 42227
