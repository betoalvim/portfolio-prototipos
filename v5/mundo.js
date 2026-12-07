/* v5: a cidade feita de emaranhado de linhas.
   A mecânica é a da v4 (mundo em toro, dobra côncava/convexa, precipício com queda); a pele é outra:
   nada de face pintada, só traços de caneta gerados aqui e desenhados como instâncias (um quadrilátero por traço). */
import * as THREE from './lib/three.module.min.js';
const C = window.Conteudo, { TOP, PONTOS } = C;

/* ================= PARÂMETROS (ajuste aqui ou ao vivo em window.__proto.P) ================= */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRACO = matchMedia('(pointer: coarse)').matches;
const Q = new URLSearchParams(location.search);
const P = {
  // --- mundo (estrutural: só vale ao recarregar) ---
  T: 140, CELL: 1.75,
  // --- dobra (igual à v4) ---
  HINGE: 15, R: 14, A_REST: RM ? 0 : 62, A_GO: RM ? 0 : 172, FOLD_SPEED: 9, FOLD_UP: 1.0, FOLD_DOWN: .1,
  SWING: RM ? 0 : 46, SWING_LUGAR: RM ? 0 : 16, SWING_K: .9, SWING_BACK: .22,
  CONVEXO: RM ? 0 : .3, A_CONVEXO: 105, PRECIPICIOS: 1, BORDA_A: RM ? 0 : 84, BORDA_R: 4.2, BORDA_VE: 44, BORDA_PERTO: 15,
  QUEDA_T: 1.35, QUEDA_ALT: .5, QUEDA_PITCH: 74, QUEDA_POUSO: 4, QUEDA_SAIDA: 5, QUEDA_GUIA: .4,
  // --- navegação (igual à v4; a roda mudou de papel) ---
  DRAG_GAIN: 1, DRAG_LOCAL: true,   // DRAG_LOCAL (novo): o ponto do chão agarrado fica sob o dedo (conta exata por raio). false = conta da v4, ganho medido só no foco; com a câmera mais baixa o chão longe do foco escorregava do dedo
  FRICTION: 1.7, MAX_SPEED: 26, KEY_ACC: 42, TAP_PX: 10, TAP_MS: 500,
  // --- câmera (igual à v4) ---
  CAM_DIST: 16, CAM_DIST_RETRATO: 19, PITCH_REST: 27, PITCH_GO: RM ? 27 : 23,   // v4: 18, 21, 39. Desceu: a referência é vista da rua, com as torres subindo
  LOOK_REST: 3.5, LOOK_RETRATO: 3, LOOK_GO: 13, LOOK_UP: RM ? 0 : 5.5, FOV: 50, FOV_RETRATO: 64,
  CAM_K: RM ? 60 : 8, GAZE_MIN: 5, GAZE_FULL: 16, GAZE_UP: .9, GAZE_DOWN: .55, BANK: RM ? 0 : .0052, BANK_MAX: .075, YAW: RM ? 0 : .0045, YAW_MAX: .08,
  AIM_Y: .56, AIM_R: .3, HIT_MIN: 48,
  FOG0: 40, FOG1: 67, SHIFT: 34,
  // --- NOVO: zoom (rolar mergulha no emaranhado) ---
  RODA: .0013,            // fração de zoom por unidade de rolagem; rolar para baixo mergulha (negativo inverte)
  PINCA: .9,              // sensibilidade da pinça (dois dedos)
  ZOOM_K: RM ? 60 : 5,    // rapidez com que o zoom alcança o alvo (1/s)
  ZOOM_DIST: .3,          // distância da câmera no zoom máximo (fração de CAM_DIST)
  ZOOM_PITCH: 20,         // no zoom máximo a câmera desce para perto da rua (graus)
  ZOOM_OLHA: 1.1,         // e ergue o olhar esta altura (u); com um totem aceso, olha para a placa dele
  // --- zoom para fora (04/12): o zoom vai de -1 (todo afastado) a 1 (mergulho); 0 é o repouso de antes, sem mudança ---
  FORA_DIST: 1.9,         // todo afastado, a câmera fica a esta fração da distância de repouso (16 u -> 30,4 u)
  FORA_PITCH: 35,         // e sobe para este ângulo (graus)
  FORA_SHIFT: .4,         // a janela da névoa recua esta fração para o chão perto da câmera não sumir
  // --- abertura (04/12): começa enquadrada no totem do Beto e recua sozinha até o repouso ---
  ABRE_ZOOM: RM || Q.has('quieto') ? 0 : .56, ABRE_RETRATO: 1.45,   // zoom em que a visita começa (0 = já no repouso); em pé a tela é estreita e a câmera começa mais perto
  ABRE_PAUSA: .8,         // segura este tempo no totem antes de recuar (s)
  ABRE_K: 1.5,            // rapidez do recuo (1/s); qualquer gesto da pessoa devolve o zoom ao ritmo normal
  ZOOM_IMA: 3,            // quanto o mergulho puxa o foco para o ponto aceso (ou para o chão sob o cursor)
  MIRA_Z: 1.3,            // o foco para este tanto antes do totem
  // --- totem (04/12): marco vertical no lugar do novelo; o menu leva a câmera até ele ---
  TOTEM_ALT: 6.4,         // altura do totem de tópico (u, estrutural)
  TOTEM_PLACA: 3,         // lado da placa do totem de tópico (u, estrutural)
  TOTEM_CLIENTE: .56,     // o totem de cliente é esta fração do de tópico (estrutural)
  VIAGEM_T0: 1.2, VIAGEM_T1: 1.8,   // duração da viagem do menu até o totem (s): a mais curta e a mais longa
  VIAGEM_ALT: 1,          // no meio da viagem a câmera se afasta este tanto a mais (fração da distância)
  VIAGEM_PITCH: 50,       // e sobe para este ângulo (graus): passa por cima das torres e o papel desdobra
  // --- rodada 3 (04/12): clique num totem de longe nunca abre a tela direto; primeiro a câmera viaja até ele ---
  ABRE_AO_CHEGAR: true,   // true = chegando ao totem clicado, a tela abre sozinha; false = a câmera para e espera o segundo clique (como no menu)
  CHEGA_PAUSA: .3,        // com ABRE_AO_CHEGAR: quanto a câmera fica parada no totem antes de a tela abrir (s)
  SETA_FOLGA: 1.2,        // a seta do rótulo aponta o lado do totem (esquerda/direita da câmera); dentro desta folga (u) ela não troca, para não piscar
  // --- sinal: o que acende em volta do totem (hover, mira, foco) ---
  SINAL_PX: 90,           // distância (px) da borda do totem em que o cursor já o acorda (antes: 130 px do centro do nó)
  SINAL_R: 5.2,           // raio (u) do emaranhado que responde ao sinal
  SINAL_TREME: RM ? 0 : .045,   // tremor das linhas acesas (u)
  REV0: .34, REV1: .7,    // faixa de zoom em que o emaranhado em volta do totem aceso se abre em clareira
  CLAREIRA: 2.5,          // raio da clareira (u)
  PRACA: 3.5,             // respiro a mais em volta do totem de tópico (u, estrutural)
  // --- NOVO: traço ---
  DENS: 1,                // densidade geral de traços (estrutural)
  VERT: 12, HORZ: 1.8,     // riscos verticais por unidade de largura de fachada; horizontais por unidade de altura (estrutural)
  ESP: 1,                 // espessura geral da caneta (estrutural)
  EXCESSO: 1,             // quanto o traço passa do canto (estrutural)
  DESVIO: .045,           // desvio de mão em cada ponta (u, estrutural)
  ALT_TORRE: 17,          // altura extra das torres (u, estrutural)
  W_REF: 19,              // distância em que a espessura nominal vale 1:1; mais perto engrossa, mais longe afina
  W_MIN: .62, W_MAX: 1.35, // limites desse ganho
  LOD0: 24, LOD1: 62, LOD_LONGE: .45,   // nível de detalhe: até LOD0 desenha tudo; em LOD1 sobra esta fração (a estrutura)
  LOD_APARELHO: FRACO ? .55 : 1,        // fração máxima de traços neste aparelho
  PERTO0: .1, PERTO1: .52, // os prédios entre a câmera e o foco se apagam (frações da distância da câmera): abre o vão do meio, como a rua da referência
  LONGE: .68,             // opacidade da tinta no fundo (1 = igual à de perto)
  SOMBRA_FACE: .07,       // quanto o papel escurece na face que cai (precipício/planeta)
};
const RAD = Math.PI / 180;

/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t*t*(3 - 2*t); };
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ================= mundo: um ladrilho T x T que se repete, um bairro por tópico ================= */
const T = P.T, CELL = P.CELL, NC = Math.round(T / CELL / 5) * 5;
const mod = (a, n = T) => ((a % n) + n) % n;
const wrapTo = (v, c) => c + mod(v - c + T/2) - T/2;
const tdist = (ax, az, bx, bz) => Math.hypot(wrapTo(ax, bx) - bx, wrapTo(az, bz) - bz);
// 6 sementes: 2 colunas x 3 fileiras, a fileira do meio deslocada (tijolo). A v4 tinha 5; o sexto bairro é o dos Logos.
// O sétimo (Clientes, o lugar do eixo cliente; na rodada 3 era o tópico «Clientes atendidos») fica no maior vão que sobrava: o meio do retângulo entre Identidade visual, Logos, Apps e Editorial,
// a 42 u de cada um. O bairro da mesma coluna (Redes) fica a 70 u, já dentro da névoa: nenhum totem se alinha atrás do outro
const SEEDS = TOP.map((_, i) => { if (i === 6) return [T/10 + T/4, T/10 + 5*T/6]; const r = i >> 1; return [mod(T/10 + (i & 1)*T/2 + (r % 2)*T/4), T/10 + r*T/3]; });
function districtAt(x, z) { let b = 0, d1 = 1e9, d2 = 1e9; SEEDS.forEach(([sx, sz], i) => { const d = tdist(x, z, sx, sz); if (d < d1) { d2 = d1; d1 = d; b = i; } else if (d < d2) d2 = d; }); return [b, d1, d2 - d1]; }
// precipícios: linhas leste-oeste no vão entre duas fileiras de bairros (sem ponto de conteúdo); o primeiro fica ~72 u à frente do início
const CLIFFS = [[], [1], [1, 0]][clamp(Math.round(P.PRECIPICIOS), 0, 2)].map(r => T/10 + r*T/3 + 19.4);
function cliffRel(z, W) { let r = null; for (const zc of CLIFFS) { const c = zc - W/2, v = wrapTo(z, c) - c; if (r === null || Math.abs(v) < Math.abs(r)) r = v; } return r; }
// pontos de conteúdo: o tópico no centro do bairro, os clientes espalhados à frente
// Com a câmera parada num totem, nenhum outro pode cair atrás dele na tela: por isso o 1º cliente saiu de [-8, -5] (ficava atrás da placa do
// totem de abertura) e o 3º de [-1, -13] (atrás da placa do tópico). verificar.py confere os 6 tópicos e a abertura.
const OFF = [[-11.5, -4], [8, -7], [6, -13], [-14, -14], [13, -15], [-17, -2], [17, 1], [6, 6]];
const SPOTS = []; { const k = TOP.map(() => 0);
  for (const p of PONTOS) { const [sx, sz] = SEEDS[p.top], [dx, dz] = p.tipo === 'topico' ? [0, 0] : OFF[k[p.top]++ % OFF.length]; SPOTS.push({ ...p, i: SPOTS.length, x: mod(sx + dx), z: mod(sz + dz) }); } }
// o totem de abertura, o do Beto: na frente do primeiro bairro, com praça própria. A visita começa nele e o nome no canto leva de volta.
// Desde 07/12/2026 é a porta do Perfil (antes era só letreiro, sem página). Cor: a tinta da cidade, com o sinal em creme
const EU = SPOTS.length, EU_COR = C.EU.cor, EU_TINTA = C.EU.tinta;
SPOTS.push({ tipo: 'abertura', top: 0, nome: 'Beto Alvim', etq: 'Designer desde 1994', sinal: 'caneta', hash: C.EU.hash, rot: 'Abrir o perfil de Beto Alvim, designer desde 1994', i: EU, x: mod(SEEDS[0][0] - 6), z: mod(SEEDS[0][1] + 12) });
const NS = SPOTS.length;

/* ================= os traços =================
   Cada traço = 18 números: A(3) B(3) âncora(2) [espessura, opacidade, tinta, ordem] [tipo, ponto+1, cx, cz] [t0, t1]
   tipo 0 = caneta presa a uma âncora (gira rígida com o chão)   1 = caneta no chão (cada ponta dobra por si)
        2 = marcador do sinal (espiral no chão)   totem: 3 = símbolo   4 = placa pintada a marcador   5 = caneta do mastro e da moldura
   ordem (0..1) = nível de detalhe: os de ordem baixa são a estrutura e sobrevivem de longe. */
const rnd = rng(20261204), J = k => (rnd() - .5) * 2 * k, F = 18;
const NCH = 8, CH = T / NCH, chunks = [...Array(NCH * NCH)].map(() => []), sinais = [];
const W0 = P.BORDA_R * P.BORDA_A * RAD;
let cur = null;
function spotNear(x, z) { let b = null, bd = (P.SINAL_R + 2) ** 2; for (const s of SPOTS) { const dx = wrapTo(s.x, x) - x, dz = wrapTo(s.z, z) - z, dd = dx*dx + dz*dz; if (dd < bd) { bd = dd; b = { i: s.i, cx: x + dx, cz: z + dz }; } } return b; }
function ancora(x, z, dst) { cur = { x, z, list: dst || chunks[Math.floor(mod(x) / CH) % NCH + NCH * (Math.floor(mod(z) / CH) % NCH)], sp: dst ? null : spotNear(x, z) }; }
function tr(ax, ay, az, bx, by, bz, w, al, ink, rank, kind = 0, t0 = 0, t1 = 1) {
  const s = cur.sp; cur.list.push(ax, ay, az, bx, by, bz, cur.x, cur.z, w, al, ink, rank, kind, s ? s.i + 1 : 0, s ? s.cx : 0, s ? s.cz : 0, t0, t1);
}
// três canetas: fina (a maioria), média e grossa (rara)
const pen = () => { const t = rnd(); return t < .68 ? [.75 + rnd()*.3, .65 + rnd()*.35] : t < .94 ? [1.05 + rnd()*.45, .75 + rnd()*.25] : [1.6 + rnd()*.8, .9 + rnd()*.1]; };
const fina = () => [.5 + rnd()*.25, .3 + rnd()*.3];      // linha de construção: mais clara
// mistura de tintas por bairro: [azul-escuro, preto, ferrugem]
const MIX = [[.44, .42, .14], [.22, .38, .4], [.36, .38, .26], [.5, .38, .12], [.26, .46, .28], [.34, .54, .12], [.3, .46, .24]];
let mixA = MIX[0], dom = 0;
const sorteia = () => { const t = rnd(); return t < mixA[0] ? 0 : t < mixA[0] + mixA[1] ? 1 : 2; };
const tinta = () => rnd() < .68 ? dom : sorteia();
// um risco de caneta entre dois pontos: passa do canto, desvia nas pontas, às vezes para no meio
function risco(ax, ay, az, bx, by, bz, o = {}) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < .02) return;
  const ov = (o.ov ?? 1) * P.EXCESSO * (.1 + .2 * Math.min(L, 5)) / L, j = (o.j ?? 1) * P.DESVIO * (1 + L * .12);
  let u0 = -ov * rnd() * rnd(), u1 = 1 + ov * rnd() * rnd();
  if (rnd() < (o.quebra ?? .2)) { const a = rnd() * .55, b = a + .25 + rnd() * .75; u0 = Math.max(u0, a); u1 = Math.min(u1, b); }
  const [w, al] = o.pen || pen();
  tr(ax + dx*u0 + J(j), Math.max(ay + dy*u0 + J(j), .02), az + dz*u0 + J(j), ax + dx*u1 + J(j), Math.max(ay + dy*u1 + J(j), .02), az + dz*u1 + J(j),
    w * P.ESP, al * (o.a ?? 1), o.ink ?? tinta(), o.rank ?? rnd(), 0);
}
// novelo: caminho curvo contínuo (árvores, nós, rabiscos)
function rabisco(cx, cy, cz, r, n, o = {}) {
  let a = rnd()*6.3, b = J(1.2), px, py, pz; const rk = o.rank ?? rnd(), ink = o.ink ?? tinta(), [w, al] = o.pen || pen(); n = Math.round(n * 1.6);
  const pt = () => { const rr = r * (.7 + rnd()*.3); return [cx + Math.cos(a)*Math.cos(b)*rr*(o.sx ?? 1), Math.max(cy + Math.sin(b)*rr*(o.sy ?? 1), .03), cz + Math.sin(a)*Math.cos(b)*rr*(o.sx ?? 1)]; };
  [px, py, pz] = pt();
  for (let k = 0; k < n; k++) { a += .3 + rnd()*.42; b = clamp(b + J(.5), -1.4, 1.4); const [qx, qy, qz] = pt(); tr(px, py, pz, qx, qy, qz, w * P.ESP, al, ink, rk, 0, k/n, (k + 1)/n); px = qx; py = qy; pz = qz; }
}
// prédio: nenhuma face, só feixes. A massa vem da quantidade de riscos; a face de sombra (+x) leva mais
function predio(x, z, w, d, y0, h, o = {}) {
  const x0 = x - w/2, x1 = x + w/2, z0 = z - d/2, z1 = z + d/2, y1 = y0 + h, D = P.DENS * (o.dens ?? 1), cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  for (const [cx, cz] of cs) for (let k = 1 + rnd()*2.6*D | 0; k >= 0; k--) risco(cx, y0, cz, cx, y1, cz, { rank: rnd()*.3, quebra: .1, ov: 1.6 });   // quinas: riscadas várias vezes, passam do topo
  const anel = (y, rk, q) => { for (let e = 0; e < 4; e++) if (rnd() < q) risco(cs[e][0], y, cs[e][1], cs[(e + 1) % 4][0], y, cs[(e + 1) % 4][1], { rank: rk + rnd()*.4 }); };
  anel(y1, 0, 1); if (rnd() < .6*D) anel(y1, .1, .7); anel(y0, .2, .6);
  for (let k = h * .22 * D * rnd() | 0; k > 0; k--) anel(y0 + rnd()*h, .3, .7);                     // cintas a meia altura
  // fachadas: [origem, direção, largura, sombra]
  for (const [fx, fz, ux, uz, fw, sh] of [[x0, z1, 1, 0, w, .62], [x1, z1, 0, -1, d, 1], [x1, z0, -1, 0, w, .36], [x0, z0, 0, 1, d, .26]]) {
    const nv = fw * P.VERT * sh * D * (.5 + rnd()) * (o.vert ?? 1), nh = h * P.HORZ * sh * D * (.4 + rnd()*.9) * (o.horz ?? 1);
    const feixe = [rnd(), rnd(), rnd()];                                   // as verticais se juntam em feixes, não em pente regular
    for (let k = 0; k < nv; k++) { const u = clamp(feixe[k % 3] + J(rnd() < .5 ? .07 : .5), 0, 1) * fw, a = rnd() < .62 ? y0 : y0 + rnd()*h*.6, b = rnd() < .55 ? y1 : a + (y1 - a)*(.25 + rnd()*.75);
      risco(fx + ux*u, a, fz + uz*u, fx + ux*u, b, fz + uz*u, { rank: .08 + rnd()*.92, ov: 1.2 }); }
    const passo = .3 + rnd()*.42, reg = rnd() < .62;                       // horizontais: andares regulares ou soltas
    for (let k = 0; k < nh; k++) { const y = y0 + (reg ? (Math.floor(rnd()*h/passo) + .5)*passo + J(.02) : rnd()*h); if (y > y1) continue;
      const a = rnd() < .45 ? 0 : rnd()*.6, b = rnd() < .45 ? 1 : Math.min(1, a + .2 + rnd()*.8);
      risco(fx + ux*fw*a, y, fz + uz*fw*a, fx + ux*fw*b, y, fz + uz*fw*b, { rank: .15 + rnd()*.85 }); }
    if (sh > .5 && h > 1.5) for (let q = (sh > .9 ? 1.5 + rnd()*3 : rnd()*2) * D * Math.min(1.6, .5 + h*.12) | 0; q > 0; q--) {   // hachura em vaivém, de uma vez só, sem levantar a caneta
      const n = 8 + (rnd()*16 | 0), rk = .2 + rnd()*.8, ink = rnd() < .45 ? 1 : tinta(), wz = (.7 + rnd()*.5) * P.ESP, al = .6 + rnd()*.4; let u = rnd()*fw, y = y0 + rnd()*h*.7; const dy = Math.min(1 + rnd()*4, y1 - y) / n;
      for (let k = 0; k < n; k++) { const u2 = clamp(u + (k % 2 ? -1 : 1)*fw*(.35 + rnd()*.6), -.08*fw, 1.08*fw), y2 = y + dy*(.5 + rnd());
        tr(fx + ux*u, y, fz + uz*u, fx + ux*u2, y2, fz + uz*u2, wz, al, ink, rk, 0, k/n, (k + 1)/n); u = u2; y = y2; } }
  }
  if (y0 === 0) {
    // linhas de construção: verticais e horizontais longas que atravessam tudo
    for (let k = rnd()*2.8*D | 0; k > 0; k--) { const [cx, cz] = cs[rnd()*4 | 0]; risco(cx, 0, cz, cx, y1*(1.2 + rnd()*.7) + rnd()*2, cz, { pen: fina(), rank: rnd()*.55, ov: 0, quebra: 0 }); }
    for (let k = rnd()*2.6*D | 0; k > 0; k--) { const y = rnd() < .5 ? y1 : rnd()*h, e = 1.5 + rnd()*6;
      if (rnd() < .5) { const zz = rnd() < .5 ? z0 : z1; risco(x0 - e, y, zz, x1 + e*rnd(), y, zz, { pen: fina(), rank: rnd()*.6, ov: 0, quebra: 0 }); }
      else { const xx = rnd() < .5 ? x0 : x1; risco(xx, y, z0 - e, xx, y, z1 + e*rnd(), { pen: fina(), rank: rnd()*.6, ov: 0, quebra: 0 }); } }
    // sombra hachurada no chão, do lado +x: mais densa junto da parede
    const len = Math.min(h * .3, 3.6);
    for (let k = d * len * 2.4 * D | 0; k > 0; k--) { const a = rnd()*rnd()*len, za = z0 + rnd()*d*.5, zb = za + .3 + rnd()*d*.7;
      risco(x1 + .04 + a, .03, za - a*.35, x1 + .04 + a, .03, Math.min(zb, z1) - a*.35, { rank: .25 + rnd()*.75, ov: .3, pen: [.6 + rnd()*.4, .4 + rnd()*.4] }); }
  }
}
// andaime: gaiola de linhas finas, sem massa
function andaime(x, z, w, d, h) {
  const nx = 2 + (rnd()*3 | 0), nz = 2 + (rnd()*3 | 0), fino = () => [.6 + rnd()*.35, .25 + rnd()*.35];
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) if (i % nx === 0 || k % nz === 0 || rnd() < .3) { const px = x - w/2 + w*i/nx, pz = z - d/2 + d*k/nz; risco(px, 0, pz, px, h*(.7 + rnd()*.5), pz, { pen: fino(), rank: rnd()*.6 }); }
  for (let y = .5 + rnd()*.4; y < h; y += .5 + rnd()*.6) { if (rnd() < .8) { risco(x - w/2, y, z + d/2, x + w/2, y, z + d/2, { pen: fino() }); risco(x + w/2, y, z + d/2, x + w/2, y, z - d/2, { pen: fino() }); }
    if (rnd() < .5) { risco(x - w/2, y, z - d/2, x + w/2, y, z - d/2, { pen: fino() }); risco(x - w/2, y, z + d/2, x - w/2, y, z - d/2, { pen: fino() }); }
    if (rnd() < .5) risco(x - w/2, y, z + d/2, x + w/2, y + .55, z + d/2, { pen: fino(), rank: .4 + rnd()*.6 }); }
}
function arvore(x, z, s = 1) {
  const h = (.9 + rnd()*1.1) * s, f = dom; dom = rnd() < .6 ? 2 : dom;       // copas puxam para a ferrugem
  for (let k = 2 + (rnd()*2 | 0); k > 0; k--) risco(x + J(.05), 0, z + J(.05), x + J(.12), h, z + J(.12), { rank: rnd()*.5, ov: .3 });
  for (let k = 2 + (rnd()*3 | 0); k > 0; k--) rabisco(x + J(.2), h + .3*s + J(.2), z + J(.2), (.45 + rnd()*.6)*s, 12 + (rnd()*14 | 0), { rank: .1 + rnd()*.8, sy: .8 });
  dom = f;
}
// relevo da cidade: onde as torres se juntam em massa e onde a cidade baixa e abre (periódico no ladrilho)
const TAU = Math.PI * 2 / T;
const relevo = (x, z) => clamp(.5 + .27*Math.sin(TAU*2*x + 1.3)*Math.cos(TAU*z + .4) + .25*Math.sin(TAU*(x + 2*z) + 2.1) + .12*Math.sin(TAU*(3*x - 2*z) + .7), 0, 1);
{ // ---- a cidade: quadras 4x4 divididas em lotes (como na v4), cada lote vira um feixe
  // pesos por bairro: [laje, volume, torre, andaime, árvores, vazio]
  const PROFILE = [[.07, .2, .47, .1, .08, .08], [.1, .3, .34, .08, .1, .08], [.08, .24, .4, .12, .08, .08], [.07, .2, .4, .17, .08, .08], [.09, .26, .4, .07, .1, .08], [.1, .22, .38, .12, .1, .08], [.09, .26, .38, .09, .1, .08]];
  function lot(ci, cj, cw, cd) {
    const x = (ci + cw/2)*CELL, z = (cj + cd/2)*CELL, w = cw*CELL - .3, d = cd*CELL - .3;
    const [reg, , gap] = districtAt(x, z), cr = cliffRel(z, W0);
    if (W0 && cr !== null && Math.abs(cr) < W0/2 + d/2 + .4) return;            // a quina do precipício fica limpa: é desenhada à parte
    if (gap < 2.8) return;                                                       // bulevar entre bairros
    let near = 1e9; for (const s of SPOTS) near = Math.min(near, tdist(x, z, s.x, s.z) - (s.tipo === 'cliente' ? 0 : P.PRACA));   // o totem de tópico (e o de abertura) fica numa praça: é o vão claro do bairro
    if (near < P.CLAREIRA + 1.3 + Math.max(w, d)/2) return;                      // respiro em volta de cada nó de conteúdo
    const cap = near < 6 ? 1.4 : near < 9 ? 4 : 99;                         // nada alto por cima dos nós
    mixA = MIX[reg]; dom = sorteia(); ancora(x, z);
    const alt = relevo(x, z);
    let type = 5; for (let t = rnd(), k = 0; k < 6; k++) { t -= PROFILE[reg][k]; if (t < 0) { type = k; break; } }
    if (type !== 2 && rnd() < sst(.5, .85, alt)*.75) type = 2;                  // na massa quase tudo é torre
    if (type === 2 && rnd() < sst(.5, .2, alt)*.6) type = rnd() < .5 ? 0 : rnd() < .5 ? 4 : 1;   // no vão quase nenhuma
    if (type === 2 && cap < 2.5) type = 1;
    if (type === 0) {                                                         // quadra riscada: só hachura no chão, sem caixa
      const a = rnd() < .5, n = 5 + rnd()*w*d*2.2 | 0;
      for (let k = 0; k < n; k++) { const u = rnd(); if (a) risco(x - w/2, .03, z - d/2 + u*d, x + w/2, .03, z - d/2 + u*d + J(.15), { rank: .2 + rnd()*.8 }); else risco(x - w/2 + u*w, .03, z - d/2, x - w/2 + u*w + J(.15), .03, z + d/2, { rank: .2 + rnd()*.8 }); }
    } else if (type === 1) { const h = Math.min(cap, .9 + rnd()*3.2); predio(x, z, w, d, 0, h, { dens: .85 });
      if (cap > 4 && rnd() < .45) { const uw = w*(.4 + rnd()*.3), ud = d*(.4 + rnd()*.3); predio(x + J((w - uw)/2), z + J((d - ud)/2), uw, ud, h, 1 + rnd()*4, { dens: .8 }); }
    } else if (type === 2) { const tw = Math.min(w, .95 + rnd()*1), td = Math.min(d, .95 + rnd()*1), h = Math.min(cap, 3.5 + Math.pow(rnd(), 1.5)*P.ALT_TORRE*mix(.3, 1.2, alt)), tx = x + J((w - tw)/2), tz = z + J((d - td)/2);
      if (cw*cd > 1 && rnd() < .6) predio(x, z, w, d, 0, .3 + rnd()*1.2, { dens: .5 });
      predio(tx, tz, tw, td, 0, h);
      if (rnd() < .42) { const k = .5 + rnd()*.25, h2 = h*(.15 + rnd()*.3); predio(tx, tz, tw*k, td*k, h, h2, { dens: .8 }); if (rnd() < .6) risco(tx, h + h2, tz, tx, h + h2 + 1 + rnd()*3, tz, { ov: 0, rank: rnd()*.4 }); }
    } else if (type === 3) andaime(x, z, w, d, Math.min(cap + .6, 2.5 + rnd()*8));
    else if (type === 4) for (let k = 1 + (rnd()*2.6 | 0); k > 0; k--) arvore(x + J(w*.35), z + J(d*.35), .8 + rnd()*.6);
    else for (let k = rnd()*3 | 0; k > 0; k--) rabisco(x + J(w*.3), .1, z + J(d*.3), .3 + rnd()*.6, 8 + (rnd()*10 | 0), { sy: .25 });
  }
  function split(ci, cj, cw, cd) {
    const big = Math.max(cw, cd);
    if (big <= 1 || (big <= 2 && rnd() < .5) || (cw*cd <= 3 && rnd() < .2)) return lot(ci, cj, cw, cd);
    if (cw >= cd) { const k = 1 + Math.floor(rnd()*(cw - 1)); split(ci, cj, k, cd); split(ci + k, cj, cw - k, cd); }
    else { const k = 1 + Math.floor(rnd()*(cd - 1)); split(ci, cj, cw, k); split(ci, cj + k, cw, cd - k); }
  }
  for (let bi = 0; bi < NC/5; bi++) for (let bj = 0; bj < NC/5; bj++) split(bi*5 + 1, bj*5 + 1, 4, 4);

  // ---- chão: riscos longos, quase todos na direção da viagem (convergem no ponto de fuga); em pedaços curtos para acompanhar a dobra
  function chao(x, z, ang, L, o = {}) {
    const dx = Math.sin(ang), dz = -Math.cos(ang), rk = o.rank ?? rnd() * (o.y ? 1 : .6),   // as ruas sobrevivem de longe: na parede da dobra elas é que dizem «isto é chão»
       ink = o.ink ?? sorteia(), [w, al] = o.pen || pen(), y = o.y ?? .03, passo = o.passo ?? CELL;
    let s = 0, pula = 0;
    while (s < L) { const px = x + dx*s, pz = z + dz*s, cr = cliffRel(mod(pz), W0), st = Math.min(cr !== null && Math.abs(cr) < W0/2 + 2 && Math.abs(dz) > .3 ? .5 : passo, L - s);
      if (pula > 0) pula--; else if (rnd() < (o.falha ?? .07)) pula = 1 + (rnd()*3 | 0);
      else { const mx = px + dx*st/2, mz = pz + dz*st/2, ox = mod(mx) - mx, oz = mod(mz) - mz; ancora(mod(mx), mod(mz));
        tr(px + ox, y, pz + oz, px + dx*st + ox, y, pz + dz*st + oz, w * P.ESP, al * (o.a ?? 1), ink, rk, 1, s/L, (s + st)/L); }
      s += st; }
  }
  const RUA = [.12, .3, .875, 1.45, 1.63], quase = () => { const g = J(1) + J(1) + J(1); return rnd() < .07 ? J(.22) : g * .016; };   // desvio do eixo: quase sempre mínimo, às vezes diagonal
  mixA = [.55, .37, .08];
  for (let k = 1700 * P.DENS | 0; k > 0; k--) chao(rnd() < .58 ? (rnd()*NC/5 | 0)*5*CELL + RUA[rnd()*5 | 0] + J(.1) : rnd()*T, rnd()*T, quase(), 8 + rnd()*rnd()*70);
  for (let k = 640 * P.DENS | 0; k > 0; k--) chao(rnd()*T, rnd() < .58 ? (rnd()*NC/5 | 0)*5*CELL + RUA[rnd()*5 | 0] + J(.1) : rnd()*T, Math.PI/2 + quase(), 6 + rnd()*rnd()*52);
  // ---- varais: linhas longas no ar, que acompanham a dobra como o chão (é o que atravessa tudo)
  for (let k = 420 * P.DENS | 0; k > 0; k--) chao(rnd()*T, rnd()*T, (rnd() < .55 ? 0 : Math.PI/2) + quase(), 14 + rnd()*56, { y: .8 + rnd()*rnd()*17, passo: 3.5, pen: fina(), falha: .03, a: 1 });
  // ---- a quina do precipício: riscos paralelos à borda, mais juntos nas duas arestas (é o que faz o olho ler a dobra do papel)
  for (const zc of CLIFFS) {
    for (let k = 64 * P.DENS | 0; k > 0; k--) { const u = rnd() < .5 ? rnd()*rnd()*.5 : 1 - rnd()*rnd()*.5; chao(rnd()*T, zc - W0*u, Math.PI/2 + J(.006), 20 + rnd()*90, { falha: .04, ink: rnd() < .7 ? 1 : 0 }); }
    for (const zz of [zc + .15, zc - W0 - .15]) for (let k = 0; k < 5; k++) chao(rnd()*T, zz + J(.12), Math.PI/2 + J(.003), T*.9, { pen: [1.4 + rnd()*1.2, .7 + rnd()*.3], falha: .03, ink: 1, rank: rnd()*.2, a: 1 });
  }
  // ---- ciscos de tinta no ar (dão profundidade quando a câmera anda)
  for (let k = 3600 * P.DENS | 0; k > 0; k--) { const x = rnd()*T, z = rnd()*T, y = 1.5 + rnd()*rnd()*13, l = .06 + rnd()*.3, a = rnd() < .6 ? 0 : rnd()*3.1; ancora(x, z);
    tr(x, y, z, x + Math.cos(a)*l, y + (rnd() < .3 ? l : 0), z + Math.sin(a)*l*.3, (.9 + rnd()*1.3) * P.ESP, .45 + rnd()*.5, rnd() < .75 ? 1 : sorteia(), .2 + rnd()*.8); }

  // ---- pé de cada totem: sombra hachurada no chão, do lado +x, como a dos prédios (o novelo que marcava o ponto saiu: lia-se como rabisco)
  for (const s of SPOTS) { const k = s.tipo === 'cliente' ? P.TOTEM_CLIENTE : 1; ancora(s.x, s.z);
    for (let q = 16*k | 0; q > 0; q--) { const a = rnd()*rnd()*2*k; risco(s.x + .12 + a, .03, s.z - .15 - a*.35, s.x + .12 + a, .03, s.z + .35 + rnd()*.7*k - a*.35, { rank: rnd()*.5, ov: .3, ink: 1, pen: [.6 + rnd()*.4, .4 + rnd()*.4] }); } }
}
// ---- totem: o marco de cada tópico (grande) e de cada cliente (menor). Malha própria, desenhada por cima de tudo e fora do corte de detalhe
function glifo(nome) {        // as definições de sinais.js viram polilinhas numa caixa 100 x 100, com o tremor da mão
  const out = [];
  for (const parte of (Sinais.D[nome] || Sinais.D.pilha).split('|')) { const [k, ...n] = parte.trim().split(/\s+/), v = n.map(Number), pts = [];
    if (k === 'l' || k === 'p') { for (let i = 0; i < v.length; i += 2) pts.push([v[i], v[i + 1]]); if (k === 'p') pts.push(pts[0].slice()); }
    else if (k === 'c' || k === 'e' || k === 'a') { const rx = v[2], ry = k === 'e' ? v[3] : v[2], a0 = k === 'a' ? v[3] : rnd()*360, a1 = k === 'a' ? v[4] : a0 + 385, m = Math.max(5, Math.ceil(Math.abs(a1 - a0) / 22));
      for (let i = 0; i <= m; i++) { const a = (a0 + (a1 - a0)*i/m) * RAD; pts.push([v[0] + Math.cos(a)*rx, v[1] + Math.sin(a)*ry]); } }
    else if (k === 'q') for (let i = 0; i <= 6; i++) { const t = i/6, u = 1 - t; pts.push([u*u*v[0] + 2*u*t*v[2] + t*t*v[4], u*u*v[1] + 2*u*t*v[3] + t*t*v[5]]); }
    else if (k === 'd') for (let i = 0; i <= 6; i++) pts.push([v[0] + Math.cos(i*2.2)*2.6, v[1] + Math.sin(i*2.2)*2.6]);
    const fin = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14); for (let q = 1; q <= m; q++) fin.push([x0 + (x1 - x0)*q/m, y0 + (y1 - y0)*q/m]); }
    out.push(fin.map(([x, y]) => [x + J(1.2), y + J(1.2)]));
  }
  return out;
}
// Lê-se como placa, não como prédio nem rabisco: um mastro fino com ar em volta, e em cima a única área de cor cheia da cidade
// (marcador na cor do tópico), com moldura riscada que passa do canto e o sinal do tópico por cima. Fica de frente para a câmera.
for (const s of SPOTS) {
  const k = s.tipo === 'cliente' ? P.TOTEM_CLIENTE : 1, G = s.G = P.TOTEM_PLACA * k, H = s.H = P.TOTEM_ALT * k, y0 = H - G, x = s.x, z = s.z;
  const eu = s.i === EU, cor = eu ? 3 + 2*TOP.length : 3 + s.top, tin = eu ? cor + 1 : 3 + TOP.length + s.top;
  ancora(x, z, sinais); cur.sp = { i: s.i, cx: x, cz: z };
  const pena = (ax, ay, bx, by, w, ov) => { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), a = -ov*k*rnd()/L, b = 1 + ov*k*rnd()/L;   // risco de caneta no plano da placa: passa do canto, desvia nas pontas
    tr(x + ax + dx*a + J(.03), Math.max(ay + dy*a + J(.03), .02), z, x + ax + dx*b + J(.03), Math.max(ay + dy*b + J(.03), .02), z, w * P.ESP, .95, 1, 0, 5); };
  { let a = rnd()*6.3, px, pz; const n = 84;                                    // marcador no chão: espiral rabiscada que se desenha com o sinal (é o estado de hover)
    for (let q = 0; q <= n; q++) { const rr = (.35 + q/n*2.3)*Math.sqrt(k) + J(.2), xx = x + Math.cos(a)*rr, zz = z + Math.sin(a)*rr*.85; if (q) tr(px, .05, pz, xx, .05, zz, .1, .95, cor, 0, 2, (q - 1)/n, q/n); px = xx; pz = zz; a += .27 + rnd()*.16; } }
  { const mw = .1 * Math.sqrt(k);                                               // mastro: as duas bordas, um risco grosso no meio e um fino solto; pé riscado no chão
    for (const [ox, w] of [[-mw, 1.7], [mw, 2], [mw*.2, 3.4], [-mw*.5, 1.1]]) pena(ox, 0, ox + J(.03), y0 + .08, w, .3);
    pena(-.8*k, .03, .8*k, .03, 2, .35); pena(-.5*k, .03, .6*k, .03, 1.1, .35); }
  { const rows = 12; let px = x - G*.4, py = y0 + G*.95;                        // placa: vaivém de marcador que preenche, de uma vez só (largo o bastante para fechar a cor)
    for (let q = 1; q <= rows; q++) { const xx = x + (q % 2 ? 1 : -1)*G*(.39 + rnd()*.05), yy = y0 + G*.95 - (q - .5)/rows*G*.9 + J(.03*k); tr(px, py, z, xx, yy, z, G*.18, 1, cor, 0, 4, (q - 1)/rows, q/rows); px = xx; py = yy; } }
  for (let v = 0; v < 2; v++) for (const [ax, ay, bx, by] of [[-1, 0, 1, 0], [1, 0, 1, 1], [1, 1, -1, 1], [-1, 1, -1, 0]])   // moldura: cada lado riscado duas vezes, um fio por fora da cor
    pena(ax*G*.54, y0 + (ay*1.08 - .04)*G, bx*G*.54, y0 + (by*1.08 - .04)*G, v ? 1.2 : 2.1, .45);
  for (let v = 0; v < 2; v++) for (const pl of glifo(s.sinal)) for (let q = 1; q < pl.length; q++) {   // o sinal, riscado duas vezes
    const X = p => x + (p[0]/100 - .5)*G*.8, Y = p => y0 + (1 - p[1]/100)*G*.8 + G*.1;
    tr(X(pl[q - 1]), Y(pl[q - 1]), z, X(pl[q]), Y(pl[q]), z, G*(v ? .03 : .05), v ? .75 : 1, tin, 0, 3, (q - 1)/(pl.length - 1), q/(pl.length - 1)); }
}

/* ================= renderer / cena ================= */
const canvas = $('#mundo');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('#carrega').textContent = 'Este navegador não abriu o desenho 3D. Use o menu Tópicos.'; throw e; }
let pr = Math.min(devicePixelRatio, FRACO ? 1.75 : 2), slow = 0;   // no celular a tela densa custa caro e o traço fino não precisa dela
renderer.setPixelRatio(pr);
const PAPEL = '#f7f5ef';
const scene = new THREE.Scene(); scene.background = new THREE.Color().setRGB(...rgb(PAPEL));
const camera = new THREE.PerspectiveCamera(P.FOV, 1, .3, 420);
let portrait = false;
const uRes = { value: new THREE.Vector2() }, uPx = { value: pr };
function resize() { const w = innerWidth, h = innerHeight; portrait = w < h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = portrait ? P.FOV_RETRATO : P.FOV; camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(uRes.value); uPx.value = pr; }
addEventListener('resize', resize); resize();

/* ================= dobra: mesma conta no shader e no JS (igual à v4) ================= */
const U = {
  uFocus: { value: new THREE.Vector2() }, uWin: { value: new THREE.Vector2() }, uN: { value: new THREE.Vector2(0, -1) },
  uBend: { value: new THREE.Vector3(P.HINGE, P.R, 0) }, uT: { value: T }, uFog: { value: new THREE.Vector2(P.FOG0, P.FOG1) },
  uFogCol: { value: new THREE.Vector3(...rgb(PAPEL)) }, uTime: { value: 0 }, uTilt: { value: 0 },
};
const BEND = /* glsl */`
uniform vec2 uFocus, uWin, uN, uFog; uniform vec3 uBend, uFogCol; uniform float uT, uTilt, uTime;
// na dobra convexa a face que cai escurece em relação à face onde se está: a quina se lê como volume
#define DIM(th) (uBend.z < 0. ? smoothstep(0., 1.3, abs(th - uTilt)) : 0.)
vec3 bendPos(vec2 q, out float th) {
  float aA = abs(uBend.z), sg = sign(uBend.z);
  float u = max(dot(q - uFocus, uN) - uBend.x, 0.), t = min(u / uBend.y, aA), ex = max(u - aA * uBend.y, 0.);
  float hor = uBend.y * sin(t) + ex * cos(t), ver = uBend.y * (1. - cos(t)) + ex * sin(t);
  th = t * sg; vec2 xz = q + uN * (hor - u);
  return vec3(xz.x, ver * sg, xz.y);
}
vec2 wrapShift(vec2 o) { return mod(o - uWin + .5 * uT, uT) - .5 * uT + uWin - o; }
vec3 macio(vec3 p, out float th) { vec3 B = bendPos(p.xz, th); return B + vec3(-uN.x * sin(th), cos(th), -uN.y * sin(th)) * p.y; }
vec3 rigido(vec3 l, vec3 B, float c, float s) { float a = dot(l.xz, uN); vec2 b = l.xz - uN * a; float k = a * c - l.y * s; return vec3(B.x + uN.x * k + b.x, B.y + a * s + l.y * c, B.z + uN.y * k + b.y); }
`;
const foc = new THREE.Vector2(), win = new THREE.Vector2(), nrm = new THREE.Vector2(0, -1);
let bendA = 0, bendH = P.HINGE, bendR = P.R;
function bendAt(qx, qz) {
  const aA = Math.abs(bendA), sg = Math.sign(bendA), u = Math.max((qx - foc.x)*nrm.x + (qz - foc.y)*nrm.y - bendH, 0), t = Math.min(u / bendR, aA), ex = Math.max(u - aA*bendR, 0);
  const hor = bendR*Math.sin(t) + ex*Math.cos(t), ver = bendR*(1 - Math.cos(t)) + ex*Math.sin(t);
  return { x: qx + nrm.x*(hor - u), y: ver*sg, z: qz + nrm.y*(hor - u), th: t*sg };
}
function rigid(ax, az, lx, ly, lz, out) {
  const b = bendAt(wrapTo(ax, win.x), wrapTo(az, win.y)), c = Math.cos(b.th), s = Math.sin(b.th), a = lx*nrm.x + lz*nrm.y, k = a*c - ly*s;
  return out.set(b.x + nrm.x*k + lx - nrm.x*a, b.y + a*s + ly*c, b.z + nrm.y*k + lz - nrm.y*a);
}

/* ================= malhas ================= */
// 1. o papel: chão opaco que só esconde o que fica atrás dele (por trás da borda, por baixo da dobra). Não tem desenho
const uGround = { value: new THREE.Vector2() }, uSombra = { value: P.SOMBRA_FACE };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(T, T, NC, NC*2).rotateX(-Math.PI/2), new THREE.ShaderMaterial({ uniforms: { ...U, uGround, uSombra }, vertexShader: BEND + /* glsl */`
  uniform vec2 uGround; varying float vFog, vDim;
  void main() { vec3 p = position; p.xz += uGround; float th; vec3 B = bendPos(p.xz, th);
    vFog = smoothstep(uFog.x, uFog.y, length(p.xz - uWin)); vDim = DIM(th); gl_Position = projectionMatrix * viewMatrix * vec4(B, 1.); }`, fragmentShader: /* glsl */`
  uniform vec3 uFogCol; uniform float uSombra; varying float vFog, vDim;
  void main() { if (vFog > .995) discard; gl_FragColor = vec4(uFogCol * mix(vec3(1.), vec3(.93, .95, 1.) * (1. - uSombra), vDim * (1. - vFog)), 1.); }` }));
ground.frustumCulled = false; ground.renderOrder = 0; scene.add(ground);

// 2. os traços
const INKS = ['#0c2d57', '#07111c', '#a2491f', ...TOP.map(t => t.cor), ...TOP.map(t => t.tinta), EU_COR, EU_TINTA].map(h => new THREE.Vector3(...rgb(h)));
const uSpotV = { value: SPOTS.map(s => new THREE.Vector4(0, 0, s.top, TOP[s.top].linha ? 0 : .92)) };   // (sinal, revelação, tópico, quanto a linha pega a cor: a lima e o amarelo não tingem linha, só marcam)
const UL = { ...U, uRes, uPx, uSpotV, uInk: { value: INKS }, uWref: { value: new THREE.Vector3(P.W_REF, P.W_MIN, P.W_MAX) }, uLod: { value: new THREE.Vector4(P.LOD0, P.LOD1, P.LOD_LONGE, P.LOD_APARELHO) },
  uSig: { value: new THREE.Vector4(P.SINAL_R, P.CLAREIRA, P.SINAL_TREME, 0) }, uPerto: { value: new THREE.Vector3(1.6, 8.3, P.LONGE) } };
const matTraco = new THREE.ShaderMaterial({ uniforms: UL, transparent: true, depthWrite: false, vertexShader: BEND + /* glsl */`
  uniform vec2 uRes; uniform float uPx; uniform vec3 uWref, uPerto; uniform vec4 uLod, uSig; uniform vec4 uSpotV[${NS}]; uniform vec3 uInk[${INKS.length}];
  attribute vec3 aA, aB; attribute vec2 aAnchor, aT; attribute vec4 aK, aS;
  varying vec3 vInk, vC; varying vec4 vL; varying vec2 vN;
  #define CULL { gl_Position = vec4(0., 0., 2., 1.); return; }
  vec3 onda(vec3 p) { return vec3(sin(uTime * 9. + p.x * 7. + p.y * 3.), sin(uTime * 11. + p.z * 5. + p.x), sin(uTime * 8. + p.y * 6. + p.z * 2.)); }
  void main() {
    vec3 A = aA, B = aB; float kind = aS.x, alpha = aK.y, wpx = aK.x, sol = 0.; vec3 ink = uInk[int(aK.z + .5)];
    bool soft = kind > .5 && kind < 1.5, grosso = kind > 1.5 && kind < 4.5, totem = kind > 2.5;
    if (aS.y > .5) {
      vec4 sv = uSpotV[int(aS.y - .5)]; vec2 c = aS.zw; float sig = sv.x, rev = sv.y;
      if (totem) {                                       // totem: sempre à vista. Com o sinal ele cresce um pouco, e o mastro e a moldura engrossam e tremem
        float sc = 1. + .07 * sig; A = vec3(c.x + (A.x - c.x) * sc, A.y * sc, A.z); B = vec3(c.x + (B.x - c.x) * sc, B.y * sc, B.z);
        if (kind > 4.5) { wpx *= 1. + .6 * sig; A += sig * uSig.z * .5 * onda(A); B += sig * uSig.z * .5 * onda(B); sol = .8; }   // caneta firme: o mastro não pode sair tracejado
        else sol = kind < 3.5 ? 1. : .85;
      } else {
        if (grosso) { if (sig < .02) CULL  alpha *= smoothstep(aT.x * .8, aT.x * .8 + .2, sig); sol = .82; }
        else { float k = sig * (1. - smoothstep(uSig.x * .3, uSig.x, length(.5 * (A.xz + B.xz) - c)));       // o emaranhado em volta acorda: pega a cor, engrossa, treme
          ink = mix(ink, uInk[3 + int(sv.z + .5)], k * sv.w); alpha *= 1. + k; wpx *= 1. + .35 * k; A += k * uSig.z * onda(A); B += k * uSig.z * onda(B); }
        float R = rev * uSig.y; R *= R; vec2 dA = A.xz - c, dB = B.xz - c;                                   // e se abre em clareira
        A.xz = c + dA * sqrt(1. + R / max(dot(dA, dA), 1e-3)); B.xz = c + dB * sqrt(1. + R / max(dot(dB, dB), 1e-3));
      }
    }
    vec2 sh = wrapShift(soft ? A.xz : aAnchor), o; float th; vec3 wa, wb;
    if (soft) { o = A.xz + sh; float t2; wa = macio(vec3(o.x, A.y, o.y), th); wb = macio(vec3(B.x + sh.x, B.y, B.z + sh.y), t2); }
    else { o = aAnchor + sh; vec3 Bp = bendPos(o, th); float c = cos(th), s = sin(th); vec3 an = vec3(aAnchor.x, 0., aAnchor.y); wa = rigido(A - an, Bp, c, s); wb = rigido(B - an, Bp, c, s); }
    float dist = length(o - uWin), fog = smoothstep(uFog.x, uFog.y, dist);
    float f = mix(1., uLod.z, smoothstep(uLod.x, uLod.y, dist)) * uLod.w;                                   // nível de detalhe: de longe só a estrutura
    alpha *= (1. - fog) * (1. + .9 * DIM(th)) * (kind > 1.5 ? 1. : (1. - smoothstep(f - .1, f, aK.w)) * mix(1., uPerto.z, smoothstep(uLod.x, uLod.y, dist)));
    if (alpha < .004) CULL
    vec4 ca = projectionMatrix * viewMatrix * vec4(wa, 1.), cb = projectionMatrix * viewMatrix * vec4(wb, 1.);
    const float NEAR = .4;                                                                                  // recorte no plano próximo (o traço pode passar por trás da câmera)
    if (ca.w < NEAR && cb.w < NEAR) CULL
    if (ca.w < NEAR) ca = mix(ca, cb, (NEAR - ca.w) / (cb.w - ca.w)); else if (cb.w < NEAR) cb = mix(cb, ca, (NEAR - cb.w) / (ca.w - cb.w));
    vec2 sa = ca.xy / ca.w * uRes * .5, sb = cb.xy / cb.w * uRes * .5, d = sb - sa; float len = length(d); vec2 n = len > 1e-3 ? vec2(-d.y, d.x) / len : vec2(0., 1.);
    vec4 cp = position.x < .5 ? ca : cb;
    float w = grosso ? wpx * uRes.y * .5 * projectionMatrix[1][1] / cp.w : wpx * uPx * clamp(uWref.x / cp.w, uWref.y, uWref.z);   // marcador tem largura do mundo; caneta afina com a distância
    alpha *= min(w, 1.) * (soft || (grosso && !totem) ? smoothstep(.6, 3.2, cp.w) : smoothstep(uPerto.x, uPerto.y, cp.w));   // o totem some como os prédios quando fica entre a câmera e o foco
    float hw = max(w, 1.) * .5;
    float cap = grosso ? hw + 1. : 0.;
    cp.xy += (n * position.y * (hw + 1.) + (len > 1e-3 ? d / len : vec2(1., 0.)) * (position.x * 2. - 1.) * cap) / (uRes * .5) * cp.w;
    vC = vec3(position.x < .5 ? -cap : len + cap, len, grosso ? 1. : 0.);
    float zv = -cp.w + .1; cp.z = (projectionMatrix[2][2] * zv + projectionMatrix[3][2]) / -zv * cp.w;      // um fio à frente do papel, para não brigar com ele
    gl_Position = cp;
    vInk = ink; vL = vec4(position.y * (hw + 1.), hw, alpha, mix(aT.x, aT.y, position.x));
    vN = vec2(dot(mix(aA, aB, position.x), vec3(1.31, 1.77, 1.13)) + aK.w * 173., sol);
  }`, fragmentShader: /* glsl */`
  varying vec3 vInk, vC; varying vec4 vL; varying vec2 vN;
  float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
  void main() {
    float fora = vC.z > .5 ? max(max(-vC.x, vC.x - vC.y), 0.) : 0.;                 // marcador e símbolo têm ponta redonda
    float e = 1. - smoothstep(vL.y - .6, vL.y + .6, length(vec2(fora, vL.x)));
    float falha = mix(smoothstep(.2, .34, n1(vN.x * 2.1)), 1., vN.y);          // traço quebrado: a caneta falha
    float mao = mix(mix(.62, 1., n1(vN.x * .7 + 31.)), 1., vN.y * .6);          // pressão da mão
    float ponta = vC.z > .5 ? 1. : smoothstep(0., .06, vL.w) * (1. - smoothstep(.94, 1., vL.w));
    float a = vL.z * e * falha * mao * mix(.3, 1., ponta);
    if (a < .003) discard;
    gl_FragColor = vec4(vInk, min(a, 1.));
  }` });
const quad = new THREE.BufferAttribute(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), 2);
function malha(list, order) {
  const n = list.length / F, src = Float32Array.from(list), ord = Uint32Array.from({ length: n }, (_, i) => i);
  if (order) ord.sort((a, b) => src[a*F + 11] - src[b*F + 11]);              // por ordem de detalhe: cortar o fim do buffer = tirar detalhe
  const buf = new Float32Array(n * F), ranks = new Float32Array(n);
  for (let i = 0; i < n; i++) { buf.set(src.subarray(ord[i]*F, ord[i]*F + F), i*F); ranks[i] = buf[i*F + 11]; }
  const g = new THREE.InstancedBufferGeometry(), ib = new THREE.InstancedInterleavedBuffer(buf, F);
  g.setAttribute('position', quad); g.setIndex([0, 1, 2, 2, 1, 3]);
  [['aA', 3, 0], ['aB', 3, 3], ['aAnchor', 2, 6], ['aK', 4, 8], ['aS', 4, 12], ['aT', 2, 16]].forEach(([nm, sz, off]) => g.setAttribute(nm, new THREE.InterleavedBufferAttribute(ib, sz, off)));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);   // a posição real sai do shader; sem isto o three tenta medir o quadrilátero
  const m = new THREE.Mesh(g, matTraco); m.frustumCulled = false; scene.add(m);
  return { mesh: m, geo: g, n, ranks };
}
const HD = CH * Math.SQRT1_2;
const pedacos = chunks.map((l, i) => l.length ? Object.assign(malha(l, true), { cx: (i % NCH + .5)*CH, cz: (Math.floor(i / NCH) + .5)*CH }) : null).filter(Boolean);
pedacos.forEach(p => { p.mesh.renderOrder = 1; });
const malhaSinais = malha(sinais, false); malhaSinais.mesh.renderOrder = 2;
const nSeg = pedacos.reduce((a, p) => a + p.n, 0) + malhaSinais.n;
chunks.length = 0; sinais.length = 0;
function contaAte(ranks, f) { let a = 0, b = ranks.length; while (a < b) { const m = a + b >> 1; if (ranks[m] < f) a = m + 1; else b = m; } return a; }

/* ================= estado ================= */
const nav = { pos: new THREE.Vector2(mod(SPOTS[EU].x), mod(SPOTS[EU].z + P.MIRA_Z)), vel: new THREE.Vector2(), drag: null };   // a visita começa parada no totem do Beto
const LIVRE = Q.has('x') || Q.has('zoom');                                // endereço com lugar marcado (?x=&z=&zoom=): sem abertura
if (Q.has('x')) nav.pos.set(mod(+Q.get('x')), mod(+Q.get('z')));
const cam = { gaze: 0, bank: 0, yaw: 0, pitch: P.PITCH_REST*RAD, dist: P.CAM_DIST };
const fold = { e: 0, swing: 0 };
const chaoCursor = new THREE.Vector2().copy(nav.pos);
foc.copy(nav.pos);
const ptr = { x: -1, y: -1, in: false, type: 'mouse' };
const keys = new Set();
let mode = FRACO ? 'center' : 'hover';
let active = -1, pinned = -1, lost = 0, district = -1, moved = 0, ready = false;
let fall = null, falls = 0, side0 = 0, focSide = 1, wcB = 0, dBorda = 1e3, tilt = 0;
let zoom = LIVRE ? +Q.get('zoom') || 0 : P.ABRE_ZOOM * (portrait ? P.ABRE_RETRATO : 1), zoomT = zoom, fly = null, pinch = null, notas = 0, notaDe = -1, segDrawn = 0;
let parado = LIVRE ? -1 : EU, alt = 0, focar = -1, focoLab = -1, sobre = -1, aceso = -1;   // viagem: em qual totem a câmera está parada, quanto subiu, quem recebe o foco ao chegar; rótulo com foco, sob o cursor, e o que está aceso
let chega = null;                                                         // totem clicado de longe: { i, t } = qual, e quanto falta de pausa para a tela abrir depois que a câmera chegar
let abre = LIVRE || !P.ABRE_ZOOM ? -1 : 0;                                // abertura: há quanto tempo (s); -1 = acabou ou a pessoa já agiu
const placaDe = i => SPOTS[i].H - SPOTS[i].G * (portrait ? .85 : .55);       // altura para onde o mergulho olha: a placa do totem (em pé, mais baixo: o totem inteiro cabe acima da fileira de sinais)
let olha = parado >= 0 ? placaDe(parado) : P.ZOOM_OLHA;
const tp = new Map();
const sig = new Float32Array(NS), rev = new Float32Array(NS);
const rects = SPOTS.map(() => ({ vis: false, x0: 0, y0: 0, x1: 0, y1: 0, cx: 0, cy: 0, top: 0, bot: 0, h: 0 }));

/* ================= rótulo de cada totem: o nome em HTML de verdade =================
   É um link: tem foco por teclado, nome acessível e Enter abre. O ponteiro passa por ele (pointer-events: none) e quem responde
   é o canvas, com a área do totem somada à do rótulo: assim arrastar, rodar a roda e clicar funcionam igual em cima dele. */
const labs = SPOTS.map((s, i) => { const eu = i === EU, t = TOP[s.top], a = document.createElement('a');
  a.className = 'totem ' + s.tipo; a.style.setProperty('--cor', eu ? EU_COR : t.cor); a.style.setProperty('--tinta-s', eu ? EU_TINTA : t.tinta);
  a.href = s.hash; a.setAttribute('aria-label', s.rot || (s.tipo === 'topico' ? `Abrir o tópico ${s.nome}` : `Abrir ${s.nome}, ${t.nome}`));
  a.innerHTML = `<span class="in"><span>${eu ? '<b></b><span class="etq"></span>' : '<span class="etq"></span><b></b>'}</span><i class="go" aria-hidden="true">→</i></span>`;   // no do Beto o nome vem em cima, grande: é o letreiro, e agora também a porta do Perfil
  a.addEventListener('click', e => { e.preventDefault(); entra(i); });
  a.addEventListener('focus', () => { focoLab = i; }); a.addEventListener('blur', () => { if (focoLab === i) focoLab = -1; });
  a.querySelector('.etq').textContent = s.etq; a.querySelector('b').textContent = s.nome;
  $('#totens').appendChild(a); return Object.assign(a, { w: 0, h: 0, vis: false, tf: '', go: a.querySelector('.go'), lado: 1 }); });   // lado: para onde a seta aponta (1 = direita, -1 = esquerda)
const casaEl = $('#casa'); let casaOn = true;                              // o nome no canto: aparece quando o totem do Beto sai da tela, e leva de volta a ele
casaEl.addEventListener('click', e => { e.preventDefault(); viaja(EU); });
const idDe = i => i === EU ? 'abertura' : SPOTS[i].hash;                   // nome de cada totem no estado exposto (o do Beto continua «abertura»)
const fixa = i => { parado = i; pinned = active = SPOTS[i].hash ? i : -1; };   // a câmera parou neste totem
const medeLabs = () => labs.forEach(a => { a.w = a.offsetWidth; a.h = a.offsetHeight; });
medeLabs(); addEventListener('resize', medeLabs); document.fonts.ready.then(medeLabs);

/* ================= entrada: arrastar = puxar o chão; rolar ou pinçar = mergulhar; toque curto = escolher ================= */
// chão (zona plana) sob um ponto da tela; nulo se o raio não pousa nela
function chaoEm(x, y) { if (tilt) return null; ray.setFromCamera(ndc.set(x/innerWidth*2 - 1, 1 - y/innerHeight*2), camera); const o = ray.ray.origin, dr = ray.ray.direction; if (dr.y > -.02) return null;
  const k = -o.y/dr.y, hx = o.x + dr.x*k, hz = o.z + dr.z*k; return (hx - foc.x)*nrm.x + (hz - foc.y)*nrm.y < bendH - 1 ? [hx, hz] : null; }
const pinca = () => { const [a, b] = [...tp.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
canvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  if (e.pointerType === 'touch') { tp.set(e.pointerId, [e.clientX, e.clientY]); if (tp.size === 2) { nav.drag = null; fly = null; chega = null; pinch = { d0: pinca(), z0: zoomT }; return; } }
  if (nav.drag) return;
  canvas.setPointerCapture(e.pointerId); ptr.x = e.clientX; ptr.y = e.clientY; ptr.type = e.pointerType; ptr.in = true;
  if (e.pointerType !== 'mouse') mode = 'center';
  nav.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, dy: 0, moved: false, type: e.pointerType };
});
canvas.addEventListener('pointermove', e => {
  if (tp.has(e.pointerId)) tp.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch) { if (tp.size === 2) { zoomT = clamp(pinch.z0 + Math.log(pinca() / pinch.d0) * P.PINCA, -1, 1); if (zoomT > zoom && active >= 0) pinned = active; hideHint(); } return; }
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.type = e.pointerType; ptr.in = true; if (e.pointerType === 'mouse') mode = 'hover';
  const d = nav.drag; if (!d || d.id !== e.pointerId) return;
  if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > P.TAP_PX * (d.type === 'mouse' ? .6 : 1)) { d.moved = true; d.x = d.x0; d.y = d.y0; pinned = -1; fly = null; chega = null; hideHint(); canvas.style.cursor = 'grabbing'; }   // conta desde o primeiro toque: o ponto agarrado é o que fica sob o dedo (a v4 descartava o limiar)
  if (d.moved) { d.dx += e.clientX - d.x; d.dy += e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; }
});
const release = e => {
  tp.delete(e.pointerId); if (pinch) { if (tp.size < 2) pinch = null; return; }
  const d = nav.drag; if (!d || d.id !== e.pointerId) return; nav.drag = null; canvas.style.cursor = '';
  if (e.type === 'pointerup' && !d.moved && (d.type === 'mouse' || performance.now() - d.t0 < P.TAP_MS)) tap(e.clientX, e.clientY, d.type);
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
// o toque já foi tratado no pointerup. Sem isto o navegador ainda manda um clique uns 20 ms depois, e ele caía na tela que o toque acabara de
// abrir: tocar no totem do tema abria um cliente ou uma peça que estivesse sob o dedo
canvas.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') ptr.in = false; });
function mergulha(dz) { zoomT = clamp(zoomT + dz, -1, 1); if (dz > 0 && active >= 0) pinned = active; if (zoomT < P.REV0 * .6 && !fly && parado < 0) pinned = -1; hideHint(); }   // a roda não interrompe mais a viagem: só muda o zoom com que ela chega
canvas.addEventListener('wheel', e => { e.preventDefault(); if (C.aberto()) return; mergulha((e.deltaMode ? e.deltaY * 33 : e.deltaY) * P.RODA); }, { passive: false });
const KEYMAP = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] };
addEventListener('keydown', e => {
  if (C.aberto() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest && e.target.closest('#menu')) return;                          // dentro do menu as teclas são do menu
  if (KEYMAP[e.key]) { keys.add(e.key); mode = 'center'; pinned = -1; fly = null; chega = null; hideHint(); e.preventDefault(); }
  else if (e.key === '+' || e.key === '=') mergulha(.16); else if (e.key === '-' || e.key === '_') mergulha(-.16);
  else if (e.key === 'Escape') { zoomT = 0; pinned = -1; fly = null; chega = null; focar = -1; }
  else if (e.key === 'Enter' && active >= 0 && !(e.target.closest && e.target.closest('a, button'))) entra(active);   // com o foco no rótulo do totem, o Enter é o do próprio link
});
addEventListener('keyup', e => keys.delete(e.key));
addEventListener('blur', () => keys.clear());
$('#zMais').onclick = () => mergulha(.26);
$('#zMenos').onclick = () => mergulha(-.3);
function hitAt(x, y) { let best = -1, bd = 1e9;
  // em cima da placa ou do rótulo de um totem: ganha o que está na frente. O de trás (bairro da mesma coluna, com o mundo plano) fica coberto,
  // mesmo que a área dele também contenha o ponto. Totem sem página (hoje nenhum) não abre nada, mas tapa o que está atrás dele
  rects.forEach((r, i) => { if (r.on && r.z < bd && ((x >= r.bx0 && x <= r.bx1 && y >= r.by0 && y <= r.py) || (r.lab && x >= r.lx0 && x <= r.lx1 && y >= r.ly0 && y <= r.ly1))) { bd = r.z; best = i; } });
  if (best >= 0) return rects[best].vis ? best : -1;
  bd = 1e9;                                                              // fora delas, a área generosa de cada totem (já somada à do rótulo)
  rects.forEach((r, i) => { if (!r.vis || x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) return; const d = Math.hypot((x - r.cx)/(r.x1 - r.x0), (y - r.cy)/(r.y1 - r.y0)); if (d < bd) { bd = d; best = i; } }); return best; }   // áreas sobrepostas: ganha aquela de cujo centro o ponto está proporcionalmente mais perto
/* A viagem: o menu (ou um clique perto de um totem) leva a câmera até o totem e ela PARA enquadrada nele, esperando o clique.
   Um segundo pedido no meio do caminho redireciona, partindo da velocidade que a câmera tinha.
   abrir = a viagem nasceu de um clique no próprio totem: chegando, a tela abre depois de CHEGA_PAUSA (ver entra). */
function viaja(i, abrir = false) {
  if (i < 0) return;
  chega = abrir && SPOTS[i].hash ? { i, t: P.CHEGA_PAUSA } : null;
  const s = SPOTS[i], dx = wrapTo(s.x, nav.pos.x) - nav.pos.x, dz = wrapTo(s.z + P.MIRA_Z, nav.pos.y) - nav.pos.y, dist = Math.hypot(dx, dz);
  pinned = active = s.hash ? i : -1; lost = 0; parado = -1; focar = s.hash ? i : -1; zoomT = 0; fall = null; nav.drag = null; keys.clear(); hideHint();
  if (RM || dist < .2) {                                // movimento reduzido: corte com fusão curta em vez de voo
    if (dist >= .2) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    pousa(i); zoom = zoomT; return; }
  fly = { i, x0: nav.pos.x, z0: nav.pos.y, dx, dz, vx0: fly ? fly.vx : nav.vel.x, vz0: fly ? fly.vz : nav.vel.y, vx: 0, vz: 0, t: 0, dur: mix(P.VIAGEM_T0, P.VIAGEM_T1, sst(10, 70, dist)) };
  nav.vel.set(0, 0);
}
function pousa(i) { const s = SPOTS[i]; nav.pos.set(mod(s.x), mod(s.z + P.MIRA_Z)); foc.copy(nav.pos); chaoCursor.copy(nav.pos); nav.vel.set(0, 0); side0 = 0; fall = null; fly = null; nav.drag = null; keys.clear(); fixa(i); }
/* Clique, toque ou Enter num totem. A tela NUNCA abre direto de longe (Beto, 04/12/2026): primeiro a câmera viaja até o totem; chegando, a tela
   abre sozinha (ABRE_AO_CHEGAR) ou, com ele desligado, a câmera para e espera o segundo clique, como no menu. Só abre na hora o totem em que a
   câmera já está parada. Com movimento reduzido não há viagem: vale a regra de antes (abre direto). */
function entra(i) { if (i === parado || RM) C.ir(SPOTS[i].hash); else viaja(i, P.ABRE_AO_CHEGAR); }
function tap(x, y, type) {
  const h = hitAt(x, y);
  if (h >= 0) entra(h);                                                                // em cima do totem (ou do rótulo): vai até ele e abre
  else if (type === 'mouse' && active >= 0 && sig[active] > .3) viaja(active);         // perto dele: a câmera vai até lá e espera
  else { pinned = -1; chega = null; }
}
const notaEl = $('#nota');
C.aoMenu = h => viaja(SPOTS.findIndex(s => s.hash === h));                            // o menu não abre mais a página: leva até o totem
// as páginas avisam quando abrem: o mundo já fica parado no totem certo, para a volta
C.aoAbrir = p => { const s = SPOTS.find(q => q.hash === p.hash); if (!s) return; pousa(s.i); abre = -1; zoom = zoomT = 0; olha = placaDe(s.i); sig[s.i] = 1; };
C.aoFechar = () => { last = performance.now(); focar = parado; };                      // ao voltar, o foco cai no totem de onde a página abriu
if (C.ponto) C.aoAbrir(C.ponto);
let hintOff = false;
function hideHint() { abre = -1; if (!hintOff) { hintOff = true; $('#dica').style.opacity = 0; } }   // a pessoa agiu: a dica some e a abertura para de segurar o zoom (o recuo nunca trava ninguém)

/* ================= laço ================= */
let marca0 = NaN, last = performance.now(), t0 = last, fpsN = 0, fpsT = 0, fps = 0;
const v3 = new THREE.Vector3(), tgt = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const toScreen = v => { v.project(camera); return v.z > -1 && v.z < 1; };
function step(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now; const t = (now - t0) / 1000;   // nunca negativo: no primeiro quadro o relógio do quadro vem antes do «last»
  fpsN++; fpsT += dt; if (fpsT >= 1) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
    if (ready && !C.aberto() && fps < 40 && (pr > 1 || P.LOD_APARELHO > .3)) { if (++slow >= 3) { slow = 0;                      // aparelho fraco: primeiro baixa a resolução em degraus, depois o orçamento de traços
      if (pr > 1) { pr = Math.max(1, pr - .25); renderer.setPixelRatio(pr); resize(); } else P.LOD_APARELHO = Math.max(.3, P.LOD_APARELHO * .8); } } else slow = 0; }
  if (!ready || C.aberto()) { expose(t); return; }                       // sob uma página o 3D descansa

  // --- navegação: o chão segue o dedo; ao soltar, inércia ---
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), d = nav.drag;
  if (fall) {
    fall.t += dt; const s = Math.min(fall.t / P.QUEDA_T, 1), es = s*s*s*(s*(s*6 - 15) + 10);
    let lat = 0; for (const k of keys) lat += KEYMAP[k][0] * 6 * dt;
    if (d && d.moved) { lat -= d.dx * 2 * cam.dist * Math.tan(camera.fov * RAD / 2) / innerHeight; d.dx = d.dy = 0; }
    const gz = -fall.side * (es - fall.es) * fall.L; fall.es = es; lat *= P.QUEDA_GUIA;
    nav.pos.x += lat; nav.pos.y += gz; moved += Math.hypot(lat, gz); nav.vel.set(lat / dt * .3, gz / dt);
    if (s >= 1) { nav.vel.set(0, -fall.side * P.QUEDA_SAIDA); side0 = -fall.side; fall = null; }
  } else if (d && d.moved) {
    const kx = 2 * cam.dist * Math.tan(camera.fov * RAD / 2) / innerHeight * P.DRAG_GAIN, ky = kx / Math.sin(cam.pitch);
    let gx = -d.dx*kx*cy + d.dy*ky*sy, gz = -d.dx*kx*sy - d.dy*ky*cy;               // conta da v4: vale no foco
    if (P.DRAG_LOCAL && (d.dx || d.dy)) { const a = chaoEm(d.x - d.dx, d.y - d.dy), b = chaoEm(d.x, d.y);   // conta exata: onde o dedo estava e onde está, no chão
      if (a && b) { const ex = (a[0] - b[0]) * P.DRAG_GAIN, ez = (a[1] - b[1]) * P.DRAG_GAIN, m = Math.hypot(ex, ez), lim = Math.hypot(gx, gz) * 2.5;   // perto do horizonte o chão corre demais: limita
        if (m <= lim) { gx = ex; gz = ez; } else { gx = ex * lim / m; gz = ez * lim / m; } } }
    d.dx = d.dy = 0;
    nav.pos.x += gx; nav.pos.y += gz; moved += Math.hypot(gx, gz);
    const a = damp(14, dt); nav.vel.x += (gx/dt - nav.vel.x)*a; nav.vel.y += (gz/dt - nav.vel.y)*a;
  } else if (fly) {                                                      // viagem até um totem: curva de 5º grau (sai com a velocidade que tinha, chega parada). Sem inércia: a dobra não se arma
    fly.t += dt; const s = Math.min(fly.t / fly.dur, 1), s3 = s*s*s, hv = (s - 6*s3 + 8*s3*s - 3*s3*s*s) * fly.dur, hp = s3 * (10 - 15*s + 6*s*s);
    const x = fly.x0 + fly.vx0*hv + fly.dx*hp, z = fly.z0 + fly.vz0*hv + fly.dz*hp;
    if (dt > 0) { fly.vx = (x - nav.pos.x) / dt; fly.vz = (z - nav.pos.y) / dt; }
    moved += Math.hypot(x - nav.pos.x, z - nav.pos.y); nav.pos.set(x, z); nav.vel.set(0, 0); foc.copy(nav.pos);
    if (s >= 1) { fixa(fly.i); fly = null; side0 = 0; }
  } else {
    if (d) nav.vel.multiplyScalar(Math.exp(-14*dt));
    let kx = 0, kz = 0; for (const k of keys) { kx += KEYMAP[k][0]; kz += KEYMAP[k][1]; }
    nav.vel.x += (kx*cy + kz*sy) * P.KEY_ACC * dt; nav.vel.y += (kx*sy - kz*cy) * P.KEY_ACC * dt;
    nav.vel.multiplyScalar(Math.exp(-P.FRICTION*dt));
    nav.pos.addScaledVector(nav.vel, dt); moved += nav.vel.length()*dt;
  }
  if (nav.vel.length() > P.MAX_SPEED) nav.vel.setLength(P.MAX_SPEED);
  // --- zoom: rolar mergulha; o mergulho puxa o foco para o ponto aceso (ou para o chão sob o cursor) ---
  if (abre >= 0) { abre += dt; if (abre > P.ABRE_PAUSA) { zoomT = 0; if (zoom < .004) abre = -1; } }      // abertura: segura no totem do Beto e depois recua sozinha até o repouso
  const z0 = zoom; zoom += (zoomT - zoom) * damp(abre >= 0 ? P.ABRE_K : P.ZOOM_K, dt); if (Math.abs(zoomT - zoom) < .0005) zoom = zoomT;
  const zi = Math.max(zoom, 0), ez = zi*zi*(3 - 2*zi), zo = Math.max(-zoom, 0), fa = zo*zo*(3 - 2*zo), kf = 1 + (P.FORA_DIST - 1) * fa;   // ez: mergulho; fa: afastamento; kf: escala da câmera afastada
  if (zoom > z0 && !fly && !fall && !(d && d.moved)) { const k = Math.min(1, (zoom - z0) * P.ZOOM_IMA); let tx = null, tz;
    if (active >= 0) { tx = wrapTo(SPOTS[active].x, nav.pos.x); tz = wrapTo(SPOTS[active].z + P.MIRA_Z, nav.pos.y); }
    else if (mode === 'hover' && ptr.in) { tx = wrapTo(chaoCursor.x, nav.pos.x); tz = wrapTo(chaoCursor.y, nav.pos.y); }
    if (tx !== null) { nav.pos.x += (tx - nav.pos.x)*k; nav.pos.y += (tz - nav.pos.y)*k; } }
  for (const ax of ['x', 'y']) { const s = Math.floor(nav.pos[ax] / T) * T; if (s) { nav.pos[ax] -= s; foc[ax] -= s; chaoCursor[ax] -= s; if (fly) fly[ax === 'x' ? 'x0' : 'z0'] -= s; } }
  // a câmera sobe com a velocidade da viagem (curta: quase nada; longa: passa por cima das torres) e desce ao chegar
  const va = fly ? Math.hypot(fly.vx, fly.vz) : 0, altAlvo = sst(6, 46, va); alt += (altAlvo - alt) * damp(altAlvo > alt ? 6 : 8, dt); if (alt < .001) alt = 0;
  if (parado >= 0 && !fly && tdist(nav.pos.x, nav.pos.y, SPOTS[parado].x, SPOTS[parado].z + P.MIRA_Z) > 1.5) parado = -1;
  if (focar >= 0 && !fly && parado !== focar) focar = -1;
  if (chega && !fly) { if (parado !== chega.i) chega = null; else if ((chega.t -= dt) <= 0) { const h = SPOTS[chega.i].hash; chega = null; C.ir(h); } }   // chegou ao totem clicado de longe: só agora a tela abre

  // --- precipício: quem cruza a linha da borda cai por fora e pousa na outra face (igual à v4). A viagem passa por cima, não cai ---
  const Wb = P.BORDA_R * P.BORDA_A * RAD, cp = fall || fly ? null : cliffRel(nav.pos.y, Wb);
  if (cp !== null) {
    const sd = Math.sign(cp) || 1, dP = Math.abs(cp) - Wb/2;
    if (side0 && (dP <= 0 || (sd !== side0 && Math.abs(cp) < 12))) {
      falls++; hideHint(); fly = null; pinned = -1; zoomT = 0;                // a queda se vê de longe
      if (Wb > 0 && dP <= 0) fall = { side: side0, t: 0, es: 0, L: Wb + P.QUEDA_POUSO + dP };
      else { nav.pos.y -= side0 * (P.QUEDA_POUSO - Math.abs(cp)); foc.copy(nav.pos); nav.vel.multiplyScalar(.3); side0 = -side0;     // movimento reduzido: mundo plano, corte simples
        canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' }); }
    } else side0 = sd;
  }

  // --- dobra: cresce com o avanço, tomba para o lado do movimento e conforme o lugar (igual à v4) ---
  const vf = -nav.vel.y, vl = nav.vel.x, e = clamp(Math.hypot(Math.max(vf, 0), vl*.8) / P.FOLD_SPEED, 0, 1);
  fold.e += (e - fold.e) * damp(e > fold.e ? P.FOLD_UP : P.FOLD_DOWN, dt);
  const eg = fall || RM ? 0 : clamp((Math.hypot(Math.max(vf, 0), vl*.8) - P.GAZE_MIN) / (P.GAZE_FULL - P.GAZE_MIN), 0, 1) * (1 - wcB);
  cam.gaze += (eg - cam.gaze) * damp(eg > cam.gaze ? P.GAZE_UP : P.GAZE_DOWN, dt);
  const sw = (clamp(vl / 12, -1, 1) * P.SWING + Math.sin((nav.pos.x * 2 + nav.pos.y) * 2*Math.PI / T) * P.SWING_LUGAR) * RAD;
  fold.swing += (sw - fold.swing) * damp(Math.abs(sw) > Math.abs(fold.swing) ? P.SWING_K : P.SWING_BACK, dt);
  foc.lerp(nav.pos, damp(P.CAM_K, dt));
  wcB = 0; dBorda = 1e3;
  for (const zc of CLIFFS) { const c = zc - Wb/2, cf = wrapTo(foc.y, c) - c, sd = Math.abs(cf) > Wb/2 ? Math.sign(cf) : focSide, dd = sd*cf - Wb/2;
    const w = sst(sd > 0 ? P.BORDA_VE : P.BORDA_PERTO + 8, P.BORDA_PERTO, dd);
    if (w > wcB || dBorda === 1e3) { wcB = w; dBorda = dd; focSide = sd; } }
  const ee = fold.e*fold.e*(3 - 2*fold.e), swx = Math.sin(fold.swing), swz = -Math.cos(fold.swing);
  const kap = clamp((Math.sin((foc.x*2 + foc.y) * 2*Math.PI / T - .247) + Math.cos(Math.PI * P.CONVEXO)) * 2.5, -1, 1);
  if (wcB > .5) { nrm.set(0, -focSide); bendH = dBorda; bendR = P.BORDA_R; bendA = -P.BORDA_A * sst(.55, 1, wcB) * RAD; }
  else { nrm.set(swx, swz); bendH = P.HINGE * kf; bendR = P.R * kf;         // afastada, a dobra recua junto: a composição da tela se mantém e cabe mais cidade antes da parede
    bendA = (kap < 0 ? Math.min(mix(P.A_REST, P.A_GO, ee), P.A_CONVEXO) : mix(P.A_REST, P.A_GO, ee)) * kap * (1 - sst(0, .45, wcB)) * RAD; }
  bendA *= 1 - alt;                                                        // na viagem o papel desdobra: a câmera vê o caminho de cima
  const shift = P.SHIFT * (1 - P.FORA_SHIFT * Math.max(fa, alt));           // câmera longe ou alta: a janela da névoa recua para o chão perto da câmera não sumir
  win.set(foc.x + swx*shift/2, foc.y + (swz - 1)*shift/2);
  U.uFocus.value.copy(foc); U.uWin.value.copy(win); U.uN.value.copy(nrm); U.uBend.value.set(bendH, bendR, bendA);
  U.uFog.value.set(P.FOG0, P.FOG1); U.uTime.value = t; uSombra.value = P.SOMBRA_FACE;
  UL.uWref.value.set(P.W_REF, P.W_MIN, P.W_MAX); UL.uLod.value.set(P.LOD0, P.LOD1, P.LOD_LONGE, P.LOD_APARELHO); UL.uSig.value.set(P.SINAL_R, P.CLAREIRA, P.SINAL_TREME, P.EMBARALHO);
  uGround.value.set(Math.round(win.x / CELL) * CELL, Math.round(win.y / CELL) * CELL);

  // --- câmera: a da v4, mais o mergulho (aproxima, desce para a rua e ergue o olhar) ---
  const g = cam.gaze*cam.gaze*(3 - 2*cam.gaze), olhaAlvo = active >= 0 ? placaDe(active) : parado >= 0 ? placaDe(parado) : P.ZOOM_OLHA;
  olha += (olhaAlvo - olha) * damp(4, dt); if (Math.abs(olhaAlvo - olha) < .002) olha = olhaAlvo;
  cam.bank += ((fall ? 0 : clamp(vl*P.BANK, -P.BANK_MAX, P.BANK_MAX)) - cam.bank) * damp(3.5, dt);
  cam.yaw += (clamp(vl*P.YAW, -P.YAW_MAX, P.YAW_MAX) - cam.yaw) * damp(2.2, dt);
  tilt = U.uTilt.value = bendAt(foc.x, foc.y).th;
  const fora = P.BORDA_A ? Math.sin(Math.PI * clamp(Math.abs(tilt) / (P.BORDA_A * RAD), 0, 1)) : 0;
  cam.pitch = mix(mix(mix(mix(mix(P.PITCH_REST, P.ZOOM_PITCH, ez), P.FORA_PITCH, fa), P.PITCH_GO, g), P.VIAGEM_PITCH, alt), P.QUEDA_PITCH, fora) * RAD;
  cam.dist = (portrait ? P.CAM_DIST_RETRATO : P.CAM_DIST) * mix(1, P.ZOOM_DIST, ez) * kf * (1 + .08*g) * (1 + P.VIAGEM_ALT * alt) * (1 + P.QUEDA_ALT * fora);
  UL.uPerto.value.set(cam.dist * P.PERTO0, cam.dist * P.PERTO1, P.LONGE);
  const fx = Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), back = cam.dist*Math.cos(cam.pitch), look = mix((P.LOOK_REST + (portrait ? P.LOOK_RETRATO : 0)) * mix(1, .4, ez), P.LOOK_GO, g) * (1 - fora);
  rigid(foc.x, foc.y, -fx*back, cam.dist*Math.sin(cam.pitch), -fz*back, camera.position);
  rigid(foc.x, foc.y, -fz*Math.sin(cam.bank), Math.cos(cam.bank), fx*Math.sin(cam.bank), camera.up).sub(rigid(foc.x, foc.y, 0, 0, 0, v3));
  camera.lookAt(rigid(foc.x, foc.y, fx*look, P.LOOK_UP*g + olha*ez*(1 - g), fz*look, tgt)); camera.updateMatrixWorld();

  // --- chão sob o cursor (zona plana): é para onde o mergulho puxa quando nenhum ponto está aceso ---
  let sx = foc.x, sz = foc.y;
  if (mode === 'hover' && ptr.in && !tilt) { ray.setFromCamera(ndc.set(ptr.x/innerWidth*2 - 1, 1 - ptr.y/innerHeight*2), camera); const o = ray.ray.origin, dr = ray.ray.direction;
    if (dr.y < -.02) { const k = -o.y/dr.y, hx = o.x + dr.x*k, hz = o.z + dr.z*k; if ((hx - foc.x)*nrm.x + (hz - foc.y)*nrm.y < bendH + 4) { sx = hx; sz = hz; } } }
  chaoCursor.x += (sx - chaoCursor.x)*damp(7, dt); chaoCursor.y += (sz - chaoCursor.y)*damp(7, dt);

  // --- totens: onde cada um cai na tela (mesma conta da dobra), o rótulo de cada um, quem recebe o sinal ---
  const W = innerWidth, H = innerHeight;
  SPOTS.forEach((s, i) => {
    const r = rects[i], G = s.G, el = labs[i]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ok = true;
    for (const [u, v] of [[-.56, 0], [.56, 0], [-.56, 1], [.56, 1]]) { ok = toScreen(rigid(s.x, s.z, u*G, v*(s.H + .05*G), 0, v3)) && ok; const px = (v3.x + 1)/2*W, py = (1 - v3.y)/2*H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    const fog = clamp((Math.hypot(wrapTo(s.x, win.x) - win.x, wrapTo(s.z, win.y) - win.y) - P.FOG0) / (P.FOG1 - P.FOG0), 0, 1);
    const fundo = -rigid(s.x, s.z, 0, s.H/2, 0, v3).applyMatrix4(camera.matrixWorldInverse).z;      // entre a câmera e o foco o totem se apaga, como os prédios
    // atrás do totem em que a câmera parou e em cima dele na tela (bairros da mesma coluna, com o mundo plano ou a câmera afastada): fica sem rótulo e sem alvo
    const p = pinned >= 0 && pinned !== i ? rects[pinned] : null, tapado = !!p && p.vis && fundo > p.z && x0 < p.bx1 && x1 > p.bx0 && y0 < p.by1 && y1 > p.by0;
    r.z = fundo; r.bx0 = x0; r.bx1 = x1; r.by0 = y0; r.by1 = y1; r.py = y0 + (y1 - y0) * .5;      // a placa ocupa a metade de cima do totem
    r.cx = (x0 + x1)/2; r.cy = (y0 + y1)/2; r.top = y0; r.bot = y1; r.h = y1 - y0; const hw = Math.max(x1 - x0, P.HIT_MIN)/2 + 4, hh = Math.max(y1 - y0, P.HIT_MIN)/2 + 4;
    r.x0 = r.cx - hw; r.x1 = r.cx + hw; r.y0 = r.cy - hh; r.y1 = r.cy + hh;
    const vis = ok && !tapado && fog < .55 && r.cx > 0 && r.cx < W && r.cy > 0 && r.cy < H && fundo > cam.dist * mix(P.PERTO0, P.PERTO1, .7);
    r.on = vis; r.vis = vis && !!s.hash;                                     // só é alvo quem tem página
    // o rótulo: preso ao mastro, logo abaixo da placa. Tópico e abertura: sempre à vista. Cliente: só quando aceso
    let mostra = vis && (s.tipo !== 'cliente' || (i === active && sig[i] > .25));
    if (mostra) { toScreen(rigid(s.x, s.z, 0, s.H - G*1.07, 0, v3)); const lx = clamp((v3.x + 1)/2*W - el.w/2, 8, W - el.w - 8), ly = Math.min((1 - v3.y)/2*H + 3, H - el.h - 8), tf = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`;
      // o rótulo não aparece em cima da placa nem do rótulo de um totem que está na frente (os outros valem pelo quadro anterior)
      mostra = !rects.some(j => j !== r && j.on && j.z < fundo && ((lx < j.bx1 && lx + el.w > j.bx0 && ly < j.py && ly + el.h > j.by0) || (j.lab && lx < j.lx1 && lx + el.w > j.lx0 && ly < j.ly1 && ly + el.h > j.ly0)));
      if (mostra) { if (tf !== el.tf) el.style.transform = el.tf = tf; r.lx0 = lx; r.lx1 = lx + el.w; r.ly0 = ly; r.ly1 = ly + el.h;
        r.x0 = Math.min(r.x0, lx); r.x1 = Math.max(r.x1, lx + el.w); r.y0 = Math.min(r.y0, ly); r.y1 = Math.max(r.y1, ly + el.h); } }
    r.lab = mostra;
    // a seta do rótulo é placa de orientação: aponta o lado (esquerda ou direita da câmera) por onde o totem fica mais perto, pelo caminho mais curto
    // do mundo que dá a volta. No totem em que a câmera está parada ela aponta para a frente da leitura (→ = entrar)
    if (mostra && el.go) { const lat = (wrapTo(s.x, foc.x) - foc.x)*cy + (wrapTo(s.z, foc.y) - foc.y)*sy, lado = i === parado ? 1 : lat < -P.SETA_FOLGA ? -1 : lat > P.SETA_FOLGA ? 1 : el.lado;
      if (lado !== el.lado) { el.lado = lado; el.go.textContent = lado < 0 ? '←' : '→'; el.classList.toggle('esq', lado < 0); } }
    if (mostra !== el.vis) { el.vis = mostra; el.classList.toggle('vis', mostra); if (!mostra && document.activeElement === el) canvas.focus({ preventScroll: true }); }
  });
  if (focar >= 0 && !fly && labs[focar].vis) { labs[focar].focus({ preventScroll: true }); focar = -1; }      // chegou: o foco vai para o totem, que espera o clique ou o Enter
  if (casaOn !== !labs[EU].vis) { casaOn = !casaOn; casaEl.classList.toggle('on', casaOn); if (!casaOn && document.activeElement === casaEl) canvas.focus({ preventScroll: true }); }
  let cand = -1, forca = 1, perto = false; sobre = mode === 'hover' && ptr.in && !(d && d.moved) ? hitAt(ptr.x, ptr.y) : -1;
  if (focoLab >= 0 && rects[focoLab].vis) cand = focoLab;                    // foco de teclado no rótulo
  else if (sobre >= 0) cand = sobre;                                         // cursor em cima do totem
  else if (pinned >= 0 && rects[pinned].vis) cand = pinned;                  // a câmera parou nele
  else if (mode === 'hover') { if (ptr.in && !(d && d.moved)) { let bd = P.SINAL_PX; rects.forEach((r, i) => { if (!r.vis) return; const dd = Math.hypot(Math.max(r.x0 - ptr.x, 0, ptr.x - r.x1), Math.max(r.y0 - ptr.y, 0, ptr.y - r.y1)) * (i === active ? .85 : 1); if (dd < bd) { bd = dd; cand = i; } });
    forca = 1 - .65 * sst(.3, 1, bd / P.SINAL_PX); perto = true; } }         // cursor só por perto: o sinal cresce com a proximidade, mas o rótulo não acende
  else { let bd = P.AIM_R * Math.min(W, H); rects.forEach((r, i) => { if (!r.vis || (i === EU && abre >= 0)) return;   /* durante a abertura a mira não acende o totem do Beto: ela fica como era */ const dd = Math.hypot(r.cx - W/2, r.cy - H*(P.AIM_Y - .08)) * (i === active ? .8 : 1); if (dd < bd) { bd = dd; cand = i; } }); }
  if (cand >= 0) { active = cand; lost = 0; } else if (active >= 0 && (lost += dt) > (mode === 'hover' ? .3 : .15)) active = -1;
  const revAlvo = sst(P.REV0, P.REV1, zoom);
  for (let i = 0; i < NS; i++) { const gs = i === active ? forca : 0, gr = i === active ? revAlvo : 0;
    if (RM) { sig[i] = gs; rev[i] = gr; } else { sig[i] += (gs - sig[i]) * damp(gs > sig[i] ? 7 : 3, dt); rev[i] += (gr - rev[i]) * damp(5, dt); if (sig[i] < .003) sig[i] = 0; if (rev[i] < .003) rev[i] = 0; }
    uSpotV.value[i].x = sig[i]; uSpotV.value[i].y = rev[i]; }
  if (!d || !d.moved) canvas.style.cursor = sobre >= 0 ? 'pointer' : '';
  // rótulo aceso = «aqui abre»: só quando o clique (ou o Enter) abre de fato: cursor em cima, foco, mira, ou câmera parada nele
  const ac = perto ? -1 : cand;
  if (ac !== aceso) { if (aceso >= 0) labs[aceso].classList.remove('on'); if (ac >= 0) labs[ac].classList.add('on'); aceso = ac; }
  // --- anotação à mão (rara: só nos três primeiros totens que acendem) ---
  if (aceso >= 0 && sig[aceso] > .6 && (notaDe === aceso || notas < 3)) {
    if (notaDe !== aceso) { notaDe = aceso; notas++; notaEl.textContent = 'é por aqui: ' + (focoLab === aceso ? 'tecle Enter' : mode === 'hover' ? 'clique' : 'toque'); }
    const r = rects[aceso]; notaEl.style.transform = `translate3d(${clamp(r.cx + 50, 8, W - 190).toFixed(1)}px,${clamp(r.top - 34, 70, H - 40).toFixed(1)}px,0) rotate(-5deg)`; notaEl.classList.add('on');
  } else notaEl.classList.remove('on');

  // --- rótulo discreto do bairro ---
  const reg = districtAt(nav.pos.x, nav.pos.y)[0];
  if (reg !== district) { const el = $('#regiao'); el.textContent = TOP[reg].nome; if (!RM && district >= 0) el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.32,.72,0,1)' }); district = reg;
    document.querySelectorAll('#menuLista a').forEach((a, k) => k === reg ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')); }   // o menu marca o bairro onde a câmera está

  // --- orçamento de traços: cada pedaço do mundo desenha só a fração que a distância pede; atrás da câmera e além da névoa, nada ---
  const cpx = foc.x - fx*back, cpz = foc.y - fz*back; segDrawn = malhaSinais.n;
  for (const p of pedacos) { const dx = wrapTo(p.cx, win.x) - win.x, dz = wrapTo(p.cz, win.y) - win.y, dmin = Math.max(0, Math.hypot(dx, dz) - HD); let n = 0;
    if (dmin < P.FOG1 && (tilt !== 0 || fall || (win.x + dx - cpx)*fx + (win.y + dz - cpz)*fz + HD > -1))
      n = contaAte(p.ranks, mix(1, P.LOD_LONGE, sst(P.LOD0, P.LOD1, dmin)) * P.LOD_APARELHO);
    p.mesh.visible = n > 0; p.geo.instanceCount = n; segDrawn += n; }

  // --- só redesenha quando algo mudou (parado, sem sinal tremendo, a tela fica como está e o aparelho descansa) ---
  let soma = 0; for (let i = 0; i < NS; i++) soma += sig[i] * (i + 1) + rev[i] * (i + 37);
  const marca = foc.x*3.1 + foc.y*7.3 + zoom*11 + olha*37 + bendA*13 + bendH*.7 + nrm.x*17 + cam.pitch*19 + cam.bank*23 + cam.yaw*29 + cam.dist*31 + soma + uRes.value.x + pr + P.LOD_APARELHO;
  if (!(Math.abs(marca - marca0) <= 1e-6) || (P.SINAL_TREME > 0 && soma > .01)) { marca0 = marca; renderer.render(scene, camera); }   // «!(<=)» e não «>»: marca0 nasce NaN, e com «>» o primeiro quadro nunca era desenhado (tela em branco até o primeiro sinal)
  expose(t);
}

/* ================= estado exposto para verificação ================= */
const proto = window.__proto = { P, segmentos: nSeg, works: SPOTS.filter(s => s.hash).map(s => ({ id: s.hash, nome: s.nome, tipo: s.tipo, top: TOP[s.top].id, x: s.x, z: s.z })),
  pieces: () => rects.map((r, i) => ({ id: idDe(i), tipo: SPOTS[i].tipo, vis: r.vis, x: r.cx, y: r.cy, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, top: r.top, bot: r.bot, h: r.h, sig: sig[i], rev: rev[i], rotulo: labs[i].vis, aceso: i === aceso, seta: labs[i].go ? labs[i].lado : 0 })),
  groundAt: (x, y) => { ray.setFromCamera(ndc.set(x/innerWidth*2 - 1, 1 - y/innerHeight*2), camera); const o = ray.ray.origin, d = ray.ray.direction, k = -o.y/d.y; return [o.x + d.x*k, o.z + d.z*k]; },
  screenOf: (x, z) => { v3.set(wrapTo(x, foc.x), 0, wrapTo(z, foc.y)).project(camera); return [(v3.x + 1)/2*innerWidth, (1 - v3.y)/2*innerHeight]; },
  viaja: i => viaja(typeof i === 'string' ? SPOTS.findIndex(s => s.hash === i) : i),
  // custo real de um quadro: desenha n vezes forçando a GPU a terminar (readPixels) e devolve ms por quadro e o nome da placa
  medir: (n = 30) => { const gl = renderer.getContext(), px = new Uint8Array(4), a = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const e = gl.getExtension('WEBGL_debug_renderer_info'); return { ms: +((performance.now() - a) / n).toFixed(2), gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', segDrawn, pr }; },
  ir: (x, z, zm) => { nav.pos.set(mod(x), mod(z)); foc.copy(nav.pos); nav.vel.set(0, 0); side0 = 0; fly = null; pinned = parado = -1; if (zm !== undefined) zoom = zoomT = zm; } };
function expose(t) {
  Object.assign(proto, { ready, t, fps, pos: nav.pos.toArray(), speed: nav.vel.length(), moved, district, districtName: district >= 0 ? TOP[district].nome : '',
    cam: { pos: camera.position.toArray(), pitch: cam.pitch / RAD, dist: cam.dist, bank: cam.bank, yaw: cam.yaw },
    fold: { angle: bendA / RAD, kind: wcB > .5 ? 'precipicio' : bendA < 0 ? 'planeta' : 'tubo', borda: wcB, dBorda, swing: fold.swing / RAD, energy: fold.e,
      yAhead: bendAt(foc.x + nrm.x*(Math.max(bendH, 0) + 30), foc.y + nrm.y*(Math.max(bendH, 0) + 30)).y },
    falls, falling: !!fall, tilt: tilt / RAD, flying: !!fly, zoom, zoomT, alt, abrindo: abre >= 0,
    viagem: fly ? { para: idDe(fly.i), t: fly.t, dur: fly.dur } : null,                    // viajando: para qual totem, há quanto tempo, quanto dura
    abrira: chega ? idDe(chega.i) : null,                                                   // totem clicado de longe: a tela dele abre quando a câmera chegar
    parado: parado >= 0 ? idDe(parado) : null,                                              // parado em qual totem, esperando o clique
    aceso: aceso >= 0 ? SPOTS[aceso].hash : null, foco: focoLab >= 0 ? SPOTS[focoLab].hash : null, cursor: canvas.style.cursor,
    active: active >= 0 ? SPOTS[active].hash : null, sig: active >= 0 ? sig[active] : 0, rev: active >= 0 ? rev[active] : 0, mode,
    page: C.aberto() ? location.hash : null, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: pr, segDrawn });
}

/* ================= início ================= */
let looping = false;
const loop = () => { if (!looping) { looping = true; last = performance.now(); renderer.setAnimationLoop(step); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { renderer.setAnimationLoop(null); looping = false; } else loop(); });
ready = true;
$('#carrega').style.opacity = 0; canvas.classList.add('on');
{ const dica = $('#dica'); dica.textContent = FRACO ? 'arraste para andar · toque num totem para abrir' : 'arraste ou use as setas · clique num totem para abrir'; dica.style.opacity = 1; setTimeout(hideHint, 8000); }
loop();
