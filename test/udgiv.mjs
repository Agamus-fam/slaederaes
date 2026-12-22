// Kør før hver udgivelse: giver alle filer et nyt versionsnummer, så ingen telefon blander gamle og nye filer.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const v = Date.now().toString(36), f = new URL('../index.html', import.meta.url), imports = { three: './vendor/three.module.js' };
for (const n of readdirSync(new URL('../js/', import.meta.url))) if (n.endsWith('.js')) imports['./js/' + n] = `./js/${n}?v=${v}`;
writeFileSync(f, readFileSync(f, 'utf8').replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${JSON.stringify({ imports })}</script>`).replace(/style\.css(\?v=\w+)?"/, `style.css?v=${v}"`).replace(/<script type="module".*?<\/script>/s, `<script type="module">import './js/main.js';</script>`)); console.log(v);

// effekterne stod engang stille i hele løb, fordi linjen her røg ud
if (!(await import('fs')).readFileSync(new URL('../js/main.js', import.meta.url), 'utf8').includes('R.fx.update(')) { console.error('FEJL: R.fx.update mangler i raceFrame'); process.exit(1); }
