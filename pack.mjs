import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const text = path => readFileSync(path, 'utf8');
const base64 = path => readFileSync(path).toString('base64');

// Bundle just the Three.js exports the scenes use. Keep the MIT notice in the page.
const three = await build({
  stdin: {
    contents: `export {
      Vector2, Vector3, Vector4, Matrix4, Quaternion, Scene, Group, Mesh,
      MeshBasicMaterial, WebGLRenderer, WebGLRenderTarget, PerspectiveCamera,
      OrthographicCamera, PlaneGeometry, InterleavedBuffer, InterleavedBufferAttribute,
      BufferGeometry, BufferAttribute, Float32BufferAttribute, IcosahedronGeometry,
      DataTexture, DepthTexture, ShaderMaterial, RGBAFormat, UnsignedByteType,
      UnsignedIntType, HalfFloatType, LinearFilter, LinearMipMapLinearFilter,
      RepeatWrapping, LessEqualCompare, DoubleSide, NormalBlending, AdditiveBlending,
      Raycaster, Plane, Points, DynamicDrawUsage, NoToneMapping
    } from 'three';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  legalComments: 'none',
  write: false,
  format: 'iife',
  globalName: 'THREE',
});

// The scene files share one closure. The view starts the app after both books load.
const sources = [
  'core', 'light', 'land', 'botany', 'joinery', 'buildings', 'gardens', 'craft',
  'trees', 'grove', 'baori', 'aegean', 'paradise', 'nile', 'shores', 'lake',
  'life', 'wildlife', 'sound', 'bower', 'folio', 'view',
];
const app = sources.map(name => `\n// — ${name} —\n${text(`src/${name}.js`)}`).join('\n');
const scripts = `<script>
/* ${text('node_modules/three/LICENSE')} */
${three.outputFiles[0].text}
</script>
<script>
(()=>{
${app}
})();
</script>`;

const faces = [
  ['Brush', 'brush', 'normal'],
  ['Garamond', 'roman', 'normal'],
  ['Garamond', 'italic', 'italic'],
];
const fonts = faces.map(([family, file, style]) => {
  const data = base64(`assets/fonts/${file}.woff2`);
  return `@font-face{font-family:${family};font-style:${style};font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2')}`;
}).join('\n');
const licences = `${text('assets/fonts/roman-LICENSE')}\n${text('assets/fonts/brush-LICENSE')}`;

// Covers double as full-size stills without WebGL. Order matches bookIndex in folio.js.
const covers = [
  'ember', 'lotus', 'helios', 'rivers', 'barque',
  'cloudbell', 'jade', 'teamill', 'moongate', 'stars',
].map(name => 'data:image/webp;base64,' + base64(`assets/covers/${name}.webp`));

const html = text('src/page.html')
  .replace('/*FONTS*/', () => `/* ${licences} */\n${fonts}`)
  .replace('<!--JS-->', () => scripts)
  .replace('/*FALLBACK*/[]', () => JSON.stringify(covers));
writeFileSync('index.html', html);
console.log(`Wrote index.html (${Math.round(Buffer.byteLength(html) / 1024)} KiB)`);
