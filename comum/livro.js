/* Livro que folheia: módulo único dos protótipos.
   Uso: abrirLivro(dir, {titulo, origem}). Contagem e proporção em window.LIVROS (paginas.js);
   imagens em comum/paginas/<dir>/001.webp…
   Tela larga: livro aberto em página dupla, uma folha vira por vez sobre as duas páginas paradas.
   Tela estreita (menos de 700 px; menos de 1000 px se a página é deitada): uma página por vez, em tira com encaixe. */
(() => {
'use strict';
const BASE = new URL('paginas/', document.currentScript.src).href;
const url = (dir, p) => `${BASE}${dir}/${String(p).padStart(3, '0')}.webp`;
const SETA = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let dlg;

function casca() {
  dlg = document.createElement('dialog');
  dlg.className = 'livro';
  dlg.setAttribute('aria-labelledby', 'livro-t');
  dlg.setAttribute('data-lenis-prevent', '');
  dlg.innerHTML = `<header><h2 id="livro-t"></h2><p class="livro-n" aria-live="polite"></p><button class="livro-x" type="button">Fechar</button></header>
<div class="livro-palco"></div>
<button class="livro-nav livro-ant" type="button" aria-label="Página anterior">${SETA}</button>
<button class="livro-nav livro-seg" type="button" aria-label="Próxima página">${SETA}</button>`;
  document.body.append(dlg);
  dlg.querySelector('.livro-x').onclick = () => dlg.close();
  // o que acontece no livro não chega à roda, ao teclado nem ao arrasto do protótipo que está por baixo
  for (const t of ['wheel', 'keydown', 'pointerdown', 'touchmove']) dlg.addEventListener(t, e => e.stopPropagation());
}

window.abrirLivro = (dir, { titulo = '', origem } = {}) => {
  const L = window.LIVROS && window.LIVROS[dir];
  if (!L) return console.warn('livro sem páginas:', dir);
  if (!dlg) casca();
  const { n, ar } = L;
  const palco = dlg.querySelector('.livro-palco'), conta = dlg.querySelector('.livro-n');
  const ant = dlg.querySelector('.livro-ant'), seg = dlg.querySelector('.livro-seg');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ponytail: o modo é decidido ao abrir; girar o celular com o livro aberto não troca. Refazer no resize se fizer falta.
  const aberto = matchMedia(`(min-width: ${ar < 1 ? 700 : 1000}px)`).matches;
  dlg.querySelector('#livro-t').textContent = titulo;
  dlg.style.setProperty('--ar', ar);
  dlg.classList.toggle('livro-tira', !aberto);
  let ir, estado;

  if (aberto) {
    palco.innerHTML = `<div class="livro-bloco">
<img class="livro-pg livro-esq" alt="" draggable="false"><img class="livro-pg livro-dir" alt="" draggable="false">
<i class="livro-lombada"></i>
<div class="livro-folha" hidden><div class="livro-face"><img alt="" draggable="false"></div><div class="livro-face livro-verso"><img alt="" draggable="false"></div></div>
</div>`;
    const bloco = palco.firstElementChild, folha = bloco.querySelector('.livro-folha');
    const [esq, dirp, frente, verso] = palco.querySelectorAll('img');
    // vista v: 0 = capa fechada; v>=1 = página 2v à esquerda e 2v+1 à direita (se existir)
    const V = n >> 1;
    let v = 0, pend = null, x0 = null;
    const poe = (im, p) => { im.hidden = !(p >= 1 && p <= n); if (!im.hidden) { im.src = url(dir, p); im.alt = `Página ${p} de ${n}`; } };
    const pre = p => { if (p >= 1 && p <= n) new Image().src = url(dir, p); };
    const pinta = () => { poe(esq, 2 * v); poe(dirp, 2 * v + 1); [2 * v + 2, 2 * v + 3, 2 * v - 1, 2 * v - 2].forEach(pre); };
    estado = () => {
      const fim = 2 * v + 1 > n;
      bloco.dataset.lado = v === 0 ? 'capa' : fim ? 'fim' : '';
      conta.textContent = v === 0 ? `Capa · ${n} páginas` : fim ? `${n} de ${n}` : `${2 * v}–${2 * v + 1} de ${n}`;
      ant.disabled = v === 0; seg.disabled = v === V;
    };
    ir = d => {
      if (pend) pend();                       // clique rápido: assenta a folha que ainda virava
      const nv = v + d;
      if (nv < 0 || nv > V) return;
      const a = d > 0 ? v : nv;               // folha que vira: frente 2a+1, verso 2a+2
      v = nv; estado();
      if (reduz) return pinta();
      frente.src = url(dir, 2 * a + 1); verso.src = url(dir, 2 * a + 2);
      if (d > 0) poe(dirp, 2 * a + 3); else poe(esq, 2 * a);   // o que aparece por baixo da folha
      folha.hidden = false;
      const an = folha.animate(
        { transform: d > 0 ? ['rotateY(0)', 'rotateY(-180deg)'] : ['rotateY(-180deg)', 'rotateY(0)'] },
        { duration: 620, easing: 'cubic-bezier(.35,.05,.25,1)' });
      an.onfinish = pend = () => { pend = null; an.onfinish = null; an.cancel(); folha.hidden = true; pinta(); };
    };
    // toque ou clique: metade direita avança, esquerda volta; arrasto de mais de 40 px manda pelo sentido
    bloco.onpointerdown = e => { x0 = e.clientX; };
    bloco.onpointerup = e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, r = bloco.getBoundingClientRect();
      x0 = null;
      ir(Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : (e.clientX > r.left + r.width / 2 ? 1 : -1));
    };
    pinta();
  } else {
    palco.innerHTML = '<div class="livro-rolo">' + Array.from({ length: n }, (_, i) =>
      `<figure><img loading="lazy" decoding="async" alt="Página ${i + 1} de ${n}" src="${url(dir, i + 1)}"></figure>`).join('') + '</div>';
    const rolo = palco.firstElementChild;
    estado = () => {
      const i = Math.round(rolo.scrollLeft / rolo.clientWidth) || 0;
      conta.textContent = `${i + 1} de ${n}`;
      ant.disabled = i === 0; seg.disabled = i === n - 1;
    };
    rolo.onscroll = estado;
    ir = d => rolo.scrollBy({ left: d * rolo.clientWidth, behavior: reduz ? 'auto' : 'smooth' });
  }

  ant.onclick = () => ir(-1);
  seg.onclick = () => ir(1);
  dlg.onkeydown = e => {
    const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); ir(d); }
  };
  dlg.onclose = () => { palco.replaceChildren(); if (origem) origem.focus(); };
  estado();          // antes de abrir: a capa já nasce no centro, sem deslizar
  dlg.showModal();
};
})();
