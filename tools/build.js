// Writes product/<name>.html for every product in js/data.js, plus sitemap.xml.
// Run "node tools/build.js" after changing a product, a price, the header or the footer.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(dir, f), 'utf8'), SITE = 'https://creativenterprisesindia.in';
const box = vm.createContext({ module: {} });
vm.runInContext(['data', 'shared', 'item'].map(f => read(`js/${f}.js`)).join('\n') + '\nthis.out = { PRODUCTS, RANGES, Item };', box);
const { PRODUCTS, RANGES, Item } = box.out;
const maker = vm.runInNewContext(read('js/maker.js').match(/const RANGE = [^\n]*\n\s*const ONLY = [^\n]*\n\s*const typeFor = [^\n]*/)[0] + '\ntypeFor');
const home = read('index.html');
const from = (a, b) => { const i = home.indexOf(a); return home.slice(i, home.indexOf(b, i) + b.length); };
const up = s => s.replace(/(src|href)="(img|assets|css)\//g, '$1="../$2/').replace(/href="#/g, 'href="../index.html#');
const header = up(from('<header', '</header>')), footer = up(from('<footer class="foot">', '</footer>')), dock = from('<div class="dock">', '</div>'), size = up(from('<section class="custom"', '</section>'));
const fonts = home.match(/<link rel="preconnect"[\s\S]*?rel="stylesheet" href="https[^>]*>/)[0];
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

fs.mkdirSync(path.join(dir, 'product'), { recursive: true });
for (const p of PRODUCTS) {
  const range = RANGES.find(r => r[0] === p.range)[1], url = `${SITE}/product/${p.id}`, load = p.spec['Load capacity'];
  const about = `${p.name} made in Pune by Creative Enterprises. ${p.text}${load ? ` Carries ${load}.` : ''}${p.price ? ` ₹${p.price.toLocaleString('en-IN')}.` : ''}`;
  const data = [
    { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.text, image: `${SITE}/img/p/${p.id}.webp`, url, category: range, ...(p.spec.Model && { model: p.spec.Model }), ...(p.spec.Material && { material: p.spec.Material }), brand: { '@type': 'Brand', name: 'Creative Enterprises' }, ...(p.price && { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', url, seller: { '@type': 'Organization', name: 'Creative Enterprises' } } }) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Products', `${SITE}/#products`], [range, `${SITE}/#products-${p.range}`], [p.name, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ];
  const type = maker(p);
  fs.writeFileSync(path.join(dir, 'product', `${p.id}.html`), `<!DOCTYPE html>
<html lang="en-IN" data-root="../">
<head>
<meta charset="utf-8">
<title>${p.name} in Pune | Creative Enterprises</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(p.name)}"><meta property="og:description" content="${esc(p.text)}"><meta property="og:image" content="${SITE}/img/p/${p.id}.webp"><meta property="og:url" content="${url}"><meta property="og:type" content="website">
<meta name="theme-color" content="#2c2f86">
<link rel="icon" href="../img/logo.webp">
${fonts}
<link rel="stylesheet" href="../css/style.css">
<script type="application/ld+json">${JSON.stringify(data)}</script>
</head>
<body class="item" data-item="${p.id}">
<a class="skip" href="#main">Skip to the product</a>

${header}

<main id="main">
${Item.html(p, type ? size : '')}
</main>

${footer}

${dock}

<script src="../js/data.js"></script>
<script src="../js/shared.js"></script>
${type ? '<script src="../js/maker.js"></script>\n' : ''}<script src="../js/item.js"></script>
${type ? '<script src="../js/three.min.js" defer></script>\n<script src="../js/scenes.js" defer></script>\n' : ''}</body>
</html>
`);
}
fs.writeFileSync(path.join(dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...PRODUCTS.map(p => `product/${p.id}`)].map(u => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${PRODUCTS.length} product pages written`);
