// Kør før hver udgivelse: giver alle filer et nyt versionsnummer, så ingen telefon blander gamle og nye filer.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const v = Date.now().toString(36), f = new URL('../index.html', import.meta.url), imports = { three: './vendor/three.module.js' };
for (const n of readdirSync(new URL('../js/', import.meta.url))) if (n.endsWith('.js')) imports['./js/' + n] = `./js/${n}?v=${v}`;
writeFileSync(f, readFileSync(f, 'utf8').replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${JSON.stringify({ imports })}</script>`).replace(/style\.css(\?v=\w+)?"/, `style.css?v=${v}"`).replace(/<script type="module".*?<\/script>/s, `<script type="module">import './js/main.js';</script>`)); console.log(v);
