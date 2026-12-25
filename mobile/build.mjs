// Copies the website (one folder up) into www/, ready for `cap sync`, and adds the native layer.
//   node build.mjs             the real app
//   node build.mjs --no-sync   without the progress database: use this for every test build,
//                              or trying things out would change your real progress
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const HERE = dirname(fileURLToPath(import.meta.url));

// Everything the pages load. Not tests.html, server.py, tools/ or the notes.
const PARTS = ['index.html', 'css', 'fonts', 'img', 'js', 'data/units.json', 'data/words.txt', 'data/lessons'];

function replaceOnce(text, find, put) {
  if (text.split(find).length !== 2) throw new Error(`index.html should contain this exactly once: ${find}`);
  return text.replace(find, put);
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
  await build({ entryPoints: [join(HERE, 'src/native.js')], outfile: join(out, 'native.js'), bundle: true, format: 'esm', target: ['chrome111', 'safari16'], minify: true, logLevel: 'warning' });

  if (!sync) await writeFile(join(out, 'js/config.js'), "// A test build: no database.\nexport const SUPABASE_URL = '';\nexport const SUPABASE_KEY = '';\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sync = !process.argv.includes('--no-sync');
  await buildWeb({ sync });
  console.log(`www/ is ready${sync ? '' : ' (test build, no database)'}.`);
}
