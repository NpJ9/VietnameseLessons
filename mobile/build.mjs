// Copies the website (one folder up) into www/, ready for `cap sync`, and adds the native layer.
// The scripts and lessons are packed into a few files: inside an app each file is fetched through the
// phone's own code, and seventy of them at once held up the opening screen.
//   node build.mjs             the real app
//   node build.mjs --no-sync   without the progress database: use this for every test build,
//                              or trying things out would change your real progress
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const HERE = dirname(fileURLToPath(import.meta.url));

// Everything the pages load. Not tests.html, server.py, tools/ or the notes.
const PARTS = ['index.html', 'css', 'fonts', 'img', 'data/words.txt', 'data/stories.txt', 'data/story-words.txt'];

function replaceOnce(text, find, put) {
  if (text.split(find).length !== 2) throw new Error(`index.html should contain this exactly once: ${find}`);
  return text.replace(find, put);
}

// { 'data/units.json': …, 'data/lessons/u01-l01.json': … }, by the address js/content.js asks for
async function packedData(site) {
  const read = async (url) => [url, JSON.parse(await readFile(join(site, url), 'utf8'))];
  const units = await read('data/units.json');
  return Object.fromEntries([units, ...await Promise.all(units[1].units.flatMap((u) => u.lessons).map((id) => read(`data/lessons/${id}.json`)))]);
}

export async function buildWeb({ site = join(HERE, '..'), out = join(HERE, 'www'), sync = true } = {}) {
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, 'data'), { recursive: true });
  await Promise.all(PARTS.map((p) => cp(join(site, p), join(out, p), { recursive: true })));

  let html = await readFile(join(out, 'index.html'), 'utf8');
  html = replaceOnce(html, '<link rel="stylesheet" href="css/style.css" />', '<link rel="stylesheet" href="css/style.css" />\n    <link rel="stylesheet" href="native.css" />');
  html = replaceOnce(html, '<script type="module" src="js/app.js"></script>', '<script type="module" src="native.js"></script>\n    <script type="module" src="js/app.js"></script>');
  await writeFile(join(out, 'index.html'), html);

  await cp(join(HERE, 'src/native.css'), join(out, 'native.css'));
  await build({
    entryPoints: { native: join(HERE, 'src/native.js'), 'js/app': join(site, 'js/app.js') },
    outdir: out, chunkNames: 'js/[name]-[hash]', bundle: true, splitting: true, format: 'esm', charset: 'utf8',
    target: ['chrome111', 'safari16'], minify: true, logLevel: 'warning',
    plugins: [{
      name: 'site',
      setup(b) {
        b.onResolve({ filter: /^packed-data$/ }, () => ({ path: 'packed-data', namespace: 'packed' }));
        b.onLoad({ filter: /.*/, namespace: 'packed' }, async () => ({ loader: 'json', contents: JSON.stringify(await packedData(site)) }));
        if (!sync) b.onLoad({ filter: /[\\/]js[\\/]config\.js$/ }, () => ({ contents: "export const SUPABASE_URL = '', SUPABASE_KEY = '';" })); // a test build: no database
      },
    }],
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sync = !process.argv.includes('--no-sync');
  await buildWeb({ sync });
  console.log(`www/ is ready${sync ? '' : ' (test build, no database)'}.`);
}
