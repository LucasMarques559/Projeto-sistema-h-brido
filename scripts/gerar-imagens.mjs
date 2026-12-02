/**
 * Gera as imagens do FocoApp a partir de um único desenho em SVG:
 *  - resources/icone.svg          (desenho original, 1024x1024)
 *  - resources/icon-only.png      (ícone completo, 1024x1024)
 *  - resources/icon-foreground.png e icon-background.png (ícone adaptativo do Android)
 *  - resources/splash.png e splash-dark.png (2732x2732)
 *  - public/favicon.png e public/assets/icon/icon.png (navegador e PWA)
 *
 * Depois, o @capacitor/assets usa a pasta resources/ para criar os ícones
 * e a splash do Android: npm run imagens
 *
 * Uso: node scripts/gerar-imagens.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pastaRecursos = join(raiz, 'resources');
const pastaPublica = join(raiz, 'public');

const INDIGO = '#4F46E5';
const INDIGO_ESCURO = '#3730A3';
const VERDE_AGUA = '#14B8A6';
const BRANCO = '#FFFFFF';
const FUNDO_SPLASH_CLARO = '#F4F5FB';
const FUNDO_SPLASH_ESCURO = '#121212';

/**
 * Alvo com "check", desenhado em torno do ponto (0, 0) com raio 340.
 * A escala permite reduzir o desenho para a área segura do ícone adaptativo.
 */
function alvo(escala = 1) {
  return `
  <g transform="translate(512 512) scale(${escala})">
    <circle r="340" fill="${BRANCO}"/>
    <circle r="262" fill="${INDIGO}"/>
    <circle r="184" fill="${BRANCO}"/>
    <circle r="106" fill="${INDIGO}"/>
    <!-- contorno branco por baixo do check para separá-lo dos anéis -->
    <path d="M-120 10 L-30 100 L170 -110" fill="none" stroke="${BRANCO}"
          stroke-width="120" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-120 10 L-30 100 L170 -110" fill="none" stroke="${VERDE_AGUA}"
          stroke-width="72" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

/** Fundo índigo com um leve degradê. */
function fundoIndigo() {
  return `
  <defs>
    <linearGradient id="degrade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${INDIGO}"/>
      <stop offset="1" stop-color="${INDIGO_ESCURO}"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#degrade)"/>`;
}

function svg(conteudo, tamanho = 1024) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 1024 1024">${conteudo}
</svg>
`;
}

// Ícone completo: fundo índigo + alvo
const svgIcone = svg(fundoIndigo() + alvo(0.92));
// Frente do ícone adaptativo: só o alvo, reduzido para caber na área segura (66%)
const svgFrente = svg(alvo(0.6));
// Fundo do ícone adaptativo: só o índigo
const svgFundo = svg(fundoIndigo());
// Ícone com cantos arredondados, usado no favicon e no centro da splash
const svgArredondado = svg(`
  <defs>
    <clipPath id="cantos"><rect width="1024" height="1024" rx="224"/></clipPath>
  </defs>
  <g clip-path="url(#cantos)">${fundoIndigo()}${alvo(0.92)}</g>`);

async function png(svgTexto, destino, tamanho) {
  await sharp(Buffer.from(svgTexto), { density: 72 * (tamanho / 1024) })
    .resize(tamanho, tamanho)
    .png()
    .toFile(destino);
  console.log(`gerado: ${destino.replace(raiz, '.')} (${tamanho}x${tamanho})`);
}

async function splash(corFundo, destino) {
  const TAMANHO = 2732;
  const LOGO = 820;
  const logo = await sharp(Buffer.from(svgArredondado), { density: 72 * (LOGO / 1024) })
    .resize(LOGO, LOGO)
    .png()
    .toBuffer();
  await sharp({
    create: { width: TAMANHO, height: TAMANHO, channels: 4, background: corFundo },
  })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(destino);
  console.log(`gerado: ${destino.replace(raiz, '.')} (${TAMANHO}x${TAMANHO})`);
}

await mkdir(pastaRecursos, { recursive: true });
await mkdir(join(pastaPublica, 'assets', 'icon'), { recursive: true });

await writeFile(join(pastaRecursos, 'icone.svg'), svgIcone);
await png(svgIcone, join(pastaRecursos, 'icon-only.png'), 1024);
await png(svgFrente, join(pastaRecursos, 'icon-foreground.png'), 1024);
await png(svgFundo, join(pastaRecursos, 'icon-background.png'), 1024);
await splash(FUNDO_SPLASH_CLARO, join(pastaRecursos, 'splash.png'));
await splash(FUNDO_SPLASH_ESCURO, join(pastaRecursos, 'splash-dark.png'));
await png(svgArredondado, join(pastaPublica, 'favicon.png'), 64);
await png(svgArredondado, join(pastaPublica, 'assets', 'icon', 'icon.png'), 512);
