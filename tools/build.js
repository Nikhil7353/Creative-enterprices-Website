// Writes product/<name>.html for every product in js/data.js, plus sitemap.xml.
// Run "node tools/build.js" after changing a product, a price, the header or the footer.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..');
const { PRODUCTS, html, sitemap } = require('./page.js')(f => fs.readFileSync(path.join(dir, f), 'utf8'));
fs.mkdirSync(path.join(dir, 'product'), { recursive: true });
for (const p of PRODUCTS) fs.writeFileSync(path.join(dir, 'product', `${p.id}.html`), html(p));
fs.writeFileSync(path.join(dir, 'sitemap.xml'), sitemap);
console.log(`${PRODUCTS.length} product pages written`);
