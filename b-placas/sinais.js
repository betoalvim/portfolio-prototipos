/* Os sinais das placas: traço à mão gerado por código, sem imagem.
   Cada sinal é uma lista de traços numa caixa 100 × 100:
     l x y x y …   linha aberta        p x y x y …   polígono fechado
     c cx cy r     círculo             e cx cy rx ry elipse
     a cx cy r a0 a1  arco (graus; 0 = direita, 90 = baixo)
     q x y cx cy x y  curva            d x y         ponto de tinta
   O desenho nunca sai igual: cada placa passa uma semente e a mão treme de outro jeito.
   Nenhum sinal é logo de cliente nem pedaço de logo. */
window.Sinais = (() => {
  'use strict';
  const D = {
    // ---- símbolos dos tópicos (a identidade de cada um; repetem no menu, na galeria e na peça)
    editorial: 'p 24 14 76 14 76 86 24 86|l 33 27 67 27|l 33 40 33 74|l 44 40 44 74|l 56 40 56 74|l 67 40 67 74',
    redes: 'e 50 43 33 25|l 33 64 27 84 49 67|d 37 43|d 50 43|d 63 43',
    esportivo: 'c 50 50 31|a 14 50 31 -54 54|a 86 50 31 126 234',
    identidade: 'p 50 12 71 46 29 46|c 31 69 16|p 56 54 85 54 85 83 56 83',
    logos: 'c 50 50 33|l 50 29 50 71|l 32 39 68 61|l 32 61 68 39',
    apps: 'p 31 11 67 11 67 89 31 89|l 43 20 55 20|d 49 79|l 76 30 85 23|l 78 42 90 42|l 76 54 85 61',
    clientes: 'c 36 33 11|a 36 80 25 207 333|c 68 41 8|a 68 80 17 216 324',
    perfil: 'p 13 22 87 22 87 78 13 78|c 33 43 9|a 33 72 15 205 335|l 55 40 77 40|l 55 52 77 52|l 55 64 69 64',
    // ---- sinais de cliente: uma pista do que está atrás
    livreto: 'l 50 27 50 81|q 50 27 34 15 15 26|l 15 26 15 78|q 15 78 34 68 50 81|q 50 27 66 15 85 26|l 85 26 85 78|q 85 78 66 68 50 81',
    jornal: 'p 19 21 81 21 81 79 19 79|l 28 33 72 33|l 28 46 46 46|l 28 56 46 56|l 28 66 46 66|p 54 45 72 45 72 68 54 68',
    balaoestrela: 'e 50 42 31 23|l 36 61 31 81 51 64|l 50 30 50 54|l 39 36 61 48|l 39 48 61 36',
    torre: 'l 50 11 30 89|l 50 11 70 89|l 25 36 75 36|l 34 59 66 59|l 39 36 62 59|l 61 36 38 59',
    cidade: 'l 11 85 89 85|p 18 85 18 47 36 47 36 85|p 40 85 40 21 60 21 60 85|p 64 85 64 57 82 57 82 85|d 50 34|d 50 49|d 27 60|d 73 69',
    pilha: 'p 31 31 79 31 79 85 31 85|l 24 77 24 23 71 23|l 17 69 17 15 63 15|l 41 47 69 47|l 41 59 69 59|l 41 71 58 71',
    cerquilha: 'l 39 17 32 83|l 65 17 58 83|l 19 38 83 38|l 15 62 79 62',
    garfo: 'l 50 46 50 89|l 35 13 35 35|l 50 13 50 46|l 65 13 65 35|q 35 35 37 48 50 46|q 65 35 63 48 50 46',
    camiseta: 'l 36 16 17 28 26 43 34 37 34 85 66 85 66 37 74 43 83 28 64 16|q 36 16 50 29 64 16',
    flamula: 'l 24 11 24 89|l 24 17 83 30 24 46|d 46 71|d 60 76|d 74 70',
    planta: 'p 17 17 83 17 83 83 17 83|l 17 52 46 52|l 46 52 46 34|a 46 83 20 180 270|l 63 17 63 44',
    disco: 'c 50 50 34|c 50 50 9|a 50 50 22 200 258|a 50 50 22 20 78',
    notas: 'e 30 75 9 7|e 66 69 9 7|l 39 75 39 26|l 75 69 75 20|l 39 26 75 20|l 39 37 75 31',
    podio: 'p 11 85 11 61 36 61 36 41 62 41 62 69 89 69 89 85|d 49 26',
    halter: 'l 13 50 87 50|p 22 30 32 30 32 70 22 70|p 68 30 78 30 78 70 68 70|l 13 42 13 58|l 87 42 87 58',
    raquete: 'e 40 38 22 27|l 52 61 79 89|l 29 24 51 53|l 25 41 55 35|d 79 28',
    medalha: 'l 34 11 50 46|l 66 11 50 46|c 50 66 20|c 50 66 7',
    velocimetro: 'a 50 63 35 180 360|l 15 63 85 63|l 50 63 69 38|d 50 63|l 26 44 31 49|l 50 28 50 35|l 74 44 69 49',
    capsula: 'l 30 36 70 36|l 30 64 70 64|a 30 50 14 90 270|a 70 50 14 270 450|l 50 36 50 64|l 81 15 81 29|l 74 22 88 22',
    cupula: 'a 50 34 33 0 180|l 13 34 87 34|l 22 85 78 85|l 50 67 50 85',
    revista: 'p 25 13 75 13 75 87 25 87|l 34 26 66 26|p 34 36 66 36 66 63 34 63|l 34 73 55 73',
    // ---- moldura: só as placas com conteúdo têm (cliente e, mais junto da borda, tópico)
    moldura: 'p 6.5 6.5 93.5 6.5 93.5 93.5 6.5 93.5',
    moldurao: 'p 5 5 95 5 95 95 5 95',
    // ---- enfeite: não levam a lugar nenhum
    sol: 'c 50 50 14|l 50 13 50 26|l 50 74 50 87|l 13 50 26 50|l 74 50 87 50|l 24 24 33 33|l 67 67 76 76|l 76 24 67 33|l 24 76 33 67',
    espiral: 'a 50 50 8 0 180|a 54 50 12 180 360|a 50 50 16 0 180|a 56 50 22 180 360|a 50 50 28 0 180',
    escada: 'l 34 13 30 87|l 66 13 70 87|l 33 28 67 28|l 32 44 68 44|l 31 60 69 60|l 30 76 70 76',
    grade: 'l 19 34 81 34|l 19 50 81 50|l 19 66 81 66|l 34 19 34 81|l 50 19 50 81|l 66 19 66 81',
    cruzpontos: 'l 50 15 50 85|l 15 50 85 50|d 30 30|d 70 30|d 30 70|d 70 70',
    zigue: 'l 14 31 30 19 46 31 62 19 78 31|l 14 55 30 43 46 55 62 43 78 55|l 14 79 30 67 46 79 62 67 78 79',
    ondas: 'q 14 34 32 17 50 34|q 50 34 68 51 86 34|q 14 58 32 41 50 58|q 50 58 68 75 86 58|d 50 81',
    seta: 'l 50 87 50 18|l 30 38 50 15 70 38|l 34 87 66 87',
    figura: 'c 50 24 10|l 50 34 50 62|l 30 45 70 45|l 50 62 36 87|l 50 62 64 87',
    olho: 'q 13 50 50 15 87 50|q 13 50 50 85 87 50|c 50 50 10|d 50 50',
    lua: 'a 46 50 28 50 310|a 66 50 22 106 254|d 80 24',
    triangulo: 'p 50 13 83 70 17 70|l 34 85 66 85|d 50 51',
    alvo: 'c 50 50 33|c 50 50 18|d 50 50',
    ampulheta: 'p 26 15 74 15 26 85 74 85',
    chave: 'c 32 34 16|l 44 46 83 85|l 66 68 76 58|l 76 78 85 69',
    pente: 'l 15 30 85 30|l 22 30 22 77|l 36 30 36 66|l 50 30 50 77|l 64 30 64 66|l 78 30 78 77',
    peixe: 'q 15 50 44 19 72 50|q 15 50 44 81 72 50|l 72 50 88 34|l 72 50 88 66|d 34 46',
    casa: 'l 15 50 50 17 85 50|l 26 44 26 85 74 85 74 44|p 44 85 44 62 56 62 56 85',
    arcos: 'a 50 80 12 180 360|a 50 80 24 180 360|a 50 80 36 180 360|l 11 80 89 80',
    caixax: 'p 19 19 81 19 81 81 19 81|l 19 19 81 81|l 81 19 19 81',
    pontilhado: 'p 14 14 86 14 86 86 14 86|d 29 29|d 50 29|d 71 29|d 29 50|d 50 50|d 71 50|d 29 71|d 50 71|d 71 71',
    vaivem: 'l 16 36 84 36|l 68 22 84 36 68 50|l 84 66 16 66|l 32 52 16 66 32 80',
    arvore: 'l 50 89 50 30|l 50 55 30 39|l 50 55 70 39|l 50 41 36 23|l 50 41 64 23|l 50 30 50 13',
    elo: 'c 34 50 16|c 66 50 16|l 50 19 50 81',
    montanha: 'l 10 79 34 34 50 60 66 28 90 79|c 77 19 6',
    taca: 'l 28 15 72 15|q 28 15 30 53 50 55|q 72 15 70 53 50 55|l 50 55 50 79|l 34 81 66 81',
    antena: 'l 50 87 50 40|c 50 30 9|a 50 30 21 200 340|a 50 30 33 212 328',
    regua: 'l 19 19 81 19|l 50 19 50 85|l 43 36 57 36|l 43 50 57 50|l 43 64 57 64',
    colchete: 'l 36 13 20 13 20 87 36 87|l 64 13 80 13 80 87 64 87|d 50 40|d 50 60',
    cometa: 'c 67 33 12|l 57 44 17 83|l 52 33 21 58|l 67 48 44 81',
  };
  const TOPICOS = ['editorial', 'redes', 'esportivo', 'identidade', 'logos', 'clientes', 'perfil', 'apps'];
  const ENFEITE = Object.keys(D).slice(Object.keys(D).indexOf('sol'));

  function rng(semente) {
    let s = (semente >>> 0) || 1;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const f = n => n.toFixed(1);

  // curva que passa pelos pontos (Catmull-Rom convertida em Bézier)
  function suave(P) {
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }

  // j = quanto a mão treme, em unidades da caixa; T gira o ponto em volta do centro
  function tracos(def, r, j, T) {
    let d = '', pt = '';
    const J = (k = 1) => (r() - .5) * 2 * j * k;
    for (const parte of def.split('|')) {
      const [k, ...n] = parte.trim().split(/\s+/), v = n.map(Number);
      if (k === 'l' || k === 'p') {
        const P = [];
        for (let i = 0; i < v.length; i += 2) P.push(T(v[i] + J(), v[i + 1] + J()));
        if (k === 'p') P.push([P[0][0] + J(.9), P[0][1] + J(.9)]);            // o polígono fecha quase no mesmo ponto
        d += `M${f(P[0][0])} ${f(P[0][1])}`;
        for (let i = 1; i < P.length; i++) {
          const [x0, y0] = P[i - 1], [x1, y1] = P[i], len = Math.hypot(x1 - x0, y1 - y0) || 1, o = (r() - .5) * len * .05 * j;
          d += `Q${f((x0 + x1) / 2 - (y1 - y0) / len * o)} ${f((y0 + y1) / 2 + (x1 - x0) / len * o)} ${f(x1)} ${f(y1)}`;
        }
      } else if (k === 'c' || k === 'e' || k === 'a') {
        const [cx, cy] = v, rx = v[2], ry = k === 'e' ? v[3] : v[2];
        const a0 = k === 'a' ? v[3] : r() * 360, a1 = k === 'a' ? v[4] : a0 + 372 + r() * 26;   // o círculo à mão passa do ponto de partida
        const n = Math.max(3, Math.round(Math.abs(a1 - a0) / 32)), P = [];
        for (let i = 0; i <= n; i++) {
          const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, w = 1 + (r() - .5) * .055 * j;
          P.push(T(cx + Math.cos(a) * rx * w + J(.3), cy + Math.sin(a) * ry * w + J(.3)));
        }
        d += suave(P);
      } else if (k === 'q') {
        const a = T(v[0] + J(), v[1] + J()), b = T(v[2] + J(2), v[3] + J(2)), c = T(v[4] + J(), v[5] + J());
        d += `M${f(a[0])} ${f(a[1])}Q${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])}`;
      } else if (k === 'd') {
        const [x, y] = T(v[0] + J(), v[1] + J()), q = 2.7 + r() * 1.5;
        pt += `M${f(x - q)} ${f(y)}a${f(q)} ${f(q * (.82 + r() * .36))} 0 1 0 ${f(q * 2)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-q * 2)} 0z`;
      }
    }
    return [d, pt];
  }

  /* svg(nome, semente, { j: tremor (1.6), duplo: traço repassado, rot: graus, h: altura da caixa (100) }) → string <svg>.
     h > 100 estica o desenho só no meio (o que está abaixo de y = 50 desce): serve à moldura da placa em pé, sem deformar o traço.
     A rotação vai nas coordenadas, não em transform: centenas de transforms deixavam a parede cara de compor. */
  function svg(nome, semente, o = {}) {
    const r = rng(semente), j = o.j ?? 1.6, a = (o.rot || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const H = o.h || 100, T0 = a ? (x, y) => [50 + (x - 50) * cs - (y - 50) * sn, 50 + (x - 50) * sn + (y - 50) * cs] : (x, y) => [x, y];
    const T = H === 100 ? T0 : (x, y) => T0(x, y < 50 ? y : y + H - 100);
    let [d, pt] = tracos(D[nome], r, j, T);
    if (o.duplo) d += tracos(D[nome], r, j * 1.25, T)[0];
    return `<svg viewBox="0 0 100 ${H.toFixed(1)}" aria-hidden="true" focusable="false"><path class="tr" d="${d}"/>${pt ? `<path class="pt" d="${pt}"/>` : ''}</svg>`;
  }

  return { D, TOPICOS, ENFEITE, rng, svg };
})();
