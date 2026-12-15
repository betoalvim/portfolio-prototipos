/* Protótipo B · a parede de placas. Sem build; única dependência: Lenis (rolagem suave da roda do mouse).
   Fluxo: parede (a página rola de verdade) → o nome pintado se desfaz → a onda espia as placas com conteúdo
          → mergulho (a placa cresce até tomar a tela) → galeria em arco (WebGL) → página da peça.
   Entra-se num tópico por clique/toque numa placa aberta, pelo menu, ou rolando até o fim da parede. */
(() => {
'use strict';
const Q = new URLSearchParams(location.search);
// variantes em estudo (12/12/2026), a versão sem parâmetro continua a de sempre: ?parede=neon (placas sem link mais pastel, moldura das
// placas com link em neon) e ?interno=novo (todo tópico abre a folha que rola, com um bloco por cliente, tudo em placa pintada: ver variantes.css)
const NEON = Q.get('parede') === 'neon', I2 = Q.get('interno') === 'novo';
document.body.classList.toggle('neon', NEON); document.body.classList.toggle('i2', I2);

// ---------- parâmetros: ajuste aqui (ou ao vivo em window.__proto.M; os de montagem pedem __proto.monta())
const M = {
  // física do giro pelo mouse: a placa ganha impulso conforme a velocidade do ponteiro ao cruzá-la, perde força por atrito e assenta
  // numa face. Só com mouse; no toque e com movimento reduzido fica desligada. «Mais solto»: baixe atrito. «Mais pesado»: baixe ganho.
  fisica: {
    ganho: .8,               // graus/s de giro para cada px/s do ponteiro. Com .8, passar a menos de ~480 px/s dá a meia-volta lenta
    atrito: 1.3,             // 1/s: quanto o giro perde de força. Menor = gira por mais tempo e dá mais voltas
    teto: 1800,              // graus/s: velocidade máxima do giro (5 voltas por segundo; acima disso vira estroboscópio)
    voltas: 4,               // máximo de voltas que uma passada só consegue dar, por mais rápida que seja
    mola: 40,                // 1/s²: força com que a placa assenta na face, no fim. Maior = assenta mais depressa e mais seca
    conteudo: .5,            // placa de tópico e de cliente gira com esta fração do impulso (o nome precisa aparecer logo). 0 = vira como antes, sem física
    nome: true,              // as placas do nome também giram, e voltam a formar o nome. false = ficam quietas
  },
  semente: 7,                // muda o sorteio da parede inteira (tons, sinais, posições)
  colunas: { celular: 6, passo: 90, max: 22 },   // colunas no celular; no desktop ≈ largura da janela / passo
  junta: [3, 4],             // px de rejunte entre placas (celular, desktop)
  zona: [9, 6],              // linhas de parede por tópico (celular, desktop): é o que distribui os tópicos na vertical
  mural: { cel: [6, 4], desk: [10, 3] },         // colunas × linhas do nome pintado na abertura
  nome: { passo: [120, 80], aro: .03, desvio: 1.2, palavra: .84 },   // abertura: ms por coluna para as placas do nome virarem (celular, desktop); recuo da tinta até a borda da placa (fração do lado); px fora de registro; altura de «portfólio» em fração do lado da placa
  desmonta: .5,              // alturas de tela de rolagem até o nome pintado se desfazer
  glifos: Q.has('glifos') ? +Q.get('glifos') : .2,   // fração das placas de enfeite com glifo de fonte (Linear A). 0 = só sinais desenhados
  demao: .28,                // fração das placas de enfeite com uma segunda demão de tinta
  giro: { ms: 560, persp: 620 },                 // duração da virada completa de uma placa; perspectiva em px
  espia: 1050,               // ms que a placa com conteúdo fica mostrando o nome quando a onda passa
  onda: {
    linha: .74,              // altura da tela (0 a 1) em que a onda passa durante a rolagem
    atrasoCol: 38,           // ms de atraso por coluna: é o que faz a onda correr de lado
    enfeite: [.3, .16],      // chance de uma placa de enfeite girar quando a onda passa por ela (celular, desktop: lá há mais colunas)
    max: [26, 64],           // giros simultâneos (celular, desktop) acima dos quais o enfeite deixa de girar
    chegada: 46,             // ms por placa de distância na onda que varre a primeira tela ao carregar
  },
  balanco: { raio: 2.7, graus: 13, suave: 9, sobe: 1.07 },   // desktop: placas perto do ponteiro inclinam (raio em placas); a que está sob ele cresce
  abre: { cliente: [1.6, 1.28], topico: [1.05, 1.04], fecha: 3600 },   // escala da placa aberta (celular, desktop); ms até fechar sozinha no toque
  rolo: 1.15,                // alturas de tela de rolagem, depois do fim da parede, que fazem o mergulho no último tópico. 0 desliga
  mergulho: { ms: 1050, volta: 760, curva: 1.7 },   // ms para entrar e para sair; curva > 1 começa devagar e acelera
  gal: {
    atrito: 2.6,             // 1/s: freio do arremesso
    mola: 40, amort: 12.5,   // encaixe no painel mais próximo
    vSolta: 1.6,             // painéis/s abaixo dos quais a mola assume
    vBojo: 2.4,              // painéis/s que dão ~63% do inchaço (o efeito de lupa)
    bojoA: .34, bojoB: .2,   // quanto o painel do meio cresce / quanto o resto afunda
    sobe: 12, desce: 3.2,    // 1/s: inchar rápido, desinchar devagar
    split: .03, vSplit: 5,   // separação RGB máxima (em largura da placa) e velocidade que a satura
    roda: .016,              // ganho da roda do mouse
    passo: [8, 7],           // graus do arco entre painéis (celular, desktop)
    entra: .9, sai: .32,     // s
    texturas: 16,            // quantas imagens ficam na placa de vídeo ao mesmo tempo
    vidro: .5,               // opacidade média da moldura do card, que é vidro fosco (15/12/2026; era .86, bege; .7 ainda opaco, o Beto pediu mais transparência): vai de ×1,12 em cima à esquerda a ×0,84 embaixo à direita. A imagem da peça é sempre 1
  },
  // a palavra gigante atrás de toda página interna (Beto, 07/12/2026): o nome do tópico, do cliente, «Logomarcas», «Perfil»
  palavra: {
    altura: .8,              // altura da letra maiúscula, em fração da altura da tela. Era 1 (de cima a baixo); o Beto pediu «um pouquinho menor» em 07/12/2026
    gal: .4,                 // na galeria: quanto a palavra anda para cada px que os cards andam (é o movimento que já existia)
    rola: .5,                // nas páginas que rolam (peça, cliente, logomarcas, perfil): px de palavra, de lado, para cada px de rolagem
  },
};

// ---------- utilidades
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const io3 = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out3 = t => 1 - Math.pow(1 - t, 3);
const pad = n => String(n).padStart(2, '0');
const RAD = Math.PI / 180;
// cor: [r, g, b] de 0 a 255. contraste() é o do WCAG; mescla(a, b, k) é a sobre b com opacidade k
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mescla = (a, b, k) => a.map((v, i) => v * k + b[i] * (1 - k));
const serve = (tinta, fundo, op) => contraste(mescla(tinta, fundo, op), fundo) >= LIM;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOQUE = matchMedia('(hover: none), (pointer: coarse)').matches;
const FIS = !RM && matchMedia('(hover: hover) and (pointer: fine)').matches;   // a física do giro só existe com mouse de verdade

// ---------- conteúdo. As peças vêm de dados.js (gerado por gera_img.py a partir da seleção do Beto).
// cor = campo da placa; tinta = símbolo e texto sobre ela (contraste medido em verificar.py); luz = a palavra gigante atrás das páginas internas
// As placas grandes da parede são as entradas do site. Sem `folha`, a entrada é um tópico e abre a galeria em arco; com `folha`, abre uma
// página que rola, com os cards em fluxo (Logomarcas, Clientes, Perfil). `longo` é o nome por extenso, usado no menu e nos títulos.
// No menu (Beto, 07/12/2026) são quatro entradas de primeiro nível: Tópicos (os que não têm `folha`), Logomarcas, Clientes e Perfil.
const TOPICOS = [
  { id: 'editorial', nome: 'Editorial', longo: 'Editorial e diagramação', cor: '#a21d03', tinta: '#ffefc4', luz: '#d6330c' },   // luz mais clara que a placa: o tijolo sumia sobre o azul do chão
  { id: 'redes', nome: 'Redes sociais', cor: '#ff781f', tinta: '#001123', luz: '#ff781f' },
  { id: 'esportivo', nome: 'Marketing esportivo', cor: '#27cfce', tinta: '#001123', luz: '#27cfce' },
  { id: 'identidade', nome: 'Identidade visual', cor: '#b8fe15', tinta: '#001123', luz: '#b8fe15' },   // lima: o creme ficou só para as placas do nome
  { id: 'logos', nome: 'Logomarcas', folha: true, cor: '#e8f5ff', tinta: '#052c56', luz: '#e8f5ff' },   // cada marca é uma peça; o manual de identidade visual é o livro dela
  { id: 'clientes', nome: 'Clientes', folha: true, cor: '#ffd23a', tinta: '#001123', luz: '#ffd23a' },  // o eixo cliente: lista, página de cada cliente e «Clientes atendidos»
  { id: 'perfil', nome: 'Perfil', folha: true, cor: '#ff5c9d', tinta: '#001123', luz: '#ff5c9d' },      // o currículo (../comum/perfil.js)
  { id: 'apps', nome: 'Apps e digital', cor: '#1260b4', tinta: '#ffefc4', luz: '#4f9be8' },   // cobalto: o azul-marinho da paleta (#052c56) sumia entre as placas escuras
];
// sinal de cada cliente (chave "tópico/cliente" vence "cliente") e o que o Beto fez (chave "cliente/projeto" vence "cliente")
const SINAL = {
  'Artplan': 'livreto', 'editorial/Senado Federal': 'jornal', 'redes/Senado Federal': 'balaoestrela', 'NBS · Quê Comunicação': 'torre', 'FNP': 'cidade',
  'Agnelo Pacheco': 'pilha', 'AGECEF': 'cerquilha', 'Duoo Forneria': 'garfo', 'Dudu Ricci': 'camiseta', '+Qpalavras': 'flamula',
  'FC Arquitetura': 'planta', 'Bruno e Leandro': 'disco', 'Pedro, Paulo e Matheus': 'notas', 'MEB': 'podio', 'Carrasco Games': 'halter',
  'AlvSports': 'raquete', 'Iate Clube de Brasília': 'medalha', 'Notecar': 'velocimetro', 'MediQia': 'capsula',
  'Câmara dos Deputados': 'cupula', 'Instituto Laurent': 'revista',
};
const FIZ = window.FIZ || {};   // textos em ../comum/fiz.js, iguais nos dois protótipos
// o que é do Beto (07/12/2026): Onis e ALV são empresas dele; Notecar, MediQia e OxO, projetos autorais. Não são clientes: ficam fora do eixo cliente
const MEU = new Set(window.DO_BETO || []), rotMeu = p => (p.top === 'logos' ? 'Marca própria' : 'Projeto autoral');
const PECAS = window.PECAS || [], ATEND = new Set(window.ATENDIDOS || []), PERFIL = window.PERFIL || null, K = {};   // K: id da entrada → posição em TOPICOS
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const agrupa = (ps, chave) => { const m = new Map(); for (const p of ps) { const k = chave(p); if (m.has(k)) m.get(k).push(p); else m.set(k, [p]); } return [...m.values()]; };   // na ordem de chegada
const sinalDe = (top, cli) => SINAL[top + '/' + cli] || SINAL[cli] || SINAL[Object.keys(SINAL).find(k => k.endsWith('/' + cli))] || 'alvo';
TOPICOS.forEach((t, k) => {
  K[t.id] = k;
  t.topico = !t.folha;             // é um tópico (vai no grupo «Tópicos» do menu e tem placas de cliente na zona dele), mesmo quando abre folha
  // interno novo (I2): o tópico abre na galeria em arco, como sempre; clicar numa peça dela leva à página do tópico (#editorial/pecas), um bloco por cliente
  t.itens = PECAS.filter(p => p.top === t.id);
  // `pecas` é só o que vai para a galeria em arco: verificar.py e ../responsivo.py abrem «#id» de toda entrada com `pecas` esperando a galeria
  t.pecas = t.topico ? t.itens : [];
  t.clientes = [];
  t.pecas.forEach((p, i) => {
    let c = t.clientes.find(c => c.nome === p.cli);
    if (!c) t.clientes.push(c = { nome: p.cli, i0: i, n: 0 });
    c.n++;
  });
  for (const c of t.clientes) c.rot = `${c.nome}, em ${t.nome}: ${plural(c.n, 'peça', 'peças')}. Entrar.`;
  // placa pequena na zona do tópico (entra na galeria já na primeira peça do cliente): quem tem link próprio e quem já tinha sinal desenhado.
  // Os clientes novos de uma peça só (window.ATENDIDOS, sem sinal) não ganham placa: moram em «Clientes atendidos»
  t.placas = t.clientes.filter(c => !ATEND.has(c.nome) || SINAL[t.id + '/' + c.nome] || SINAL[c.nome]);
  t.n = t.pecas.length; t.conta = plural(t.n, 'peça', 'peças');
});
const ULT = TOPICOS.reduce((u, t, i) => (t.pecas.length ? i : u), 0);   // o tópico em que a rolagem mergulha no fim da parede

// ---------- eixo CLIENTE (Beto, 07/12/2026): a peça está sempre nos dois eixos. Quem tem link próprio ganha página, com as peças separadas
// por tópico e projeto; quem não tem (window.ATENDIDOS, regra em ../comum/regras.py) mora em «Clientes atendidos», separado por cliente.
// EIXO[sub] = { nome, grupos: [{ t: tópico (ou null em atendidos), proj, cli, pecas }], lista: a fila em que «próxima peça» anda }
const EIXO = {}, CLIENTES = [...new Set(PECAS.map(p => p.cli))].filter(c => !ATEND.has(c) && !MEU.has(c)).sort((a, b) => a.localeCompare(b, 'pt'));
for (const c of CLIENTES) {
  const grupos = agrupa(PECAS.filter(p => p.cli === c).sort((a, b) => K[a.top] - K[b.top]), p => p.top + '/' + p.proj).map(g => ({ t: TOPICOS[K[g[0].top]], proj: g[0].proj, cli: c, pecas: g }));
  EIXO[slug(c)] = { nome: c, grupos, lista: grupos.flatMap(g => g.pecas) };
}
{
  const grupos = agrupa(PECAS.filter(p => ATEND.has(p.cli)).sort((a, b) => a.cli.localeCompare(b.cli, 'pt') || K[a.top] - K[b.top]), p => p.cli).map(g => ({ t: null, proj: '', cli: g[0].cli, pecas: g }));
  EIXO.atendidos = { nome: 'Clientes atendidos', grupos, lista: grupos.flatMap(g => g.pecas) };
}
const hrefCli = p => (MEU.has(p.cli) ? '' : '#clientes/' + (ATEND.has(p.cli) ? 'atendidos' : slug(p.cli)));   // a página do cliente da peça (ou «Clientes atendidos»); o que é do Beto não tem
// case pronto (segue ../caso/MODELO.md). Das placas o case abre com a pele das placas (?tema=placas, ../caso/placas.css) e volta para esta variante
const CASO = { Notecar: '../caso/notecar/index.html?tema=placas' + (I2 ? '&interno=novo' : '') };
{
  const lg = TOPICOS[K.logos], cl = TOPICOS[K.clientes], pf = TOPICOS[K.perfil];
  lg.n = lg.itens.length; lg.conta = plural(lg.n, 'marca', 'marcas');
  cl.n = CLIENTES.length + ATEND.size; cl.conta = plural(cl.n, 'cliente', 'clientes');
  pf.n = PERFIL ? 1 : 0; pf.conta = 'currículo';
  // na zona de Clientes, as placas pequenas são os clientes com página própria, mais «Clientes atendidos»
  cl.placas = CLIENTES.map(c => ({ nome: c, sub: slug(c), rot: `${c}: ${plural(EIXO[slug(c)].lista.length, 'peça', 'peças')}. Abrir a página do cliente.` }));
  if (ATEND.size) cl.placas.push({ nome: 'Clientes atendidos', sub: 'atendidos', rot: `Clientes atendidos: ${plural(ATEND.size, 'cliente', 'clientes')}, ${plural(EIXO.atendidos.lista.length, 'peça', 'peças')}. Abrir.` });
}
// o que cada lugar mostra: o nome (é a palavra gigante por trás) e a fila de peças
// PG: o «sub» da página de um tópico no interno novo (#editorial/pecas). É o segundo passo, depois da galeria; a fila de peças é a do tópico
const PG = 'pecas';
const lugar = (cat, sub) => (sub && sub !== PG ? EIXO[sub] : { nome: TOPICOS[cat].nome, lista: TOPICOS[cat].itens });
const ehFolha = (cat, sub) => TOPICOS[cat].folha || sub === PG;   // a base desse lugar é a folha que rola (senão, a galeria em arco)

// a parede pintada: [fundo, peso no sorteio]. Tons sujos de obra, derivados da paleta do Beto.
// REGRA (Beto, 04/12/2026): cor de placa de acesso (TOPICOS[].cor) não entra aqui nem em TINTAS. Cor viva e cheia = entrada; o resto é parede.
// verificar.py mede a distância de cada tinta da parede até cada cor de acesso.
const PAREDE = [
  ['#001123', 13], ['#0d1014', 6], ['#052c56', 9], ['#0e4270', 5], ['#750600', 8],     // escuros: noite, asfalto, azul, petróleo, vinho
  ['#e59a3a', 8], ['#1c8f96', 8], ['#7a8f2a', 6], ['#4f7ea8', 6],                      // cor: ocre, turquesa, musgo, azul-aço
  ['#ffefc4', 9], ['#e6d3a1', 6], ['#b9d0df', 6], ['#9b9a93', 4],                      // claros: creme, areia, gelo sujo, concreto
];
// tintas do traço: [cor, peso]. Em cada placa só concorrem as que dão contraste sobre o fundo dela (ver serve())
const TINTAS = [['#ffefc4', 30], ['#001123', 30], ['#ffffff', 6], ['#b9d0df', 5], ['#052c56', 8], ['#750600', 6], ['#e59a3a', 10], ['#1c8f96', 6], ['#a9bf4a', 5]];
const LIM = 3.4;   // contraste mínimo do traço, já com a transparência dele, sobre a placa. A exigência é 3:1; a folga cobre o brilho e a sombra da placa
const CREMES = ['#ffefc4', '#fbe9ba', '#f7e6b8'];
// glifos de enfeite: sinais do Linear A (escrita extinta, não decifrada), escolhidos por combinarem com o traço. Sem cruz nem figura.
const GLIFOS = [0x10603, 0x1060B, 0x1060C, 0x10610, 0x10612, 0x10618, 0x10619, 0x1061C, 0x10621, 0x10622, 0x10625, 0x10626, 0x10628, 0x1062A, 0x1062E,
  0x10635, 0x10638, 0x1063A, 0x1063D, 0x10641, 0x10648, 0x1064B, 0x1064F, 0x10654, 0x10659, 0x1065E, 0x10661, 0x10666, 0x10669, 0x1066D, 0x10673,
  0x10677, 0x1067B, 0x10682, 0x10684, 0x10688, 0x1068E, 0x1069F, 0x106A2, 0x106A6, 0x106A8];

// ---------- elementos e estado (window.__proto serve ao ajuste ao vivo e ao teste)
const el = {
  html: document.documentElement, body: document.body, cabeca: $('#cabeca'), trilha: $('#trilha'), menu: $('#menu'), menuBtn: $('#menu-btn'), menuLista: $('#menu-lista'),
  percurso: $('#percurso'), parede: $('#parede'), placas: $('#placas'), rolo: $('#rolo'), dicaA: $('#dica-a'), dicaB: $('#dica-b'),
  portal: $('#portal'), pSinal: $('#portal .p-sinal'), banho: $('#banho'),
};
const S = { M, CATS: TOPICOS, nivel: 'parede', y: 0, yFim: 0, mergulho: 0, desmonte: 0, giros: 0, espiadas: 0, placas: null, galeria: null, peca: null, reduzido: RM, toque: TOQUE };
window.__proto = S;
const G = {};                       // geometria, refeita em monta()
let nivel = 'parede', lenis = null;
let placas = [], grade = [], fila = [], murais = [], mapa = new Map();
let rolado = true, ultimoScroll = 0, programatico = false, tocando = false, semPush = false, paraCasa = false;
let zS = 0, ondaI = 0, ondaR = 0, girando = 0;
let rnd = Sinais.rng(M.semente);
let fontes = false, abriu = false, nomeUrl = '';   // fontes carregadas; a abertura já foi disparada; a pintura do nome (blob)
const ativos = new Set();           // placas inclinadas pelo ponteiro, a animar
const rodando = new Set();          // placas girando pela física (ver fisica())
const ponteiro = { on: false, x: 0, y: 0, novo: false, sob: null, am: null, v: 0, em: null };   // am: última amostra (física); v: px/s; em: placa em que está
const Z = { t: 0, alvo: 0, cat: -1, i0: 0, sub: '', origem: null, s0: .1, x0: 0, y0: 0, sujo: false };   // o mergulho
let base = null;                    // a página interna em que se está: { cat, sub }. cat = posição em TOPICOS; sub = cliente (ou 'atendidos'), só em Clientes. null na parede

const selo =(t, k) => `<span class="selo" style="--cor:${t.cor};--tinta:${t.tinta}" aria-hidden="true">${Sinais.svg(t.id, 11 + k, { j: 1 })}</span>`;

// ---------- montagem da parede
function sorteia(lista, vale) {   // sorteio com peso entre os itens [valor, peso] que passam em vale()
  const ok = lista.filter(vale);
  let x = rnd() * ok.reduce((s, e) => s + e[1], 0);
  for (const e of ok) if ((x -= e[1]) <= 0) return e[0];
  return ok.length ? ok[ok.length - 1][0] : null;
}

function monta() {
  rnd = Sinais.rng(M.semente);
  const vw = el.html.clientWidth, vh = innerHeight, cel = vw < 700;
  const g = M.junta[cel ? 0 : 1];
  const cols = cel ? (vw < 350 ? 5 : M.colunas.celular) : clamp(Math.round(vw / M.colunas.passo), 8, M.colunas.max);
  const u = Math.floor((vw - g * (cols + 1)) / cols), passo = u + g;
  const [mw0, mh] = cel ? M.mural.cel : M.mural.desk, mw = Math.min(mw0, cols - (cel ? 0 : 2)), mc0 = cel ? 0 : 1, mr0 = 1;
  const Zr = M.zona[cel ? 0 : 1], z0 = mr0 + mh + 1, R = z0 + TOPICOS.length * Zr + 2;
  Object.assign(G, { vw, vh, cel, g, cols, u, passo, R, mw, mh, x0: (vw - (cols * u + (cols - 1) * g)) / 2, y0: g, pd: Math.ceil(Math.max(vw, vh) * 1.02) });

  const oc = Array.from({ length: R }, () => Array(cols).fill(null)), specs = [];
  const poe = s => { for (let a = 0; a < (s.h || s.w); a++) for (let b = 0; b < s.w; b++) oc[s.r + a][s.c + b] = s; specs.push(s); };   // h = linhas; sem h a placa é quadrada
  for (let r = 0; r < mh; r++) for (let c = 0; c < mw; c++) poe({ tipo: 'mur', c: mc0 + c, r: mr0 + r, w: 1, mc: c, mr: r });
  TOPICOS.forEach((t, k) => {
    const zr = z0 + k * Zr;
    const tc = cel ? (k % 2 ? cols - 3 : 1) : clamp(Math.round(cols * (k % 2 ? .6 : .2)) + Math.floor(rnd() * 3) - 1, 1, cols - 3);
    const tr = zr + (cel ? 2 : 1) + (k === TOPICOS.length - 1 ? 0 : Math.floor(rnd() * 2));
    poe({ tipo: 'top', c: tc, r: tr, w: 2, h: 3, t, k });   // placa de tópico: 2 colunas × 3 linhas, em pé, para se destacar (Beto, 04/12/2026)
    // clientes: células livres em volta da placa do tópico, sem encostar uma na outra
    const cand = [], postos = [];
    for (let r = Math.max(zr, tr - 3); r <= Math.min(zr + Zr - 1, tr + 5); r++)
      for (let c = Math.max(0, tc - 3); c <= Math.min(cols - 1, tc + 4); c++) if (!oc[r][c]) cand.push([r, c, rnd()]);
    cand.sort((a, b) => a[2] - b[2]);
    for (const cl of t.placas || []) {
      if (!cand.length) break;
      const i = cand.findIndex(([r, c]) => !postos.some(([pr, pc]) => Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1));
      const [r, c] = cand.splice(Math.max(i, 0), 1)[0];
      postos.push([r, c]); poe({ tipo: 'cli', c, r, w: 1, t, k, cl });
    }
  });
  for (let r = 0; r < R; r++) for (let c = 0; c < cols; c++) if (!oc[r][c]) poe({ tipo: 'enf', c, r, w: 1 });
  specs.sort((a, b) => a.r - b.r || a.c - b.c);

  // faixas de 2 linhas; a que recebe uma placa de tópico (3 linhas) tem 3, ou 4 se a placa começar na segunda: ver .faixa em estilo.css
  const faixaDe = [];
  for (let r = 0; r < R;) { const n = Math.min(R - r, specs.some(s => s.tipo === 'top' && s.r === r + 1) ? 4 : specs.some(s => s.tipo === 'top' && s.r === r) ? 3 : 2); for (let k = 0; k < n; k++) faixaDe[r + k] = r; r += n; }
  let html = '', ult = '', ultSinal = '', faixa = -1;
  const enfeite = () => { let n; do n = Sinais.ENFEITE[Math.floor(rnd() * Sinais.ENFEITE.length)]; while (n === ultSinal); return ultSinal = n; };
  const rota = () => (rnd() < .15 ? 90 * (1 + Math.floor(rnd() * 3)) : 0) + (rnd() - .5) * 14;
  const jeito = (op, sz0, sz1, sw0, sw1) => `--sz:${(sz0 + rnd() * (sz1 - sz0)).toFixed(0)}%;--sw:${(sw0 + rnd() * (sw1 - sw0)).toFixed(1)};--op:${op.toFixed(2)};`;
  // a tinta de uma placa de parede: fundo sorteado (nunca o da vizinha da esquerda) e saído de um balde um pouco diferente a cada vez;
  // traço sorteado só entre as tintas que dão contraste sobre ele. Se nenhuma der com a transparência sorteada, vai creme ou noite, cheio.
  // parede neon: a placa sem link perde 40 % da saturação (fundo e traço), para a cor cheia ficar só em quem tem link. Feito na tinta, não em
  // filtro por placa (seriam centenas de camadas); o contraste do traço é medido já na cor pastel
  const pastel = c => { if (!NEON) return c; const g = .3 * c[0] + .59 * c[1] + .11 * c[2]; return mescla(c, [g, g, g], .6); };
  const pinta = () => {
    const base = ult = sorteia(PAREDE, e => e[0] !== ult), k = .93 + rnd() * .14, f = pastel(rgb(base).map(v => Math.min(255, v * k)));
    let op = .76 + rnd() * .2, t = sorteia(TINTAS, e => serve(pastel(rgb(e[0])), f, op));
    if (!t) { op = 1; t = lum(f) > .18 ? '#001123' : '#ffefc4'; }
    return { base, c: hex(f), t: hex(pastel(rgb(t))), op };
  };
  // moldura riscada à mão: só as placas com conteúdo têm. É o que as separa do enfeite agora que a parede inteira tem cor
  // parede neon: a moldura vira um tubo de luz. O mesmo risco é desenhado duas vezes: o de baixo é o fio de sempre (o leito do tubo), o de cima (.nc) é o
  // miolo aceso, mais fino e quase branco, com o brilho curto dele. O brilho é recortado na placa (variantes.css): não vaza nas vizinhas
  const moldura = (nome, semente, o) => { const m = Sinais.svg(nome, semente, o).replace('<svg', '<svg class="mold"'); return NEON ? m + m.replace('class="mold"', 'class="mold nc"') : m; };
  const entra = !RM && !abriu, aro = Math.max(1.5, Math.round(u * M.nome.aro * 2) / 2);
  specs.forEach((s, i) => {
    if (faixaDe[s.r] !== faixa) { html += (faixa < 0 ? '' : '</div>') + '<div class="faixa">'; faixa = faixaDe[s.r]; }
    const pos = `grid-column:${s.c + 1}/span ${s.w};grid-row:${s.r - faixa + 1}/span ${s.h || s.w};`, borda = rnd() < .3 ? ' b2' : rnd() < .3 ? ' b3' : '';
    if (s.tipo === 'enf') {
      const { base, c, t, op } = pinta();
      let cls = 'pl enf' + borda, st = `--c:${c};--t:${t};` + jeito(op, 58, 80, 2.5, 4.5);
      if (rnd() < M.demao) {   // segunda demão: outra cor da parede por cima de parte da placa, desde que o traço continue legível sobre ela
        const p = sorteia(PAREDE, e => e[0] !== base && serve(rgb(t), pastel(rgb(e[0])), op));
        if (p) { cls += ' m' + (1 + Math.floor(rnd() * 4)); st += `--p:${hex(pastel(rgb(p)))};`; }
      }
      const sinal = rnd() < M.glifos
        ? `<svg viewBox="0 0 100 100" class="gl" aria-hidden="true" focusable="false"><text x="50" y="52" text-anchor="middle" dominant-baseline="central" transform="rotate(${rota().toFixed(0)} 50 50)" filter="url(#mao${1 + (i & 1)})">&#x${GLIFOS[Math.floor(rnd() * GLIFOS.length)].toString(16)};</text></svg>`
        : Sinais.svg(enfeite(), i * 13 + M.semente, { duplo: rnd() < .25, rot: rota() });
      html += `<div class="${cls}" style="${pos}${st}"><span class="cara"><span class="f">${sinal}</span></span></div>`;
    } else if (s.tipo === 'mur') {
      // placa do nome: a frente (.f) é só um fundo, a fatia da pintura que cabe a ela (--bx/--by); o verso é uma face comum de parede
      const v = pinta(), d = () => (rnd() - .5) * 2 * M.nome.desvio;
      html += `<div class="pl mur${borda}${entra ? ' virada' : ''}" aria-hidden="true" style="${pos}--c:${CREMES[(s.mc * 2 + s.mr * 3) % 3]};--c2:${v.c};--t2:${v.t};` +
        `--bx:${(-s.mc * passo - aro + d()).toFixed(1)}px;--by:${(-s.mr * passo - aro + d()).toFixed(1)}px;${jeito(v.op, 60, 76, 2.6, 4.2)}">` +
        `<span class="cara"><span class="f"></span><span class="v">${Sinais.svg(enfeite(), i * 13 + M.semente, { rot: rota() })}</span></span></div>`;
    } else if (s.tipo === 'cli') {
      const nome = s.cl.nome, longa = Math.max(...nome.split(/[\s,]+/).map(w => w.length)), fs = Math.min(u * .19, u * .8 / (longa * .62));
      const origem = s.c === 0 ? 'transform-origin:0 50%;' : s.c === cols - 1 ? 'transform-origin:100% 50%;' : '';
      html += `<button type="button" class="pl con cli${borda}" style="${pos}${origem}--cor:${s.t.cor};--tinta:${s.t.tinta};--fs:${fs.toFixed(1)}px" ` +
        `aria-label="${s.cl.rot}"><span class="cara"><span class="f">${s.cl.sub === 'atendidos' ? Sinais.svg('clientes', i * 13 + 5, { j: 1 }) : Sinais.svg(sinalDe(s.t.id, nome), i * 13 + 5, { rot: (rnd() - .5) * 8 })}</span><span class="v">${nome}</span>` +
        `${moldura('moldura', i * 7 + 3, { j: .9 })}</span></button>`;
    } else {
      // o nome cabe sem quebrar palavra: o corpo cede se a palavra mais longa não couber nas duas colunas («Logomarcas»)
      const n = s.t.n, fst = Math.min(u * .27, (2 * passo - g) * .8 / (Math.max(...s.t.nome.split(' ').map(w => w.length)) * .62));
      html += `<button type="button" class="pl con top" style="${pos}--cor:${s.t.cor};--tinta:${s.t.tinta};--fst:${fst.toFixed(1)}px" ${n ? '' : 'aria-disabled="true" '}` +
        `aria-label="${s.t.nome}: ${n ? (s.t.topico ? `tópico com ${s.t.conta}` : s.t.conta) + '. Entrar.' : 'em breve.'}"><span class="cara"><span class="f">${Sinais.svg(s.t.id, 11 + s.k, { j: 1.2 })}</span>` +
        `<span class="v"><b>${s.t.nome}</b><small>${n ? s.t.conta : 'em breve'}</small></span>${moldura('moldurao', 31 + s.k, { j: 1.2, duplo: true, h: 100 * (s.h * passo - g) / (s.w * passo - g) })}</span></button>`;
    }
  });
  const ps = el.placas.style;
  ps.setProperty('--cols', cols); ps.setProperty('--u', u + 'px'); ps.setProperty('--g', g + 'px');
  ps.setProperty('--mw', mw * passo - g + 'px'); ps.setProperty('--mh', mh * passo - g + 'px'); ps.setProperty('--aro', aro + 'px');
  el.parede.style.setProperty('--g', g + 'px');
  el.placas.classList.toggle('rm', RM);
  el.placas.innerHTML = html + '</div>';

  placas = []; fila = []; murais = []; mapa = new Map(); ativos.clear(); rodando.clear(); ponteiro.em = null; girando = 0;
  grade = Array.from({ length: R }, () => Array(cols).fill(null));
  const filhos = el.placas.querySelectorAll('.pl'), i0 = cel ? 0 : 1;
  specs.forEach((s, i) => {
    const e = filhos[i];
    const p = Object.assign(s, {
      el: e, cara: e.firstElementChild, virada: false, quer: false, anim: false, espiou: false, ult: 0, eixo: rnd() < .5 ? 'X' : 'Y', sent: rnd() < .5 ? 1 : -1,
      cx: G.x0 + s.c * passo + (s.w * passo - g) / 2, cy: G.y0 + s.r * passo + ((s.h || s.w) * passo - g) / 2, rx: 0, ry: 0, s: 1,
      esc: s.tipo === 'cli' ? M.abre.cliente[i0] : M.abre.topico[i0],
    });
    if (s.tipo === 'mur') { p.limiar = .1 + .68 * (s.mc + s.mr * 1.4) / (mw + mh * 1.4) + rnd() * .14; p.virada = p.alvo = entra; p.montada = !entra; p.ordem = s.mc + s.mr * .6 + rnd() * .5; murais.push(p); }
    if (s.tipo === 'top' || s.tipo === 'cli') fila.push(p);
    for (let a = 0; a < (s.h || s.w); a++) for (let b = 0; b < s.w; b++) grade[s.r + a][s.c + b] = p;
    placas.push(p); mapa.set(e, p);
  });
  fila.sort((a, b) => a.cy - b.cy);
  S.placas = { total: placas.length, conteudo: fila.length, mural: murais.length, enfeite: placas.length - fila.length - murais.length, colunas: cols, linhas: R, lado: u };

  // o fim da parede: ela gruda no pé da tela enquanto #rolo passa, e esse trecho é o mergulho
  el.rolo.style.height = RM || !M.rolo ? '0' : Math.round(vh * M.rolo) + 'px';
  const H = el.parede.offsetHeight;
  el.parede.style.setProperty('--ph', H + 'px');
  el.portal.style.setProperty('--pd', G.pd + 'px');
  G.lvh = $('#lvh').offsetHeight || vh;
  G.yFim = S.yFim = Math.max(0, H - G.lvh);
  G.fim = Math.max(1, el.html.scrollHeight - vh - G.yFim);
  ondaI = 0; ondaR = Math.floor((scrollY + vh * M.onda.linha - G.y0) / passo);
  rolado = true;
  if (fontes) pintaNome();
}

// ---------- o nome pintado nas placas. É uma pintura só (canvas), e cada placa do nome mostra, como fundo da sua frente, a fatia que
// cabe a ela: recuada da borda (--aro) e um nada fora de registro. Assim a fresta e a borda da placa interrompem a letra, em vez de
// passarem por baixo dela. Só é pintado depois de as fontes chegarem, e de novo a cada monta() (a grade muda com a largura).
function pintaNome() {
  const W = G.mw * G.passo - G.g, H = G.mh * G.passo - G.g, k = Math.min(devicePixelRatio || 1, 3);
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), r = Sinais.rng(M.semente + 3);
  cv.width = Math.round(W * k); cv.height = Math.round(H * k); cx.scale(k, k);
  const linhas = G.cel ? ['Beto', 'Alvim'] : ['Beto Alvim'], bitter = c => `800 ${c}px Bitter, Georgia, serif`;
  cx.font = bitter(100); cx.letterSpacing = '-2.5px';
  const larg = Math.max(...linhas.map(l => cx.measureText(l).width)) / 100;
  // o nome mora nas linhas de cima; a última linha de placas é de «portfólio»
  const Hn = (G.mh - 1) * G.passo - G.g; let fs = Math.min(W * .88 / larg, Hn * .86 / (linhas.length * .9));   // corpo: 88% da largura ou 86% da altura dessas linhas
  cx.font = bitter(fs); cx.letterSpacing = (-.025 * fs).toFixed(2) + 'px'; cx.fillStyle = '#052c56';
  const fs0 = fs, x00 = (W - larg * fs0) / 2;          // como era: o nome centrado. Vale como margem esquerda; o lado direito segue «portfólio» (abaixo)
  // «portfólio»: cresce até quase encher a última linha de placas e fica centrada nela (a fresta entre as linhas cortava o topo da palavra).
  // Alinhada à direita com o nome, inclinada 4°. M.nome.palavra = fração do lado da placa que a palavra ocupa em altura, já inclinada.
  const solitreo = c => `400 ${c}px Solitreo, "Segoe Script", cursive`;
  cx.font = solitreo(100); cx.letterSpacing = '0px'; cx.fillStyle = '#a21d03';
  let mp = cx.measureText('portfólio');
  const fp = 100 * Math.min(G.u * M.nome.palavra / (mp.actualBoundingBoxAscent + mp.actualBoundingBoxDescent + mp.width * Math.sin(4 * RAD)), W * .9 / mp.width);
  cx.font = solitreo(fp); mp = cx.measureText('portfólio');
  // Beto, 07/12/2026: o «i» caía na emenda entre as duas últimas colunas de placas e sumia. A palavra vai para a direita até essa emenda
  // passar ENTRE o «l» e o «i»; o nome cresce para continuar alinhado à direita com ela (se a altura não deixar crescer, ele só encosta)
  const fimL = cx.measureText('portfó').width + cx.measureText('l').actualBoundingBoxRight, iniI = cx.measureText('portfól').width - cx.measureText('i').actualBoundingBoxLeft;
  const emenda = (G.mw - 1) * G.passo - G.g / 2, dir = Math.min(emenda + mp.width - (fimL + iniI) / 2, W - fp * .04);
  fs = Math.min((dir - x00) / (larg - .03), Hn * .86 / (linhas.length * .9), W * .97 / larg);
  const x0 = dir - (larg - .03) * fs, y0 = (Hn - fs * linhas.length * .9) / 2;
  cx.save(); cx.font = bitter(fs); cx.letterSpacing = (-.025 * fs).toFixed(2) + 'px'; cx.fillStyle = '#052c56';
  const m = cx.measureText('Beto');
  linhas.forEach((l, i) => cx.fillText(l, x0, y0 + i * .9 * fs + (.9 * fs - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent));
  cx.restore(); cx.font = solitreo(fp); cx.letterSpacing = '0px'; cx.fillStyle = '#a21d03';
  S.palavra = { corpo: fp, alt: mp.actualBoundingBoxAscent + mp.actualBoundingBoxDescent, larg: mp.width, cy: (G.mh - 1) * G.passo + G.u / 2, dir, emenda, li: dir - mp.width + (fimL + iniI) / 2, nome: [x0, fs], grade: [G.mw, G.passo, G.g, G.u] };   // grade e nome: para medir (verificar.py)
  cx.save(); cx.translate(S.palavra.dir - mp.width / 2, S.palavra.cy); cx.rotate(-4 * RAD);
  cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.fillText('portfólio', 0, (mp.actualBoundingBoxAscent - mp.actualBoundingBoxDescent) / 2); cx.restore();
  // a mão: em cada placa a tinta sai um pouco mais carregada ou mais rala, e o pincel falha aqui e ali
  cx.globalCompositeOperation = 'source-atop';
  for (const p of murais) { cx.fillStyle = r() < .5 ? `rgba(255,239,196,${(r() * .16).toFixed(3)})` : `rgba(0,7,15,${(r() * .3).toFixed(3)})`; cx.fillRect(p.mc * G.passo - 1, p.mr * G.passo - 1, G.passo + 2, G.passo + 2); }
  cx.globalCompositeOperation = 'destination-out';
  for (let i = Math.round(W * H / 260); i-- > 0;) { const q = .4 + r() * 1.1; cx.globalAlpha = .25 + r() * .6; cx.beginPath(); cx.ellipse(r() * W, r() * H, q * (1 + r() * 2.5), q, r() * Math.PI, 0, 7); cx.fill(); }
  cv.toBlob(b => {
    if (!b) return;
    const velha = nomeUrl;
    el.placas.style.setProperty('--nome', `url(${nomeUrl = URL.createObjectURL(b)})`);
    if (velha) URL.revokeObjectURL(velha);
    S.nome = { larg: cv.width, alt: cv.height, escala: k, corpo: +fs.toFixed(1) };
    if (!abriu) { abriu = true; chegada(); }   // a abertura só começa com o nome pronto para aparecer
  });
}

// ---------- a virada. Sem preserve-3d nem backface (que criariam uma camada por face): a placa gira até ficar de perfil,
// fica de perfil por um instante (é aí que a face troca, sem ninguém ver) e completa o giro. Uma animação só, no compositor.
// virar: true mostra o verso, false a frente, null gira e para na mesma imagem (enfeite)
const pend = [];   // [instante, placa]: trocas de face à espera do perfil
const agenda = [];  // [instante, função, a, b]: giros marcados. Saem no laço, juntos, em vez de um temporizador por placa
const depois = (ms, fn, a, b) => agenda.push([performance.now() + ms, fn, a, b]);
function gira(p, virar) {
  if (p.anim) return;
  p.troca = () => {
    p.troca = null;
    if (virar == null) return;
    p.virada = virar;
    if (!RM || p.tipo === 'mur') p.el.classList.toggle('virada', virar);
  };
  if (RM) return p.troca();
  const T = `perspective(${M.giro.persp}px) rotate${p.eixo}`, g = 90 * p.sent;
  p.anim = true; girando++; p.el.classList.add('gira');
  const a = p.cara.animate([
    { transform: `${T}(0deg)`, easing: 'cubic-bezier(.55,0,.85,.45)' },
    { transform: `${T}(${g}deg)`, offset: .44 },
    { transform: `${T}(${-g}deg)`, offset: .44 },
    { transform: `${T}(${-g}deg)`, offset: .5, easing: 'cubic-bezier(.15,.7,.25,1)' },
    { transform: `${T}(0deg)` }], { duration: M.giro.ms });
  pend.push([performance.now() + M.giro.ms * .46, p]);
  a.onfinish = () => { p.troca?.(); p.anim = false; girando--; S.giros++; p.el.classList.remove('gira'); acerta(p); };
}
// placa com conteúdo: quer(p, true) abre (mostra o nome), quer(p, false) fecha. Se pedirem no meio do giro, ela acerta no fim.
function quer(p, v) {
  if (p.quer === v) return;
  p.quer = v; p.el.classList.toggle('aberta', v);
  if (!RM) {   // a placa aberta cresce. Animação do compositor: escrever a escala por quadro no JS repintava a placa a cada quadro e derrubava a rolagem para 30 fps
    p.el.getAnimations().forEach(a => a.cancel());
    p.el.animate([{ transform: `scale(${v ? 1 : p.esc})` }, { transform: `scale(${v ? p.esc : 1})` }], { duration: v ? 260 : 220, easing: 'cubic-bezier(.2,.8,.2,1)', fill: v ? 'forwards' : 'none' });
  }
  acerta(p);
}
function acerta(p) {
  if (p.tipo === 'mur') { if (!p.anim && p.virada !== p.alvo) gira(p, p.alvo); return; }
  if (p.tipo !== 'enf' && !p.anim && p.virada !== p.quer) gira(p, p.quer);
}
// a placa com foco de teclado não fecha por causa de outra: senão o mouse parado em cima de uma vizinha (a parede rolando por baixo dele)
// fechava a placa focada, e o Enter passava a pedir dois toques
function fechaTodas(menos) { for (const p of fila) if (p !== menos && p.quer && !p.espiando && !p.el.matches(':focus-visible')) quer(p, false); }
function espia(p) {
  if (p.espiou || nivel !== 'parede') return;
  p.espiou = p.espiando = true; S.espiadas++;
  quer(p, true);
  setTimeout(() => { p.espiando = false; if (p !== ponteiro.sob && document.activeElement !== p.el) quer(p, false); }, M.espia + M.giro.ms);
}

// ---------- rolagem: o nome se desfaz, a onda passa, as dicas e o mergulho do fim
function aoRolar(y) {
  const vh = G.vh;
  S.y = y;
  el.body.classList.toggle('topo', y < vh * .3);
  // o nome pintado se desfaz (e se refaz, se voltar ao topo)
  const a = y / (vh * M.desmonta);
  let viradas = 0;
  for (const p of murais) {
    const alvo = RM ? false : !p.montada || (p.alvo ? a > p.limiar - .06 : a > p.limiar);   // de pé só depois de a abertura passar por ela, e enquanto a rolagem não a desfaz
    if (alvo !== p.alvo) { p.alvo = alvo; acerta(p); }
    if (p.alvo) viradas++;
  }
  S.desmonte = murais.length ? viradas / murais.length : 0;
  if (!RM) onda(y);
  el.dicaA.style.opacity = (1 - seg(y, 0, vh * .12)).toFixed(3);
  el.dicaB.style.opacity = M.rolo && !RM ? (seg(y, G.yFim - vh * .25, G.yFim - 4) * (1 - seg(zS, 0, .1))).toFixed(3) : '0';
  // fim da parede: a rolagem vira mergulho no último tópico
  const z = M.rolo && !RM && nivel === 'parede' && !Z.alvo ? clamp((y - G.yFim) / G.fim) : 0;
  if (z !== zS) {
    if (!zS && z && Z.t === 0) { Z.cat = ULT; Z.i0 = 0; Z.sub = ''; Z.origem = origemDe(ULT); pintaPortal(ULT); medeOrigem(); }
    zS = z; Z.sujo = true;
  }
}
function onda(y) {
  const lim = Math.min(y, G.yFim) + G.vh * M.onda.linha;
  while (ondaI < fila.length && fila[ondaI].cy < lim) { const p = fila[ondaI++]; depois(p.c * M.onda.atrasoCol + 60, espia, p); }
  const r = Math.floor((lim - G.y0) / G.passo);
  if (r === ondaR) return;
  const d = r > ondaR ? 1 : -1, max = M.onda.max[G.cel ? 0 : 1], chance = [].concat(M.onda.enfeite)[G.cel ? 0 : 1] ?? M.onda.enfeite;
  if (Math.abs(r - ondaR) > 10) ondaR = r - d * 10;            // arremesso: só as últimas linhas
  for (let k = ondaR + d; k !== r + d; k += d) {
    const L = grade[k];
    if (!L || girando > max) continue;
    for (const p of L) if (p.tipo === 'enf' && !p.anim && rnd() < chance) depois(p.c * M.onda.atrasoCol + rnd() * 140, giraEnfeite, p, max);
  }
  ondaR = r;
}
function giraEnfeite(p, max) { if (girando <= max && nivel === 'parede') gira(p, null); }
// ao carregar: uma onda varre a primeira tela a partir do canto, para mostrar o que a parede faz. As placas do nome entram viradas
// (face comum de parede) e é essa onda que as vira, uma coluna depois da outra, montando o nome. Nada espera por ela: quem rolar
// ou clicar no meio é atendido na hora, e a placa que a rolagem já desfez nem chega a virar (ver aoRolar).
const montaNome = p => { p.montada = true; rolado = true; };
function chegada() {
  if (RM) return;
  for (const p of murais) if (!p.montada) depois(420 + p.ordem * M.nome.passo[G.cel ? 0 : 1], montaNome, p);
  const y = scrollY, lim = y + G.vh * M.onda.linha;
  for (const p of placas) {
    if (p.cy > lim || p.cy < y - G.passo) continue;
    const atraso = 420 + (p.c + (p.cy - y) / G.passo) * M.onda.chegada;
    if (p.tipo === 'enf') { if (rnd() < [].concat(M.onda.enfeite)[0] * .8) depois(atraso, giraEnfeite, p, 999); }
    else if (p.tipo !== 'mur') depois(atraso + 200, espia, p);
  }
  while (ondaI < fila.length && fila[ondaI].cy < lim) ondaI++;
}

// ---------- poses: a inclinação das placas perto do ponteiro (só desktop; no toque este laço não faz nada)
let balancando = false;
function poses(dt, y, t) {
  if (RM || (!ponteiro.on && !ativos.size)) return;
  const B = M.balanco, yPar = Math.min(y, G.yFim);
  // enquanto a parede rola, o balanço descansa (a onda é o espetáculo, e inclinar placas que passam sob o ponteiro custava caro); volta quando ela para
  const on = ponteiro.on && t - ultimoScroll > 140;
  if (on && !balancando) ponteiro.novo = true;
  balancando = on;
  let sob = null;
  if (on) {
    const wx = ponteiro.x, wy = ponteiro.y + yPar, c0 = Math.floor((wx - G.x0) / G.passo), r0 = Math.floor((wy - G.y0) / G.passo), n = Math.ceil(B.raio);
    sob = grade[r0]?.[c0] || null;
    if (ponteiro.novo) {
      ponteiro.novo = false;
      for (let r = r0 - n; r <= r0 + n; r++) for (let c = c0 - n; c <= c0 + n; c++) { const p = grade[r]?.[c]; if (p && !ativos.has(p)) { ativos.add(p); p.el.style.willChange = 'transform'; } }
    }
  }
  ponteiro.sob = sob;
  if (!ativos.size) return;
  const k = 1 - Math.exp(-dt * B.suave);
  for (const p of ativos) {
    let ax = 0, ay = 0, as = 1;
    if (on) {
      const dx = (p.cx - ponteiro.x) / G.passo, dy = (p.cy - ponteiro.y - yPar) / G.passo, d = Math.hypot(dx, dy);
      if (d < B.raio && !p.quer) { const f = Math.pow(1 - d / B.raio, 1.3) * B.graus / B.raio; ay = dx * f; ax = -dy * f; }
      if (p === sob && !p.quer) as = B.sobe;
    }
    p.rx += (ax - p.rx) * k; p.ry += (ay - p.ry) * k; p.s += (as - p.s) * k;
    if (Math.abs(p.rx) + Math.abs(p.ry) < .04 && Math.abs(p.s - 1) < .002 && !ax && !ay && as === 1) { p.rx = p.ry = 0; p.s = 1; p.el.style.transform = p.el.style.willChange = ''; ativos.delete(p); }
    else p.el.style.transform = `perspective(700px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) scale(${p.s.toFixed(3)})`;
  }
}

// ---------- física do giro (só com mouse). O ponteiro dá impulso a cada placa que cruza: a velocidade dele vira velocidade de giro, e o
// sentido e o eixo acompanham o movimento (de lado, gira no eixo vertical; de cima para baixo, no horizontal: como quem roda um globo).
// Depois é só atrito, até a placa perder força; aí uma mola de amortecimento crítico a leva até a face, sem tranco.
// O truque é o da virada: sem preserve-3d, a placa vai de 0 a 90° (perfil), salta para −90° e volta a 0, e é no perfil que a face troca.
// O enfeite tem a mesma imagem dos dois lados. Tópico, cliente e nome alternam as faces e assentam na que a lógica pede (quer / alvo).
const soltaDe = F => 60 * Math.sqrt(F.mola);   // graus/s abaixo dos quais a mola assume: é o pico natural dela numa meia-volta
const faceQuer = p => (p.tipo === 'mur' ? p.alvo : p.quer);
const faceEm = (p, ang) => p.virada !== !!((Math.round(ang / 180) - Math.round(p.ang / 180)) & 1);
function assenta(p) {   // a face em que vai parar: a primeira à frente que dá para alcançar sem frear de golpe e, na placa de duas faces, a que a lógica quer
  const d = Math.abs(p.w) > 30 ? Math.sign(p.w) : p.dir, L = Math.max(Math.abs(p.w) / Math.sqrt(M.fisica.mola), 20);
  let a = Math.ceil((p.ang * d + L) / 180) * 180 * d;
  if (p.tipo !== 'enf' && faceEm(p, a) !== faceQuer(p)) a += 180 * d;
  p.alvoAng = a;
}
function impulso(p, v, eixo, sinal) {
  const F = M.fisica, k = p.tipo === 'enf' ? 1 : p.tipo === 'mur' ? +F.nome : F.conteudo, solta = soltaDe(F);
  if (!k || (p.anim && !p.fis)) return;                         // desligada para este tipo, ou no meio de uma virada da onda: deixa terminar
  if (!p.fis) {
    p.fis = p.anim = true; girando++; rodando.add(p); p.el.classList.add('gira');
    p.fe = eixo; p.w = p.ang = 0; p.alvoAng = null;
  }
  const dw = v * F.ganho * k * (eixo === p.fe ? sinal : Math.sign(p.w) || sinal);   // cruzada no outro eixo: empurra no sentido em que já gira
  const max = Math.min(F.teto, solta + (F.voltas * 360 - 180) * F.atrito) * k;
  p.w = clamp(p.w + dw, -max, max); p.dir = Math.sign(p.w) || sinal;
  if (Math.abs(p.w) >= solta) p.alvoAng = null;                 // passada forte: gira livre, só com o atrito
  else assenta(p);                                              // passada fraca: a mola já leva à face seguinte (a meia-volta preguiçosa)
}
// a cada movimento do mouse: mede a velocidade e dá impulso às placas que o ponteiro cruzou desde a última amostra
function cruza(e) {
  const x = e.clientX, y = e.clientY, t = e.timeStamp, a = ponteiro.am, dentro = el.placas.contains(e.target);
  if (a && a.x === x && a.y === y) return;                      // pointerover e pointermove do mesmo gesto: uma vez só
  ponteiro.am = { x, y, t, dentro };
  const yPar = Math.min(S.y, G.yFim), em = (px, py) => grade[Math.floor((py + yPar - G.y0) / G.passo)]?.[Math.floor((px - G.x0) / G.passo)] || null;
  const dt = a ? t - a.t : 1e9;
  if (!dentro || dt > 120 || t - ultimoScroll < 140 || Z.alvo) {   // fora da parede, ponteiro que estava parado, parede rolando (a onda é o espetáculo) ou mergulho: só anota onde está
    ponteiro.v = 0; ponteiro.em = dentro ? em(x, y) : null;
    return;
  }
  const dx = x - a.x, dy = y - a.y, dist = Math.hypot(dx, dy);
  ponteiro.v += (dist / Math.max(dt, 1) * 1000 - ponteiro.v) * (1 - Math.exp(-dt / 40));   // px/s, alisada em ~40 ms (os eventos chegam em ritmo irregular)
  const eixo = Math.abs(dx) >= Math.abs(dy) ? 'Y' : 'X', sinal = eixo === 'Y' ? Math.sign(dx) : -Math.sign(dy);
  const n = a.dentro ? Math.max(1, Math.ceil(dist / (G.passo / 2))) : 1;   // o mouse rápido salta placas entre um evento e outro: percorre o trecho
  for (let i = 1; i <= n; i++) {
    const p = em(a.x + dx * i / n, a.y + dy * i / n);
    if (p !== ponteiro.em) { ponteiro.em = p; if (p) impulso(p, ponteiro.v, eixo, sinal); }
  }
}
// um passo da física, no laço único, só sobre as placas que giram. Parada a última, não faz nada.
// ponytail: o transform é escrito por quadro aqui (a camada fica garantida por will-change em .pl.gira .cara, então não há repintura).
// Teto: com dezenas de placas girando e processador fraco, pesa na linha principal. Upgrade: calcular a trajetória inteira no impulso
// (ela tem forma fechada) e entregá-la ao compositor como keyframes de animate(), refazendo a cada novo impulso.
function fisica(dt) {
  if (!rodando.size) return;
  const F = M.fisica, wn = Math.sqrt(F.mola), solta = soltaDe(F), atr = Math.exp(-F.atrito * dt), T = `perspective(${M.giro.persp}px) rotate`;
  for (const p of rodando) {
    const s0 = Math.round(p.ang / 180);
    if (p.alvoAng == null) {                                    // livre: o atrito tira a força
      p.w *= atr; p.ang += p.w * dt;
      if (Math.abs(p.w) < solta) assenta(p);
    } else {                                                    // a mola leva até a face
      if (p.tipo !== 'enf' && faceEm(p, p.alvoAng) !== faceQuer(p)) assenta(p);   // mudaram de ideia no meio do giro (o mouse saiu, a onda passou): segue até a face certa
      p.w += (F.mola * (p.alvoAng - p.ang) - 2 * wn * p.w) * dt; p.ang += p.w * dt;
      if (Math.abs(p.alvoAng - p.ang) < .4 && Math.abs(p.w) < 8) {
        p.ang = p.alvoAng; p.w = 0; p.fis = p.anim = false; girando--; S.giros++; rodando.delete(p);
        p.cara.style.transform = ''; p.el.classList.remove('gira');
        acerta(p);
        continue;
      }
    }
    const s1 = Math.round(p.ang / 180);
    if (p.tipo !== 'enf' && (s1 - s0) & 1) p.el.classList.toggle('virada', p.virada = !p.virada);
    p.cara.style.transform = `${T}${p.fe}(${(p.ang - s1 * 180).toFixed(1)}deg)`;
  }
}
S.fisica = FIS;
S.giroDe = e => { const p = mapa.get(e); return p ? { tipo: p.tipo, ang: p.ang || 0, gira: !!p.fis, virada: p.virada, quer: !!faceQuer(p) } : null; };   // para o teste

// ---------- interação com as placas (um ouvinte para a parede inteira)
const placaDe = alvo => mapa.get(alvo.closest?.('.pl'));
el.placas.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  if (FIS && nivel === 'parede') cruza(e);                      // antes do resto: a placa de conteúdo já sai girando pela física, e quer() só diz em que face assentar
  const p = placaDe(e.target);
  if (!p || p.tipo === 'mur') return;
  if (p.tipo === 'enf') { if (!FIS && e.timeStamp - p.ult > 1100) { p.ult = e.timeStamp; gira(p, null); } return; }
  clearTimeout(p.sai); fechaTodas(p); quer(p, true);
});
el.placas.addEventListener('pointerout', e => {
  if (e.pointerType !== 'mouse') return;
  const p = placaDe(e.target);
  if (!p || !p.quer || p.el.contains(e.relatedTarget)) return;
  p.sai = setTimeout(() => { if (!p.espiando && document.activeElement !== p.el) quer(p, false); }, 320);
});
el.placas.addEventListener('focusin', e => { const p = placaDe(e.target); if (p && p.el.matches(':focus-visible')) { fechaTodas(p); quer(p, true); } });
el.placas.addEventListener('focusout', e => { const p = placaDe(e.target); if (p && !p.espiando && p !== ponteiro.sob) quer(p, false); });
el.placas.addEventListener('click', e => {
  const p = placaDe(e.target);
  if (!p || p.tipo === 'mur') return;
  if (p.tipo === 'enf') return gira(p, null);
  if (!RM && !p.quer) {                                    // primeiro toque: gira e mostra. O segundo entra.
    fechaTodas(p); quer(p, true);
    clearTimeout(p.sai); p.sai = setTimeout(() => { if (!p.espiando && p !== ponteiro.sob && document.activeElement !== p.el) quer(p, false); }, M.abre.fecha);
    return;
  }
  if (!p.t.n) { p.el.classList.remove('nega'); void p.el.offsetWidth; p.el.classList.add('nega'); return; }   // «em breve»: diz que não
  mergulha(p.k, p.cl?.i0 || 0, p.el, p.cl?.sub);
});
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || nivel !== 'parede') return;
  ponteiro.on = true; ponteiro.x = e.clientX; ponteiro.y = e.clientY; ponteiro.novo = true;
  if (FIS) cruza(e);
}, { passive: true });
el.html.addEventListener('pointerleave', () => { ponteiro.on = false; ponteiro.am = ponteiro.em = null; });
addEventListener('touchstart', () => { tocando = true; }, { passive: true });
const semDedo = e => { tocando = e.touches.length > 0; ultimoScroll = performance.now(); };
addEventListener('touchend', semDedo, { passive: true });
addEventListener('touchcancel', semDedo, { passive: true });

// ---------- o mergulho: uma placa do tamanho da tela nasce em cima da placa tocada e cresce até cobrir tudo
const origemDe = cat => placas.find(p => p.tipo === 'top' && p.k === cat)?.el || null;
function pintaPortal(cat) {
  const t = TOPICOS[cat];
  for (const k of ['cor', 'tinta', 'luz']) el.body.style.setProperty('--' + k, t[k]);
  el.pSinal.innerHTML = Sinais.svg(t.id, 11 + cat, { j: 1.2 });
}
function medeOrigem() {
  const r = Z.origem?.getBoundingClientRect(), ok = r && r.width > 4 && r.bottom > 0 && r.top < G.vh;
  Z.s0 = (ok ? Math.max(r.width, r.height) : G.u * 2) / G.pd;
  Z.x0 = ok ? r.left + r.width / 2 - G.vw / 2 : 0;
  Z.y0 = ok ? r.top + r.height / 2 - innerHeight / 2 : 0;
}
function mergulha(cat, i0, origem, sub = '') {   // sub: só em Clientes (o cliente, ou 'atendidos')
  if (nivel !== 'parede' || Z.alvo || !TOPICOS[cat]?.n) return;
  Object.assign(Z, { cat, i0, sub, origem, alvo: 1, sujo: true });
  pintaPortal(cat); medeOrigem();
  if (RM) Z.t = 1;
}
function zoom(dt) {
  if (Z.t !== Z.alvo) {
    const d = Math.sign(Z.alvo - Z.t);
    Z.t = clamp(Z.t + d * dt * 1000 / (d > 0 ? M.mergulho.ms : M.mergulho.volta));
    Z.sujo = true;
  }
  if (!Z.sujo) return;
  Z.sujo = false;
  const z = S.mergulho = Math.max(io3(Z.t), zS);
  const e = Math.pow(z, M.mergulho.curva), ec = out3(seg(z, 0, .7));
  el.portal.classList.toggle('on', z > .001);
  el.portal.style.transform = `translate3d(${lerp(Z.x0, 0, ec).toFixed(1)}px,${lerp(Z.y0, 0, ec).toFixed(1)}px,0) scale(${lerp(Z.s0, 1, e).toFixed(4)})`;
  el.portal.style.opacity = seg(z, 0, .05).toFixed(3);
  el.pSinal.style.opacity = (1 - seg(z, .38, .8)).toFixed(3);
  el.banho.style.opacity = Math.pow(seg(z, .55, .97), 1.2).toFixed(3);
  if (nivel === 'parede' && ((Z.alvo === 1 && Z.t >= 1) || zS >= .999)) chegou();   // só na ida: na volta z ainda está perto de 1 por alguns quadros
}

// ---------- rolagem programada e encaixe do trecho final
function rolaPara(y, o = {}) {
  if (o.ja || RM || !lenis) { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); o.fim?.(); return; }
  programatico = true;
  lenis.scrollTo(y, { duration: o.dur ?? clamp(.5 + Math.abs(y - scrollY) / 2600, .5, 2.2), easing: io3, lock: true, force: true, onComplete: () => { programatico = false; ultimoScroll = 0; o.fim?.(); } });
}
function encaixa(t) {
  if (!zS || zS >= .999 || programatico || tocando || !ultimoScroll || t - ultimoScroll < 190) return;
  rolaPara(zS > .4 ? G.yFim + G.fim : G.yFim, { dur: .9 });
}

// ---------- níveis e histórico. Da parede entra-se numa página interna (a «base»: galeria de um tópico, ou folha que rola), e dela numa peça.
// Entre as páginas internas anda-se pelos links dos dois eixos (a peça leva ao cliente dela, o cliente leva ao tópico), sem passar pela
// parede. Cada passo é uma entrada do histórico: voltar do navegador recua um passo, e `prof` diz quantos faltam até a parede.
// Estado: { n: 'parede' | 'galeria' | 'folha' | 'peca', cat, sub, i0 (galeria: em que peça abrir), i (peça), y (folha: rolagem), prof }
function trava(sim) {
  el.html.classList.toggle('travado', sim);
  if (sim) lenis?.stop(); else lenis?.start();
  el.percurso.inert = sim; el.menu.inert = sim;
}
const mesma = (a, b) => !!a && !!b && a.cat === b.cat && (a.sub || '') === (b.sub || '');
const endereco = a => '#' + TOPICOS[a.cat].id + (a.sub ? '/' + a.sub : '') + (a.n === 'peca' ? '/' + (a.i + 1) : '');
// endereço → estado: #editorial, #editorial/3 (peça), #logos, #clientes, #clientes/senado-federal, #clientes/atendidos/2, #perfil. null se não existe
function deHash(h) {
  const r = String(h || '').replace(/^#/, '').split('/'), cat = TOPICOS.findIndex(t => t.id === r[0] && t.n);
  if (cat < 0) return null;
  const k = /^\d+$/.test(r[r.length - 1]) && r.length > 1 ? r.pop() - 1 : -1, sub = r[1] || '', t = TOPICOS[cat];
  if (sub && !(t.id === 'clientes' && EIXO[sub]) && !(I2 && t.topico && sub === PG)) return null;
  return k >= 0 && k < lugar(cat, sub).lista.length ? { n: 'peca', cat, sub, i: k } : { n: ehFolha(cat, sub) ? 'folha' : 'galeria', cat, sub, i0: 0 };
}
function empurra(a) { a.prof = (history.state?.prof || 0) + 1; history.pushState(a, '', endereco(a)); }
// põe na tela a base do estado `a` (e tira a que estava): cores e palavra do lugar, depois a galeria em arco ou a folha
function entraBase(a) {
  const f = ehFolha(a.cat, a.sub);
  if (Gal.st.ativo && (f || Gal.st.catI !== a.cat)) Gal.sai();
  if (Folha.st.ativo && !(f && mesma(Folha.st, a))) Folha.sai();
  base = { cat: a.cat, sub: a.sub || '' };
  pintaPortal(a.cat);
  Palavra.poe(lugar(a.cat, a.sub).nome);
  if (f) { if (!Folha.st.ativo) Folha.entra(a); } else if (!Gal.st.ativo) Gal.entra(a.cat, a.i ?? a.i0 ?? 0);
}
function chegou() {
  if (nivel !== 'parede') return;
  const a = { n: ehFolha(Z.cat, Z.sub) ? 'folha' : 'galeria', cat: Z.cat, sub: Z.sub || '', i0: Z.i0 };
  nivel = S.nivel = el.body.dataset.nivel = a.n;
  Z.t = Z.alvo = 1;
  if (zS) { rolaPara(G.yFim, { ja: true }); zS = 0; }       // a parede está grudada: voltar a rolagem ao pé dela não muda nada na tela
  fechaMenu(); trava(true);
  ponteiro.on = false;
  entraBase(a);
  if (!semPush) empurra(a);
  semPush = false;
  trilha();
}
function saiDentro() {
  if (base && base.cat !== Z.cat) { Z.cat = base.cat; Z.origem = origemDe(base.cat); }   // andou por dentro: a placa que encolhe é a do lugar de onde se sai
  Gal.sai(); Folha.sai(); base = null;
  nivel = S.nivel = el.body.dataset.nivel = 'parede';
  trava(false); trilha();
  if (scrollY > G.yFim) rolaPara(G.yFim, { ja: true });       // nunca voltar para dentro do trecho de mergulho
  zS = 0; rolado = true;
  fechaTodas(); medeOrigem();
  Z.alvo = 0; Z.sujo = true;
  if (RM) Z.t = 0;
  Z.origem?.focus?.({ preventScroll: true });
}
// leva a tela ao estado `a` (voltar e avançar do navegador, e os links internos)
function aplica(a) {
  document.querySelector('dialog.livro[open]')?.close();   // voltar do navegador com o livro aberto: ele não fica por cima da galeria
  if (a.n === 'parede') {
    if (nivel === 'peca') Peca.fecha(true);
    if (nivel !== 'parede') saiDentro();
    if (paraCasa) rolaPara(0);
    paraCasa = false;
    return;
  }
  if (nivel === 'parede') { semPush = true; mergulha(a.cat, a.i0 || 0, origemDe(a.cat), a.sub); return; }
  const outra = !mesma(base, a);
  if (nivel === 'peca' && (outra || a.n !== 'peca')) Peca.fecha(outra);
  if (outra) { entraBase(a); nivel = S.nivel = el.body.dataset.nivel = ehFolha(a.cat, a.sub) ? 'folha' : 'galeria'; }
  if (a.n === 'peca') Peca.abre(a.i, false);
  trilha();
}
// link interno: guarda onde se estava (a peça da galeria, a rolagem da folha), para o «voltar» devolver o mesmo ponto, e segue
function ir(a) {
  if (nivel === 'parede') return mergulha(a.cat, a.i0 || 0, origemDe(a.cat), a.sub);
  if (nivel === 'galeria') history.replaceState({ ...history.state, i0: Gal.st.idx }, '');
  if (nivel === 'folha') history.replaceState({ ...history.state, y: Folha.rolagem() }, '');
  empurra(a); aplica(a);
}
function sobe(n) { history.go(-n); }
function paraParede() { history.go(-(history.state?.prof || 1)); }
history.scrollRestoration = 'manual';
const hash0 = location.hash;
history.replaceState({ n: 'parede', prof: 0 }, '', location.pathname + location.search);
addEventListener('popstate', e => aplica(e.state || { n: 'parede', prof: 0 }));
$('#marca a').addEventListener('click', e => {
  e.preventDefault();
  if (nivel === 'parede') return rolaPara(0);
  paraCasa = true; paraParede();
});
// todo link interno é um <a href="#..." data-ir>: abre em aba nova se a pessoa quiser, e aqui anda sem recarregar
document.addEventListener('click', e => {
  const l = e.target.closest?.('a[data-ir]'), a = l && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && deHash(l.getAttribute('href'));
  if (!a) return;
  e.preventDefault();
  if (l.dataset.i0) a.i0 = +l.dataset.i0;
  if (l.dataset.foco) a.foco = l.dataset.foco;
  ir(a);
});

// trilha: Parede › lugar › peça. Na página de um cliente: Parede › Clientes › cliente (na peça dele o «Clientes» sai, para caber no celular)
function trilha() {
  const it = [['Parede', nivel === 'parede' ? null : paraParede, '']];
  if (base) {
    const t = TOPICOS[base.cat], naPeca = nivel === 'peca';
    const pg = base.sub === PG;   // página do tópico (interno novo): Parede › Editorial (volta à galeria) › Por cliente
    if (base.sub && !naPeca) it.push([t.nome, () => ir({ n: ehFolha(base.cat, '') ? 'folha' : 'galeria', cat: base.cat, sub: '', i0: pg ? Folha.st.fi || 0 : 0 }), selo(t, base.cat)]);
    it.push([pg && !naPeca ? (t.id === 'apps' ? 'Por projeto' : 'Por cliente') : lugar(base.cat, base.sub).nome, naPeca ? () => sobe(1) : null, base.sub && !naPeca ? '' : selo(t, base.cat)]);
    if (naPeca) it.push([S.peca.t, null, '']);
  }
  el.trilha.replaceChildren(...it.flatMap(([txt, fn, marca], k) => {
    const n = document.createElement(fn ? 'button' : 'span');
    n.innerHTML = marca; n.append(txt);
    if (fn) { n.type = 'button'; n.addEventListener('click', fn); } else { n.setAttribute('aria-current', 'page'); if (k === 2) n.className = 'aqui'; }
    if (!k) return [n];
    const s = document.createElement('span'); s.className = 'sep'; s.textContent = '›'; s.setAttribute('aria-hidden', 'true');
    return [s, n];
  }));
  G.cab = el.cabeca.offsetHeight;
  el.html.style.setProperty('--cab', G.cab + 'px');
  Gal.medir();
}

// ---------- menu fixo: lista de links de verdade. É o caminho do teclado e do leitor de tela.
// O menu não entra direto no tópico (Beto, 04/12/2026): a parede anda até a placa dele, a placa se vira sozinha e recebe o foco;
// o clique (ou Enter) nela é que entra. O endereço direto (#topico na URL) continua entrando: quem recebeu o link já escolheu.
function mostra(k) {
  const p = placas.find(p => p.tipo === 'top' && p.k === k);
  if (!p || nivel !== 'parede') return;
  const y = clamp(p.cy - (G.vh + (G.cab || 0)) / 2, 0, G.yFim), chega = () => { fechaTodas(p); quer(p, true); p.el.focus({ preventScroll: true }); };
  fechaTodas(p);
  if (Math.abs(y - scrollY) < 2) chega(); else rolaPara(y, { fim: chega });
}
// Quatro entradas de primeiro nível (Beto, 07/12/2026): Tópicos, Logomarcas, Clientes, Perfil. «Tópicos» abre a lista deles em fluxo.
const itemMenu = (t, k) => (t.n
  ? `<li><a href="#${t.id}" data-k="${k}">${selo(t, k)}${t.longo || t.nome}</a></li>`
  : `<li><span class="breve">${selo(t, k)}${t.longo || t.nome} <small>· em breve</small></span></li>`);
el.menuLista.innerHTML = `<li class="grupo"><button type="button" id="menu-top" aria-expanded="false" aria-controls="menu-sub">Tópicos</button>` +
  `<ul id="menu-sub">${TOPICOS.map((t, k) => (t.topico ? itemMenu(t, k) : '')).join('')}</ul></li>` + TOPICOS.map((t, k) => (t.topico ? '' : itemMenu(t, k))).join('');
const menuTop = $('#menu-top');
const abreTopicos = sim => { menuTop.parentNode.classList.toggle('aberto', sim); menuTop.setAttribute('aria-expanded', String(sim)); };
function fechaMenu() { el.menu.classList.remove('aberto'); el.menuBtn.setAttribute('aria-expanded', 'false'); abreTopicos(false); }
el.menuBtn.addEventListener('click', () => { const sim = el.menu.classList.toggle('aberto'); el.menuBtn.setAttribute('aria-expanded', String(sim)); if (!sim) abreTopicos(false); });
menuTop.addEventListener('click', () => abreTopicos(menuTop.getAttribute('aria-expanded') !== 'true'));
el.menuLista.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  mostra(+a.dataset.k);
  fechaMenu();
});
document.addEventListener('click', e => { if (!el.menu.contains(e.target)) fechaMenu(); });

// ---------- a palavra gigante atrás de toda página interna (Beto, 07/12/2026). É o nome do lugar (tópico, cliente, «Logomarcas», «Perfil»)
// em Bitter, com a maiúscula na altura da tela e o pé da letra no pé da tela. Mora numa camada fixa atrás de tudo (#chao), então não
// tampa texto nem cria rolagem de lado. Anda de lado: na galeria, com os cards (o movimento que já existia); nas páginas que rolam, com a
// rolagem. Com movimento reduzido fica parada. Os cards por cima são de vidro, e é por eles que se percebe a letra passando.
const Palavra = (() => {
  const fant = $('#chao .fantasma'), cx = document.createElement('canvas').getContext('2d');
  const st = S.gigante = { txt: '', x: 0, corpo: 0, larg: 1, cap: .7 };   // S.palavra já é a palavra pintada na parede
  function monta() {
    if (!st.txt) return;
    cx.font = '800 100px Bitter, Georgia, serif';
    const m = cx.measureText('H'), H = G.lvh || innerHeight;
    st.cap = m.actualBoundingBoxAscent / 100 || .7;                        // altura da maiúscula, em fração do corpo
    st.corpo = H * M.palavra.altura / st.cap;
    // com line-height 1, a linha de base fica a `base` do topo da caixa; a caixa desce até a linha de base encostar no pé da tela
    const A = m.fontBoundingBoxAscent / 100 || .93, D = m.fontBoundingBoxDescent / 100 || .27, linha = (1 - A - D) / 2 + A;
    fant.style.fontSize = st.corpo.toFixed(1) + 'px'; fant.style.bottom = (-(1 - linha) * st.corpo).toFixed(1) + 'px';
    fant.innerHTML = `<span>${esc(st.txt)}</span>`;
    st.larg = fant.firstElementChild.offsetWidth || 1;
    fant.innerHTML = fant.innerHTML.repeat(Math.ceil(innerWidth / st.larg) + 1);   // cópias bastantes para a tela nunca ficar sem letra
    move(st.x);
  }
  function poe(txt) { if (txt !== st.txt) { st.txt = txt; st.x = 0; monta(); } }
  function move(x) { if (RM) x = 0; st.x = x; fant.style.transform = `translate3d(${(-(((x % st.larg) + st.larg) % st.larg)).toFixed(1)}px,0,0)`; }
  document.fonts?.addEventListener?.('loadingdone', monta);   // a primeira medida pode ter sido com a fonte reserva
  return { st, poe, monta, move };
})();

// ---------- galeria em arco (WebGL puro: uma malha, um shader). A peça fica montada numa placa clara, de vidro (M.gal.vidro).
const Gal = (() => {
  const raiz = $('#galeria'), cv = $('#galeria canvas'), semGL = $('#galeria .sem-gl');
  const leg = { caixa: $('#galeria .legenda'), conta: $('#galeria .conta'), t: $('#galeria h2'), marca: $('#galeria .marca'), sub: $('#galeria .sub') };
  const cab = { caixa: $('#galeria .g-cab'), selo: $('#galeria .g-cab .selo'), nome: $('#galeria .g-cab b') }, dica = $('#galeria .g-dica');
  const btn = $('#abrir'), segue = $('#segue');
  const st = { ativo: false, catI: 0, x: 0, v: 0, bojo: 0, split: 0, intro: 0, introAlvo: 0, alvoFixo: null, arr: null, idx: -1, escala: 1, escalaMax: 1, gl: false, quadros: 0, texturas: 0 };
  S.galeria = st;
  let gl = null, u = {}, nIdx = 0, itens = [], novo = true;
  let W = 0, H = 0, sw = 0, sh = 0, esp = 1, cyS = 0, passo = .14, R = 1, sig = 1;
  const sg = { x: 0, y: 0, ax: 0, ay: 0, s: .3, as: .3, on: false, rot: '' };
  const texs = new Map(), filaTex = [];   // uma textura sobe para a GPU por quadro, para não engasgar

  const VS = `attribute vec2 a;
uniform vec2 uRes,uC,uS; uniform float uRot,uBojo,uSig,uA,uB,uCy; uniform mediump float uSomb;
varying vec2 vUv; varying float vK;
void main(){
  vec2 l=a*uS; float c=cos(uRot),s=sin(uRot);
  vec2 p=uC+vec2(l.x*c-l.y*s,l.x*s+l.y*c);
  float g=exp(-(p.x*p.x)/(uSig*uSig));
  float k=1.0+uBojo*(uA*g-uB*(1.0-g));
  p*=k;
  p.y+=uCy+uSomb*(8.0+34.0*max(k-0.8,0.0));
  vUv=a+0.5; vK=k;
  gl_Position=vec4(p.x/(uRes.x*0.5),-p.y/(uRes.y*0.5),0.0,1.0);
}`;
  const FS = `precision mediump float;
uniform sampler2D uT; uniform vec4 uI; uniform float uSplit,uAlfa,uAfunda,uFundo,uVidro,uSomb; uniform vec3 uPapel,uChao; uniform vec2 uPx;
varying vec2 vUv; varying float vK;
vec4 folha(vec2 uv){
  vec2 t=(uv-uI.xy)/uI.zw;
  vec2 d=step(vec2(0.0),t)*step(t,vec2(1.0));
  return vec4(mix(uPapel,texture2D(uT,clamp(t,0.0,1.0)).rgb,d.x*d.y),d.x*d.y);
}
void main(){
  if(uSomb>0.5){
    vec2 q=abs(vUv-0.5)*2.0;
    float m=(1.0-smoothstep(0.6,1.0,q.x))*(1.0-smoothstep(0.6,1.0,q.y));
    float al=m*0.5*uAlfa;
    gl_FragColor=vec4(vec3(0.0,0.012,0.03)*al,al);
    return;
  }
  vec2 o=vec2(uSplit,0.0);
  vec4 m=folha(vUv);
  vec3 c=vec3(folha(vUv+o).r,m.g,folha(vUv-o).b);
  vec2 e=min(vUv,1.0-vUv)*uPx;
  float fio=1.0-smoothstep(0.7,1.9,min(e.x,e.y));
  float quina=1.0-smoothstep(0.0,16.0,min(vUv.x*uPx.x,vUv.y*uPx.y));
  vec2 q=(abs(vUv-(uI.xy+uI.zw*0.5)-vec2(4.0,10.0)/uPx)-uI.zw*0.5)*uPx;
  float som=(1.0-smoothstep(-5.0,17.0,max(q.x,q.y)))*(1.0-m.a);
  float v=mix(uVidro*mix(1.12,0.84,(vUv.x+vUv.y)*0.5)+0.1*quina,0.94,fio);
  c=mix(c,vec3(1.0),(fio*0.85+quina*0.25)*(1.0-m.a));
  c=mix(c,vec3(0.01,0.035,0.08),som*0.6);
  c=mix(c,uChao,uAfunda+uFundo*(1.0-m.a));
  float al=uAlfa*mix(clamp(max(v,som*0.7),0.0,1.0),1.0,m.a);
  gl_FragColor=vec4(c*al,al);
}`;   // m.a = 1 dentro da imagem da peça: ali a opacidade é sempre 1 e, parada, nada escurece a peça. O vidro (uVidro) e o afundar dos painéis de lado (uFundo) são só da moldura
  // A moldura é vidro fosco (Beto, 15/12/2026: sai o bege, entra um cinza claro e frio, com cara de vidro). Não há desfoque de verdade do que passa atrás: a
  // tela do WebGL fica por cima da página e não enxerga a palavra. O vidro é feito de: transparência que cai da quina de cima à esquerda para a de baixo
  // à direita (uVidro × 1,12 → 0,84), um fio de luz de ~1,2 px na borda (fio), a luz que pega em cima e à esquerda (quina) e uma sombra projetada da imagem sobre o vidro
  // (som: deslocada 4 px à direita e 10 para baixo, borrada ~20 px, e que também adensa o vidro onde cai; o Beto pediu o drop shadow em 15/12/2026). uPx = tamanho do painel em px, para o fio ter a mesma espessura em qualquer painel

  function initGL() {
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); } catch { gl = null; }
    if (!gl) return;
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    for (const n of ['uRes', 'uC', 'uS', 'uRot', 'uBojo', 'uSig', 'uA', 'uB', 'uCy', 'uSomb', 'uT', 'uI', 'uSplit', 'uAlfa', 'uAfunda', 'uFundo', 'uVidro', 'uPapel', 'uChao', 'uPx']) u[n] = gl.getUniformLocation(pr, n);
    const NX = 16, NY = 4, vs = [], is = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) vs.push(i / NX - .5, j / NY - .5);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; is.push(a, b, c, b, d, c); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vs), gl.STATIC_DRAW);
    const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(is), gl.STATIC_DRAW);
    nIdx = is.length;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.uniform3f(u.uPapel, 238 / 255, 242 / 255, 247 / 255); gl.uniform3f(u.uChao, 0, 17 / 255, 35 / 255); gl.uniform1i(u.uT, 0);   // --placa-clara e --chao
    // aquece: o driver só compila o shader no primeiro desenho; melhor pagar isso na carga do que na entrada da galeria
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform2f(u.uRes, 1, 1); gl.uniform1f(u.uSig, 1); gl.uniform2f(u.uS, 0, 0);
    for (const s of [1, 0]) { gl.uniform1f(u.uSomb, s); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); }
    st.gl = true;
  }

  // a textura só existe para os painéis perto do meio; ar vem dos dados, então nada pula quando a imagem chega
  function tex(it) {
    let t = texs.get(it);
    if (t) return t;
    t = { t: gl ? gl.createTexture() : null, ok: false };
    texs.set(it, t); st.texturas = texs.size;
    if (gl) {
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([217, 209, 187, 255]));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    const im = new Image();
    im.src = `img/${it.img}-g.webp`;
    im.decode().then(() => filaTex.push(() => {                       // decode() tira a decodificação do quadro
      if (texs.get(it) !== t) return;
      t.ok = true; novo = true;
      if (gl) { gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }
    }), () => {});
    return t;
  }
  function poda() {
    if (texs.size <= M.gal.texturas) return;
    const n = itens.length, c = mod(Math.round(st.x), n);
    for (const [it, t] of texs) {
      const i = itens.indexOf(it), d = i < 0 ? 99 : Math.min(mod(i - c, n), mod(c - i, n));
      if (d > 5) { if (gl) gl.deleteTexture(t.t); texs.delete(it); }
    }
    st.texturas = texs.size;
  }

  function medir() {
    W = innerWidth; H = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    // Orçamento vertical MEDIDO, de cima para baixo: cabeçalho, [nome do tópico], placa, legenda, [dica], botão.
    // Sem medir, a tela baixa (celular com as barras do navegador) encavalava tudo. Quando a placa ideal não cabe, sai primeiro
    // o nome do tópico (a trilha do cabeçalho já diz qual é), depois a dica; a placa encolhe só com o que sobrar.
    const sh0 = Math.min(W * .64, Math.max(H * .4, 190)) * 1.25;   // 190: no celular deitado 40% da altura daria uma placa de selo
    let topo = (G.cab || 110) + 34, chao = H - 150, hLeg = 80;
    if (!raiz.hidden && itens.length) {
      // a legenda mais alta do tópico, medida peça a peça (o texto mais longo em letras nem sempre é o que mais quebra linha)
      hLeg = 0;
      for (const it of itens) { poeLeg(it); hLeg = Math.max(hLeg, leg.caixa.offsetHeight); }
      st.idx = -1; legenda();
      // só conta o que está visível e no meio da tela (no computador a dica fica no canto e o botão some)
      const noMeio = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && cs.opacity !== '0' && r.left < W * .7 && r.right > W * .3 ? r.top : H; };
      for (const n of [0, 1, 2]) {
        raiz.classList.toggle('sem-nome', n > 0); raiz.classList.toggle('sem-dica', n > 1);
        topo = n ? (G.cab || 110) + 6 : cab.caixa.getBoundingClientRect().bottom + 10;
        chao = Math.min(H - 10, noMeio(dica), noMeio(btn)) - 14;          // onde a legenda tem de acabar
        if (chao - hLeg - 22 - topo >= sh0 * .86) break;
      }
    }
    const faixa = chao - hLeg - 22 - topo, meio = topo + faixa / 2;
    sh = clamp(faixa, 96, sh0); sw = sh / 1.25; esp = sw * 1.12;
    passo = M.gal.passo[W < 700 ? 0 : 1] * RAD; R = esp / passo; sig = esp * .78;
    cyS = meio - H / 2;
    leg.caixa.style.top = Math.round(meio + sh / 2 + 22) + 'px';
    st.caixas = { topo, chao, faixa, sw, sh, hLeg, legTopo: Math.round(meio + sh / 2 + 22) };   // para o teste
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uSig, sig); gl.uniform1f(u.uCy, cyS); }
    novo = true;
  }

  // a placa abraça a peça: largura fixa, altura conforme a proporção (peça deitada ganha placa baixa)
  const alt = ar => sw * clamp(.88 / ar + .12, .6, 1.25);
  // retângulo da imagem dentro da placa de altura h, em uv (x, y, largura, altura)
  function caixa(ar, h) {
    const aw = .88, ah = 1 - .12 * sw / h, k = (aw * sw) / (ah * h);
    const iw = ar > k ? aw : ah * h * ar / sw, ih = ar > k ? aw * sw / ar / h : ah;
    return [(1 - iw) / 2, (1 - ih) / 2, iw, ih];
  }
  const mod = (k, n) => ((k % n) + n) % n;

  function desenha() {
    if (!gl) { const it = itens[mod(Math.round(st.x), itens.length)]; semGL.hidden = false; semGL.src = `img/${it.img}-g.webp`; return; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const n = itens.length, c0 = Math.round(st.x), hn = Math.ceil(W / 2 / esp) + 2, g = M.gal, ks = [];
    for (let k = c0 - hn; k <= c0 + hn; k++) ks.push(k);
    ks.sort((a, b) => Math.abs(b - st.x) - Math.abs(a - st.x));           // de fora para o meio: o do centro por cima
    gl.uniform1f(u.uBojo, st.bojo); gl.uniform1f(u.uA, g.bojoA); gl.uniform1f(u.uB, g.bojoB); gl.uniform1f(u.uSplit, st.split * g.split); gl.uniform1f(u.uVidro, g.vidro);
    for (const k of ks) {
      const d = k - st.x, ei = out3(clamp(st.intro * 1.7 - Math.abs(d) * .22));
      if (ei <= 0) continue;
      const it = itens[mod(k, n)], ang = d * passo, cx = R * Math.sin(ang) * (1 + (1 - ei) * .5), cy = R * (1 - Math.cos(ang));
      const w = Math.exp(-(cx * cx) / (sig * sig)), cr = lerp(.62, 1, ei), t = tex(it), h = alt(it.ar);
      gl.uniform2f(u.uC, cx, cy); gl.uniform1f(u.uRot, ang); gl.uniform1f(u.uAlfa, ei);
      gl.uniform1f(u.uSomb, 1); gl.uniform2f(u.uS, sw * cr * 1.3, h * cr * 1.24);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(u.uSomb, 0); gl.uniform2f(u.uS, sw * cr, h * cr); gl.uniform2f(u.uPx, sw * cr, h * cr);
      gl.uniform4fv(u.uI, caixa(it.ar, h)); gl.uniform1f(u.uAfunda, st.bojo * (1 - w) * .36); gl.uniform1f(u.uFundo, (1 - w) * .12);
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.blendFunc(gl.ONE, gl.ZERO);   // o painel substitui o que há debaixo dele (a própria sombra): através do vidro vê-se a palavra, não a sombra
      gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
    }
    poda();
  }

  // a peça no tópico vem marcada com projeto e cliente («Jovem Senador · Senado Federal»), e a marca é o link para o outro eixo
  function poeLeg(it) {
    const meu = MEU.has(it.cli), m = [it.proj, meu ? rotMeu(it) : it.cli].filter(Boolean).join(' · ');
    leg.t.textContent = it.t; leg.sub.textContent = [it.a, it.fmt].filter(Boolean).join(' · ');
    leg.marca.textContent = m;
    if (meu) { leg.marca.removeAttribute('href'); leg.marca.removeAttribute('aria-label'); delete leg.marca.dataset.foco; }   // projeto autoral: a marca diz isso e não é link
    else { leg.marca.href = hrefCli(it); leg.marca.dataset.foco = it.cli; leg.marca.setAttribute('aria-label', `${m}: ver ${ATEND.has(it.cli) ? 'em Clientes atendidos' : 'a página do cliente'}`); }
  }
  function legenda() {
    const n = itens.length, i = mod(Math.round(st.x), n);
    if (i === st.idx) return;
    st.idx = i;
    const it = itens[i];
    leg.conta.textContent = `${pad(i + 1)} / ${pad(n)}`; poeLeg(it);
    btn.setAttribute('aria-label', (I2 ? 'Ver na página por cliente: ' : 'Abrir: ') + it.t);
  }

  // qual painel está sob o ponto: 0 = o do meio, ±1 vizinhos, null = nenhum
  function alvoEm(px, py) {
    const c0 = Math.round(st.x);
    for (const dk of [0, -1, 1, -2, 2]) {
      const ang = (c0 + dk - st.x) * passo;
      if (Math.abs(px - W / 2 - R * Math.sin(ang)) < sw / 2 && Math.abs(py - H / 2 - cyS - R * (1 - Math.cos(ang))) < alt(itens[mod(c0 + dk, itens.length)].ar) / 2) return dk;
    }
    return null;
  }

  function quadro(dt) {
    if (filaTex.length) filaTex.shift()();
    if (!st.ativo && st.intro <= 0) return;
    const g = M.gal;
    let vivo = novo; novo = false;
    if (st.intro !== st.introAlvo) {
      const dir = Math.sign(st.introAlvo - st.intro);
      st.intro = RM ? st.introAlvo : clamp(st.intro + dir * dt / (dir > 0 ? g.entra : g.sai));
      vivo = true;
    }
    if (st.arr) { st.arr.v *= Math.exp(-dt * 8); vivo = true; }
    else {
      const fixo = st.alvoFixo != null, alvo = fixo ? st.alvoFixo : Math.round(st.x);
      const f = fixo ? 1 : 1 - clamp(Math.abs(st.v) / g.vSolta);
      st.v += ((alvo - st.x) * g.mola - st.v * g.amort) * f * dt;
      st.v *= Math.exp(-g.atrito * (1 - f) * dt);
      st.x += st.v * dt;
      if (Math.abs(alvo - st.x) < .0006 && Math.abs(st.v) < .004) { st.x = alvo; st.v = 0; if (fixo) st.alvoFixo = null; } else vivo = true;
    }
    const vel = st.arr ? st.arr.v : st.v;
    const bA = RM ? 0 : 1 - Math.exp(-Math.abs(vel) / g.vBojo), sA = RM ? 0 : clamp(vel / g.vSplit, -1, 1);
    if (Math.abs(bA - st.bojo) > .0008 || Math.abs(sA - st.split) > .0008) {
      st.bojo += (bA - st.bojo) * (1 - Math.exp(-dt * (bA > st.bojo ? g.sobe : g.desce)));
      st.split += (sA - st.split) * (1 - Math.exp(-dt * 10));
      vivo = true;
    }
    // a placa «abrir» que segue o ponteiro
    if (sg.on && (Math.abs(sg.ax - sg.x) + Math.abs(sg.ay - sg.y) > .3 || Math.abs(sg.as - sg.s) > .004)) {
      const k = 1 - Math.exp(-dt * 13);
      sg.x += (sg.ax - sg.x) * k; sg.y += (sg.ay - sg.y) * k; sg.s += (sg.as - sg.s) * k;
      segue.style.transform = `translate3d(${sg.x.toFixed(1)}px,${sg.y.toFixed(1)}px,0) rotate(-3deg) scale(${sg.s.toFixed(3)})`;
    }
    if (!vivo) return;
    const cx0 = R * Math.sin((Math.round(st.x) - st.x) * passo), w0 = Math.exp(-(cx0 * cx0) / (sig * sig));
    st.escala = 1 + st.bojo * (g.bojoA * w0 - g.bojoB * (1 - w0));
    st.escalaMax = Math.max(st.escalaMax, st.escala);
    st.quadros++;
    legenda();
    leg.caixa.style.opacity = (st.intro * (1 - .75 * st.bojo)).toFixed(3);
    Palavra.move(st.x * esp * M.palavra.gal);
    desenha();
  }

  function entra(catI, i0 = 0) {
    const t = TOPICOS[catI];
    Object.assign(st, { ativo: true, catI, x: i0, v: 0, bojo: 0, split: 0, idx: -1, alvoFixo: null, arr: null, intro: 0, introAlvo: 1, escala: 1, escalaMax: 1 });
    itens = t.pecas;
    raiz.hidden = false; raiz.setAttribute('aria-label', 'Galeria: ' + t.nome);
    cab.selo.innerHTML = Sinais.svg(t.id, 11 + catI, { j: 1 }); cab.nome.textContent = t.nome;
    medir(); legenda();
    for (let d = -2; d <= 2; d++) tex(itens[mod(i0 + d, itens.length)]);
    requestAnimationFrame(() => { if (!st.ativo) return; raiz.classList.add('viva'); btn.focus({ preventScroll: true }); });
  }
  function sai() {
    st.ativo = false; st.introAlvo = 0; st.arr = null; sg.on = false;
    raiz.classList.remove('viva', 'arrastando'); segue.classList.remove('on');
    setTimeout(() => { if (!st.ativo) raiz.hidden = true; }, 400);
  }
  function passoPara(d) { st.alvoFixo = (st.alvoFixo ?? Math.round(st.x)) + d; }
  // clicar na peça do centro: abre a peça. No interno novo (I2) leva antes à página do tópico, já no card dessa peça, dentro do bloco do cliente dela
  function abrePeca() {
    if (!st.ativo || nivel !== 'galeria') return;
    const k = mod(Math.round(st.x), itens.length);
    if (I2 && TOPICOS[st.catI].topico) ir({ n: 'folha', cat: st.catI, sub: PG, fi: k }); else Peca.abre(k);
  }
  function centra(i) { st.x = i; st.v = 0; st.alvoFixo = null; st.idx = -1; novo = true; }
  // onde a imagem do painel do meio está na tela (para a página da peça nascer dela)
  function retImagem(i) {
    const a = alt(itens[i].ar), [x, y, w, h] = caixa(itens[i].ar, a);
    return { x: W / 2 - sw / 2 + x * sw, y: H / 2 + cyS - a / 2 + y * a, w: w * sw, h: h * a };
  }

  // arrastar, arremessar, tocar
  raiz.addEventListener('pointerdown', e => {
    if (!st.ativo || e.button || e.target.closest('button, a')) return;
    raiz.setPointerCapture(e.pointerId);
    st.arr = { id: e.pointerId, ux: e.clientX, uy: e.clientY, ut: e.timeStamp, t0: e.timeStamp, v: 0, andou: 0 };
    st.alvoFixo = null; st.v = 0; raiz.classList.add('arrastando');
  });
  raiz.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      const hit = st.arr ? 9 : alvoEm(e.clientX, e.clientY), rot = hit === 0 ? 'abrir' : hit === 9 || hit == null ? '' : 'ver';
      sg.ax = e.clientX; sg.ay = e.clientY; sg.as = hit === 0 ? 1 : hit === 9 ? .42 : hit == null ? .26 : .68;
      if (!sg.on) { sg.on = true; sg.x = sg.ax; sg.y = sg.ay; segue.classList.add('on'); }
      if (rot !== sg.rot) segue.textContent = sg.rot = rot;
    }
    const a = st.arr;
    if (!a || a.id !== e.pointerId) return;
    const dx = e.clientX - a.ux, dy = e.clientY - a.uy, d = Math.abs(dx) >= Math.abs(dy) ? dx : dy, dt = Math.max(1, e.timeStamp - a.ut) / 1000;
    a.ux = e.clientX; a.uy = e.clientY; a.ut = e.timeStamp; a.andou += Math.abs(d);
    st.x -= d / esp; a.v = lerp(a.v, -d / esp / dt, .4);
  });
  const solta = e => {
    const a = st.arr;
    if (!a || a.id !== e.pointerId) return;
    st.arr = null; raiz.classList.remove('arrastando');
    if (e.type === 'pointerup' && a.andou < 8 && e.timeStamp - a.t0 < 400) {
      const hit = alvoEm(e.clientX, e.clientY);
      if (hit === 0) abrePeca(); else if (hit != null) passoPara(hit);
      return;
    }
    st.v = e.timeStamp - a.ut < 90 ? clamp(a.v, -16, 16) : 0;
  };
  raiz.addEventListener('pointerup', solta);
  raiz.addEventListener('pointercancel', solta);
  raiz.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !st.arr) { sg.on = false; segue.classList.remove('on'); } });
  raiz.addEventListener('wheel', e => {
    e.preventDefault();
    if (!st.ativo) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    st.alvoFixo = null; st.v = clamp(st.v + clamp(d, -160, 160) * M.gal.roda, -14, 14);
  }, { passive: false });
  btn.addEventListener('click', abrePeca);
  // a legenda é medida com a fonte que estiver na mão; quando a fonte do título chega, as linhas mudam: mede de novo
  document.fonts?.addEventListener?.('loadingdone', () => { if (st.ativo) medir(); });
  $('#galeria .g-dica').textContent = TOQUE ? 'arraste, arremesse, toque para abrir' : 'arraste, role ou use as setas';

  try { initGL(); } catch (err) { console.error('WebGL da galeria falhou:', err); gl = null; }
  // para o teste: redesenha e lê um pixel do canvas (x, y em px de tela)
  st.amostra = (x, y) => { if (!gl) return null; desenha(); const px = new Uint8Array(4), k = cv.width / W; gl.readPixels(Math.round(x * k), cv.height - Math.round(y * k), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [...px]; };
  return { st, medir, quadro, entra, sai, passoPara, abrePeca, centra, retImagem };
})();

// ---------- folha: a página interna que rola, com os cards em fluxo (nada de lista com rolagem própria: a lista cresce e a página rola).
// Serve a Logomarcas, a Clientes (a lista, a página de um cliente e «Clientes atendidos») e ao Perfil. Os cards são de vidro: claro
// (--vidro) onde há peça, escuro (--vidro-e) onde há texto claro. A imagem da peça fica inteira, sem véu.
const Folha = (() => {
  const raiz = $('#folha'), corpo = $('#folha-corpo'), tit = $('#folha-t');
  const st = S.folha = { ativo: false, cat: -1, sub: '' };
  const tem = it => !!(it.livro && window.LIVROS?.[it.livro]);   // a peça tem livro para folhear (na marca: o manual de identidade visual)
  const selinho = (t, sinal, k) => `<span class="selo" style="--cor:${t.cor};--tinta:${t.tinta}" aria-hidden="true">${Sinais.svg(sinal, 11 + k, { j: 1 })}</span>`;
  // card de peça: a moldura é de vidro, a imagem é a peça inteira. `i` é a posição na fila do lugar (é o que o endereço da peça leva)
  // no interno novo (I2) o card é uma placa pintada, com a moldura riscada à mão e um nada de inclinação, como os cards da cidade
  const giro = i => (((i * 37) % 9) - 4) * .22;
  function cartao(a, it, i, linha) {
    const manual = it.top === 'logos' && tem(it) ? `<span class="c-manual">${Sinais.svg('livreto', 5, { j: 1 })}Manual de identidade visual · ${window.LIVROS[it.livro].n} páginas</span>` : '';
    const mold = I2 && it.top !== 'logos' ? `<span class="mold" data-s="${i * 7 + 3}" aria-hidden="true"></span>` : '';   // molda() risca, depois do layout
    return `<a class="cartao${mold ? ' m' : ''}" href="${endereco({ ...a, n: 'peca', i })}" data-ir data-i="${i}" data-img="${it.img}"${I2 ? ` style="--r:${giro(i)}deg"` : ''}><span class="c-img"><img loading="lazy" decoding="async" draggable="false" src="img/${it.img}-g.webp" alt="" style="aspect-ratio:${it.ar};${it.ar >= 1 ? 'width:100%' : 'height:100%'}"></span>` +
      `<b class="c-t">${esc(it.t)}</b><span class="c-m">${esc(linha.filter(Boolean).join(' · '))}</span>${manual}${mold}</a>`;
  }
  // ATENÇÃO (15/12/2026): na página do tópico (g.top) o card leva o número da peça na fila do TÓPICO, não a ordem na tela: agrupa() junta peças
  // do mesmo cliente que não são vizinhas na fila, e contar em sequência abria a peça errada (a «Primavera» do Senado abria o cardápio da Duoo)
  // um grupo de peças: cabeçalho (nome, contagem, o que o Beto fez, e o link para o outro eixo) e os cards.
  // g.t = grupo de tópico/projeto na página de um cliente; g.top = grupo de cliente na página de um tópico (I2); nenhum dos dois = «Clientes atendidos»
  function grupo(a, g, i0, j) {
    const tops = g.t ? [g.t] : g.top ? [] : [...new Set(g.pecas.map(p => TOPICOS[K[p.top]]))].filter(Boolean), fiz = g.t ? FIZ[g.cli + '/' + g.proj] : FIZ[g.cli];
    const nome = g.t ? [g.t.longo || g.t.nome, g.proj].filter(Boolean).join(' · ') : g.cli;
    let vai = tops.map(t => `<a class="g-ir" href="#${t.id}" data-ir${t.topico ? ` data-i0="${t.itens.indexOf(g.pecas.find(p => p.top === t.id))}" data-foco="${esc(g.cli)}"` : ''}>Ver em ${t.nome}</a>`).join('');
    if (g.top) {   // na página do tópico: o cabeçalho leva à página do cliente (quem tem); o Notecar leva também ao case
      const h = hrefCli(g.pecas[0]);
      vai = (h ? `<a class="g-ir" href="${h}" data-ir data-foco="${esc(g.cli)}">${ATEND.has(g.cli) ? 'Em Clientes atendidos' : 'Página do cliente'}</a>` : '') +
        (CASO[g.cli] ? `<a class="g-ir caso" href="${CASO[g.cli]}" target="_blank" rel="noopener">Ver o case completo<span class="so-leitor"> (abre em outra aba)</span></a>` : '');
    }
    const selo = g.t ? selinho(g.t, g.t.id, K[g.t.id]) : g.top ? selinho(g.top, g.cli === 'Clientes atendidos' ? 'clientes' : sinalDe(g.top.id, g.cli), K[g.top.id]) : '';
    const sub = g.top && MEU.has(g.cli) ? rotMeu(g.pecas[0]) + ' · ' : '';
    return `<section class="grupo" aria-labelledby="g-${j}"${g.t ? '' : ` data-cli="${esc(g.cli)}"`}>${I2 ? `<span class="lt" aria-hidden="true">${pad(j + 1)}</span>` : ''}<header class="g-cabeca vidro-e">${selo}<h3 id="g-${j}">${esc(nome)}</h3>` +
      `<small>${sub}${plural(g.pecas.length, 'peça', 'peças')}</small>${vai}${fiz ? `<p class="g-fiz">${esc(fiz)}</p>` : ''}</header>` +
      `<div class="cartoes">${g.pecas.map((p, k) => cartao(a, p, g.top ? g.top.itens.indexOf(p) : i0 + k, g.t ? [p.a, p.fmt] : g.top ? [p.proj, p.a, p.fmt] : [TOPICOS[K[p.top]]?.nome, p.a, p.fmt])).join('')}</div></section>`;
  }
  function grupos(a, gs) { let i = 0; return gs.map((g, j) => { const h = grupo(a, g, i, j); i += g.pecas.length; return h; }).join(''); }
  // índice da página do tópico (I2): um botão por cliente, em fluxo; rola a folha até o bloco. Botão, não âncora: um «#g-3» na URL derrubaria o histórico do app
  const indice = (gs, rot) => `<nav class="indice" aria-label="Ir para ${rot}"><span class="etq">Por cliente</span>${gs.map((g, j) => `<button type="button" data-g="${j}">${esc(g.cli)}<small>${g.pecas.length}</small></button>`).join('')}</nav>`;
  function clientes(t) {
    const li = (href, sinal, nome, linha) => `<li><a class="cli-c vidro-e" href="${href}" data-ir>${selinho(t, sinal, K.clientes)}<b>${esc(nome)}</b><small>${esc(linha)}</small></a></li>`;
    return `<ul class="rol">${CLIENTES.map(c => { const E = EIXO[slug(c)]; return li('#clientes/' + slug(c), sinalDe('', c), c, plural(E.lista.length, 'peça', 'peças') + ' · ' + [...new Set(E.grupos.map(g => g.t.nome))].join(', ')); }).join('')}` +
      (ATEND.size ? li('#clientes/atendidos', 'clientes', 'Clientes atendidos', `${plural(ATEND.size, 'cliente', 'clientes')} · ${plural(EIXO.atendidos.lista.length, 'peça', 'peças')}`) : '') + '</ul>';
  }
  // o currículo: só o que está em ../comum/perfil.js (sem telefone, sem e-mail). Nome de cliente que tem página vira link para ela
  function perfil(P) {
    const liga = n => (EIXO[slug(n)] ? `<a href="#clientes/${slug(n)}" data-ir>${esc(n)}</a>` : esc(n)), h = (id, txt) => `<h3 id="pf-${id}">${txt}</h3>`;
    return `<div class="pf"><div class="pf-a">` +
      `<section class="vidro-e"><p class="pf-cham">${esc(P.chamada)}</p><p>${esc(P.resumo)}</p><p class="pf-links">${P.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.rotulo)}<span class="so-leitor"> (abre em outra aba)</span></a>`).join('')}</p></section>` +
      `<section class="vidro-e" aria-labelledby="pf-exp">${h('exp', 'Experiência')}<ol class="pf-exp">${P.experiencia.map(e => `<li><span class="q">${esc(e.quando)}</span><b>${liga(e.onde)}</b><span class="c">${esc(e.cargo)}</span>${e.texto ? `<p>${esc(e.texto)}</p>` : ''}</li>`).join('')}</ol>` +
      `<p class="pf-nota">${esc(P.anteriores)}</p><p class="pf-nota">${esc(P.outros)}</p></section></div><div class="pf-b">` +
      `<section class="vidro-e" aria-labelledby="pf-esp">${h('esp', 'Especialidades')}<ul class="pf-tags">${P.especialidades.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` +
      `<section class="vidro-e" aria-labelledby="pf-fer">${h('fer', 'Ferramentas')}<dl class="pf-dl">${P.ferramentas.map(f => `<div><dt>${esc(f.grupo)}</dt><dd>${esc(f.itens.join(' · '))}</dd></div>`).join('')}</dl></section>` +
      `<section class="vidro-e" aria-labelledby="pf-for">${h('for', 'Formação')}<ul class="pf-for">${P.formacao.map(f => `<li><b>${esc(f.curso)}</b><span>${esc([f.onde, f.quando].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul></section>` +
      `<section class="vidro-e" aria-labelledby="pf-aut">${h('aut', 'Projetos autorais')}<p class="pf-cham">${P.autorais.nomes.map(liga).join(' · ')}</p><p>${esc(P.autorais.texto)}</p></section></div></div>`;
  }
  function entra(a) {
    const t = TOPICOS[a.cat], L = lugar(a.cat, a.sub), E = a.sub ? EIXO[a.sub] : null;
    Object.assign(st, { ativo: true, cat: a.cat, sub: a.sub || '', fi: a.fi ?? null });   // fi: a peça clicada no carrossel (a trilha devolve a galeria nela)
    let olho = t.nome, nome = L.nome, sub = '', html = '';
    if (t.id === 'logos') {
      const com = t.itens.filter(tem).length;
      olho = 'Tópico'; sub = t.conta + (com ? ` · ${com} com manual de identidade visual para folhear` : '');
      html = `<div class="cartoes marcas">${t.itens.map((p, i) => cartao(a, p, i, [MEU.has(p.cli) ? rotMeu(p) : p.cli, p.a, p.mais.length ? plural(p.mais.length + 1, 'versão', 'versões') : ''])).join('')}</div>`;
    } else if (t.id === 'perfil') {
      nome = PERFIL.nome; sub = `${esc(PERFIL.titulo)}<br>${esc(PERFIL.local)} · Designer desde ${PERFIL.desde}`; html = perfil(PERFIL);
    } else if (t.topico) {   // interno novo: a página do tópico, um bloco por cliente, na ordem das peças (como a tela do tópico na cidade)
      const gs = agrupa(t.itens, p => p.cli).map(g => ({ t: null, top: t, proj: '', cli: g[0].cli, pecas: g })), apps = t.id === 'apps';
      const nCli = gs.filter(g => !MEU.has(g.cli)).length;
      olho = 'Tópico'; nome = t.longo || t.nome;
      sub = `${t.conta} · ${apps ? plural(gs.length, 'projeto', 'projetos') : plural(nCli, 'cliente', 'clientes')}`;
      html = (gs.length > 1 ? indice(gs, `${apps ? 'um projeto' : 'um cliente'} de ${t.nome}`) : '') + grupos(a, gs);
      const k = a.fi ?? (a.i0 || null); if (!a.foco && k != null) a.foco = t.itens[k]?.cli;   // veio da placa pequena de um cliente na parede (ou de um link com a peça): a página abre no bloco dele
    } else if (!E) {
      olho = 'Por cliente'; sub = `${plural(CLIENTES.length, 'cliente com página própria', 'clientes com página própria')}` + (ATEND.size ? ` · ${ATEND.size} em «Clientes atendidos»` : ''); html = clientes(t);
    } else if (a.sub === 'atendidos') {
      olho = 'Clientes'; sub = `${plural(E.grupos.length, 'cliente', 'clientes')} · ${plural(E.lista.length, 'peça', 'peças')}`; html = grupos(a, E.grupos);
    } else {
      const nt = new Set(E.lista.map(p => p.top)).size;
      olho = 'Cliente'; sub = `${plural(E.lista.length, 'peça', 'peças')} em ${plural(nt, 'tópico', 'tópicos')}` + (FIZ[E.nome] ? `<br>${esc(FIZ[E.nome])}` : ''); html = grupos(a, E.grupos);
    }
    $('#folha-selo').innerHTML = Sinais.svg(t.id, 11 + a.cat, { j: 1 });
    $('#folha-mold').dataset.s = 31 + a.cat; $('#folha-mold').innerHTML = '';   // a moldura riscada da placa larga do cabeçalho: molda() risca, depois do layout
    $('#folha-olho').textContent = olho; tit.textContent = nome; $('#folha-sub').innerHTML = sub;
    corpo.innerHTML = html;
    raiz.hidden = false; raiz.inert = false; raiz.setAttribute('aria-label', nome);
    const alvo = a.foco && [...corpo.querySelectorAll('.grupo')].find(g => g.dataset.cli === a.foco);   // veio da marca de uma peça: abre já no cliente dela
    raiz.scrollTop = alvo ? Math.max(0, alvo.offsetTop - 12) : a.y || 0;
    Palavra.move(raiz.scrollTop * M.palavra.rola);
    requestAnimationFrame(() => {
      if (!st.ativo) return;
      molda(); raiz.classList.add('viva');
      const c = a.fi != null && card(a.fi);   // veio do carrossel: o card da peça clicada fica marcado e à vista
      if (c) { c.classList.add('aqui'); const r = c.getBoundingClientRect(); if (r.bottom > innerHeight - 8) raiz.scrollTop += r.top - (innerHeight - r.height) / 2; }
      (c || alvo?.querySelector('a') || tit).focus({ preventScroll: true });
    });
  }
  // interno novo: a moldura riscada à mão do cabeçalho e de cada card é desenhada em px, no tamanho real da placa, depois do layout (esticar o
  // desenho de 100 × 100 da parede deformava o traço: os lados viravam barriga). Quatro lados, riscados duas vezes, cada risco passando do canto
  function risca(w, h, semente, m) {
    const r = Sinais.rng(semente), J = () => (r() - .5) * 2.2; let d = '';
    for (let v = 0; v < 2; v++) for (const [x0, y0, x1, y1] of [[m, m, w - m, m], [w - m, m, w - m, h - m], [w - m, h - m, m, h - m], [m, h - m, m, m]]) {
      const ex = Math.sign(x1 - x0), ey = Math.sign(y1 - y0), q = Math.min(5, m - 2.5), a = 1 + r() * q, b = 1 + r() * q;   // passa do canto, sem sair da placa
      d += `M${(x0 - ex * a + J()).toFixed(1)} ${(y0 - ey * a + J()).toFixed(1)}L${(x1 + ex * b + J()).toFixed(1)} ${(y1 + ey * b + J()).toFixed(1)}`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><path class="tr" d="${d}"/></svg>`;
  }
  function molda() {
    if (!I2 || !st.ativo) return;
    for (const e of raiz.querySelectorAll('.f-mold, .cartao .mold')) {
      const w = e.offsetWidth, h = e.offsetHeight;
      if (w && h) e.innerHTML = risca(Math.round(w), Math.round(h), +e.dataset.s || 1, e.classList.contains('f-mold') ? 12 : 6);
    }
  }
  if (I2 && 'ResizeObserver' in window) new ResizeObserver(() => molda()).observe(raiz);   // a largura dos cards muda com a janela
  function sai() {
    if (!st.ativo) return;
    st.ativo = false; raiz.classList.remove('viva');
    setTimeout(() => { if (!st.ativo) { raiz.hidden = true; corpo.innerHTML = ''; } }, 320);
  }
  const card = i => corpo.querySelector(`.cartao[data-i="${i}"]`);
  // onde a imagem do card i está na tela (a página da peça nasce dela), ou null se o card não está à vista
  function ret(i) {
    const r = card(i)?.querySelector('img').getBoundingClientRect();
    return r && r.width > 4 && r.bottom > 0 && r.top < innerHeight ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  }
  raiz.addEventListener('scroll', () => { if (st.ativo && nivel === 'folha') Palavra.move(raiz.scrollTop * M.palavra.rola); }, { passive: true });
  corpo.addEventListener('click', e => {   // índice: rola até o bloco e põe o foco no primeiro card dele
    const b = e.target.closest('.indice button'), g = b && corpo.querySelectorAll('.grupo')[+b.dataset.g];
    if (!g) return;
    raiz.scrollTo({ top: Math.max(0, g.offsetTop - 12), behavior: RM ? 'instant' : 'smooth' });
    g.querySelector('a')?.focus({ preventScroll: true });
  });
  return { st, entra, sai, ret, rolagem: () => raiz.scrollTop, foca: i => card(i)?.focus() };
})();

// ---------- página da peça: a imagem voa do painel para a placa clara; páginas internas descem na coluna do texto.
// A peça abre por cima da base em que se está (galeria de um tópico ou folha), e «próxima peça» anda na fila desse lugar
const Peca = (() => {
  const raiz = $('#peca'), img = $('#peca-img'), prova = $('#peca .prova'), btLivro = $('#peca-livro');
  let i = 0, livro = null, x0 = 0;   // livro: a peça aberta, se ela tem páginas para folhear; x0: onde a palavra estava quando a peça abriu
  $('#peca-livro .selo').innerHTML = Sinais.svg('livreto', 5, { j: 1 });
  // o simulador é o módulo comum (../comum/livro.js): um <dialog> por cima de tudo, que devolve o foco ao botão ao fechar
  const folheia = () => { if (livro) window.abrirLivro(livro.livro, { titulo: livro.t, origem: btLivro }); };
  btLivro.addEventListener('click', folheia);
  img.addEventListener('click', folheia);
  // carrossel de post: a tira é rolagem nativa com encaixe (arrasto no toque sai de graça). Setas, bolinhas e teclado só mandam rolar;
  // contador e bolinhas leem a rolagem, então acompanham qualquer um dos caminhos
  const trilho = $('#peca-trilho'), pts = $('#car-pts'), aviso = $('#peca-aviso'), setas = [$('#car-ant'), $('#car-seg')];
  let nCar = 0, slide = 0;
  const slidePara = k => trilho.scrollTo({ left: clamp(k, 0, nCar - 1) * trilho.scrollWidth / nCar, behavior: RM ? 'instant' : 'smooth' });   // scrollWidth / n: a largura do slide pode ser fracionária
  function marca() {
    const k = clamp(Math.round(trilho.scrollLeft / (trilho.scrollWidth / nCar || 1)), 0, nCar - 1);
    if (!nCar || k === slide) return;
    if (slide >= 0) aviso.textContent = `Imagem ${k + 1} de ${nCar}`;
    slide = k;
    $('#car-n').textContent = `${k + 1}/${nCar}`;
    [...pts.children].forEach((b, j) => (j === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    setas.forEach((b, j) => b.setAttribute('aria-disabled', j ? k === nCar - 1 : k === 0));
  }
  trilho.addEventListener('scroll', marca, { passive: true });
  setas.forEach((b, j) => b.addEventListener('click', () => slidePara(slide + (j ? 1 : -1))));
  pts.addEventListener('click', e => { const b = e.target.closest('button'); if (b) slidePara([...pts.children].indexOf(b)); });
  function enche(k) {
    const L = lugar(base.cat, base.sub), it = L.lista[k], c = TOPICOS[base.cat], tp = TOPICOS[K[it.top]];   // c: a entrada em que se está (cor e selo); tp: o tópico da peça
    // ponytail: o carrossel é reconhecido pela palavra que gera_img.py põe no formato («Post de Instagram · carrossel de 5»), só nos posts
    // de rede social. Se o rótulo mudar, gravar um campo próprio (car: true) em gera_img.py e ler aqui.
    const car = /carrossel/.test(it.fmt) && it.mais.length ? it.mais : null;
    i = k; S.peca = { i: k, t: it.t, img: it.img };
    while (img.nextSibling) img.nextSibling.remove();
    prova.classList.remove('voa'); prova.classList.toggle('car', !!car);
    nCar = car ? car.length + 1 : 0; slide = -1;
    if (car) {
      trilho.insertAdjacentHTML('beforeend', car.map(m => `<img decoding="async" draggable="false" src="img/${m.img}.webp" alt="${esc(it.t)}: ${esc(m.leg)}">`).join(''));
      pts.innerHTML = car.concat(0).map((_, j) => `<button type="button" aria-label="Imagem ${j + 1} de ${nCar}"><i></i></button>`).join('');
      trilho.tabIndex = 0; trilho.setAttribute('role', 'group'); trilho.setAttribute('aria-roledescription', 'carrossel'); trilho.setAttribute('aria-label', `${it.t}: ${nCar} imagens. Setas passam de imagem.`);
      trilho.scrollLeft = 0; marca();
    } else { pts.innerHTML = ''; for (const a of ['tabindex', 'role', 'aria-roledescription', 'aria-label']) trilho.removeAttribute(a); }
    img.src = `img/${it.img}-g.webp`; img.alt = it.t; img.style.aspectRatio = it.ar;
    // peça em vídeo (motion graphic): o tocador do navegador fica sobre a imagem, que segue servindo de capa e de voo. Sai no while acima, na próxima peça
    if (it.video) img.insertAdjacentHTML('afterend', `<video controls playsinline preload="none" poster="img/${it.img}.webp" aria-label="Vídeo: ${esc(it.t)}"><source src="../comum/video/${it.video}.mp4" type="video/mp4"></video>`);
    const cheia = new Image();                                        // a de 1200 px entra quando chegar
    cheia.src = `img/${it.img}.webp`;
    cheia.decode().then(() => { if (S.peca && S.peca.img === it.img) img.src = cheia.src; }, () => {});
    prova.classList.toggle('larga', it.ar > 1.25); prova.style.setProperty('--ar', it.ar);
    $('#peca-leg').textContent = it.leg || (it.mais.length && !car ? 'capa' : it.fmt);
    $('#peca-selo').innerHTML = Sinais.svg(c.id, 11 + base.cat, { j: 1 });
    $('#peca-olho').textContent = `${L.nome} · ${pad(k + 1)} / ${pad(L.lista.length)}`;
    $('#peca-t').textContent = it.t;
    volta.textContent = ehFolha(base.cat, base.sub) ? 'Voltar à lista' : 'Voltar à galeria';
    const lv = window.abrirLivro && it.livro && window.LIVROS?.[it.livro];
    livro = lv ? it : null;
    $('#peca-livro-p').hidden = !lv; raiz.classList.toggle('com-livro', !!lv);
    if (lv) $('#peca-livro-t').textContent = it.top === 'logos' ? `Manual de identidade visual · folhear ${lv.n} páginas` : `Folhear · ${lv.n} páginas`;
    const fiz = FIZ[it.cli + '/' + it.proj] || FIZ[it.cli];
    // os dois eixos: no tópico (e em Logomarcas) o cliente é link para a página dele; na página do cliente, o tópico é link para a galeria, já nesta peça
    const liga = (href, txt, extra) => `<a href="${href}" data-ir${extra}>${esc(txt)}</a>`, noCli = base.sub && base.sub !== PG;   // na página do tópico (PG) a peça se comporta como na galeria dele
    const linhas = [[MEU.has(it.cli) ? rotMeu(it) : 'Cliente', it.cli, noCli || !hrefCli(it) ? '' : liga(hrefCli(it), it.cli, ` data-foco="${esc(it.cli)}"`)], ['Projeto', it.proj],
      ...(tp ? [['Tópico', noCli ? tp.longo || tp.nome : '', liga('#' + tp.id, tp.longo || tp.nome, tp.topico ? ` data-i0="${tp.itens.indexOf(it)}" data-foco="${esc(it.cli)}"` : '')]] : []),   // peça sem tópico (AGECEF, FC Arquitetura): só mora em «Clientes atendidos»
      ['Ano', it.a], ['Formato', it.fmt]].filter(l => l[1]);
    $('#peca-ficha').innerHTML = linhas.map(([a, b, link]) => `<div><dt>${a}</dt><dd>${link || esc(b)}</dd></div>`).join('') + (fiz ? '' : '<div><dt>O que o Beto fez</dt><dd class="falta">a descrever</dd></div>');
    $('#peca-txt').innerHTML = (fiz ? esc(fiz) : '') + (it.cli === 'Notecar' ? ` <a href="${CASO.Notecar}" target="_blank" rel="noopener">Ver o case completo do Notecar</a>` : '');
    $('#peca-txt').hidden = !fiz && it.cli !== 'Notecar';
    $('#peca-dentro').innerHTML = it.mais.length && !car   // as imagens do carrossel já estão na tira; «por dentro» é das peças de várias páginas
      ? `<p class="nota" aria-hidden="true">${it.top === 'logos' ? 'outras versões' : 'por dentro'}</p>` + it.mais.map(m => `<figure style="--ar:${m.ar}"><img loading="lazy" decoding="async" src="img/${m.img}.webp" alt="${esc(it.t)}: ${esc(m.leg)}" style="aspect-ratio:${m.ar}"><figcaption>${esc(m.leg)}</figcaption></figure>`).join('')
      : '';
  }
  function voa(de, volta) {
    prova.classList.add('voa');   // no carrossel, a tira deixa de cortar enquanto a capa voa (e volta ao primeiro slide); enche() e o fim do voo tiram a classe
    const para = img.getBoundingClientRect();
    if (!para.width) return prova.classList.remove('voa');
    const kf = [{ transform: `translate(${de.x - para.left}px,${de.y - para.top}px) scale(${de.w / para.width})` }, { transform: 'none' }];
    const a = img.animate(volta ? kf.reverse() : kf, { duration: volta ? 420 : 640, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
    if (!volta) a.finished.then(() => prova.classList.remove('voa'), () => {});
  }
  const volta = $('#peca-volta'), fundos = [$('#galeria'), $('#folha')];
  function abre(k, push = true) {
    if (!base || nivel === 'peca' || !lugar(base.cat, base.sub).lista[k]) return;
    const de = nivel === 'galeria' ? Gal.retImagem(k) : Folha.ret(k);   // de onde a imagem voa: do painel da galeria ou do card da folha
    enche(k);
    nivel = S.nivel = el.body.dataset.nivel = 'peca';
    if (push) empurra({ n: 'peca', cat: base.cat, sub: base.sub, i: k });
    trilha();
    raiz.hidden = false; raiz.scrollTop = 0; x0 = Palavra.st.x;
    for (const f of fundos) f.inert = true;
    requestAnimationFrame(() => { raiz.classList.add('aberta'); if (!RM && de) voa(de, false); volta.focus({ preventScroll: true }); });
  }
  // direto: sem o voo de volta (a base vai mudar, ou o voltar do navegador pulou níveis)
  function fecha(direto) {
    if (nivel !== 'peca') return;
    const gal = !ehFolha(base.cat, base.sub);
    nivel = S.nivel = el.body.dataset.nivel = gal ? 'galeria' : 'folha'; S.peca = null;
    for (const f of fundos) f.inert = false;
    trilha(); Palavra.move(x0);
    if (gal) Gal.centra(i); else if (!direto) Folha.foca(i);   // na folha, o foco volta ao card da peça em que se estava (e a página rola até ele)
    if (!RM && !direto && gal && raiz.scrollTop < 40) voa(Gal.retImagem(i), true);
    raiz.classList.remove('aberta');
    setTimeout(() => { if (nivel !== 'peca') { raiz.hidden = true; img.getAnimations().forEach(a => a.cancel()); } }, direto ? 0 : 440);
  }
  raiz.addEventListener('scroll', () => { if (nivel === 'peca') Palavra.move(x0 + raiz.scrollTop * M.palavra.rola); }, { passive: true });
  volta.addEventListener('click', () => sobe(1));
  // passa de peça dentro da fila do lugar (tópico, cliente, marcas), para a frente ou para trás (dá a volta nas pontas, como a galeria). Botões e setas do teclado
  function passa(d) {
    if (nivel !== 'peca') return;
    const fila = lugar(base.cat, base.sub).lista, n = fila.length, k = (i + d + n) % n;
    if (n < 2) return;
    raiz.classList.add('troca'); img.getAnimations().forEach(a => a.cancel());
    enche(k); raiz.scrollTop = 0; trilha();
    const a = { ...history.state, i: k };
    history.replaceState(a, '', endereco(a));
    aviso.textContent = `Peça ${k + 1} de ${n}: ${fila[k].t}`;
    const f = document.activeElement;   // o foco não pode ficar num botão que sumiu com a peça anterior (Folhear, bolinha do carrossel)
    if (!f || f === el.body || f.closest('[hidden]')) volta.focus({ preventScroll: true });
    requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('troca')));
  }
  $('#peca-prox').addEventListener('click', () => passa(1));
  $('#peca-ant').addEventListener('click', () => passa(-1));
  return { abre, fecha, passa, slide: d => slidePara(slide + d) };
})();

addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (nivel !== 'parede') sobe(1); else { fechaMenu(); fechaTodas(); }   // dentro, Esc recua um passo (como o voltar do navegador)
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey) return;   // atalho do navegador (Alt+← é «voltar»): não é nosso
  if (nivel === 'peca') {
    // ← → passam de peça, como no Instagram do computador; com o foco dentro do carrossel, passam de imagem. Não disputam com o livro
    // (o <dialog> dele segura o teclado) nem com campo de texto
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || e.shiftKey || e.repeat || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    if (e.target.closest?.('.prova.car')) Peca.slide(d); else Peca.passa(d);
    return;
  }
  if (nivel !== 'galeria') return;
  if (e.key === 'ArrowRight') Gal.passoPara(1);
  else if (e.key === 'ArrowLeft') Gal.passoPara(-1);
  else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button, a')) Gal.abrePeca();
  else return;
  e.preventDefault();
});

// ---------- laço único. O trabalho só acontece quando algo mudou.
let tAnt = 0;
function laco(t) {
  requestAnimationFrame(laco);
  lenis?.raf(t);
  const dt = clamp((t - tAnt) / 1000, .001, .05); tAnt = t;
  while (pend.length && pend[0][0] <= t) pend.shift()[1].troca?.();
  if (agenda.length) { let k = 0; for (const it of agenda) { if (it[0] <= t) it[1](it[2], it[3]); else agenda[k++] = it; } agenda.length = k; }
  if (nivel === 'parede') {
    const y = scrollY;                 // uma leitura por quadro: cada leitura de scrollY obriga o navegador a fechar estilo e layout
    if (rolado) { rolado = false; aoRolar(y); }
    poses(dt, y, t);
    encaixa(t);
  }
  fisica(dt);
  zoom(dt);
  Gal.quadro(dt);
}

// ---------- partida
el.dicaA.innerHTML = '<span>role a parede</span>';
el.dicaB.innerHTML = `<span>continue para entrar em <b>${TOPICOS[ULT].nome}</b></span>`;
addEventListener('scroll', () => { rolado = true; ultimoScroll = performance.now(); }, { passive: true });
scrollTo(0, 0);
monta(); trilha();
S.monta = monta;
let larguraAnt = G.vw;
addEventListener('resize', () => {
  if (el.html.clientWidth === larguraAnt && TOQUE) { G.vh = innerHeight; Gal.medir(); return; }   // barra de endereço do celular entrando e saindo
  larguraAnt = el.html.clientWidth;
  if (nivel === 'parede') { monta(); chegada(); } else { const y = scrollY; monta(); scrollTo(0, Math.min(y, G.yFim)); Gal.medir(); }
  Palavra.monta();
});
if (M.glifos) document.fonts?.load('66px "Linear A"', String.fromCodePoint(GLIFOS[0])).then(() => el.placas.classList.add('glifos'), () => {});   // ver .gl em estilo.css
// o nome só é fatiado com as fontes na mão (sem isso sairia em Georgia); a abertura parte de lá. Se a fonte falhar, segue com a reserva
const comFontes = () => { fontes = true; pintaNome(); };
(document.fonts ? Promise.all([document.fonts.load('800 100px Bitter'), document.fonts.load('400 30px Solitreo')]) : Promise.resolve()).then(comFontes, comFontes);
if (!RM && window.Lenis) lenis = new Lenis({ lerp: .11, smoothWheel: true });
requestAnimationFrame(laco);

// link direto: #editorial abre a galeria e #editorial/3 a peça; #clientes/senado-federal, #clientes/atendidos, #logos e #perfil abrem a folha
const a0 = deHash(hash0);
if (a0) {
  Object.assign(Z, { cat: a0.cat, sub: a0.sub, i0: a0.i || 0, origem: origemDe(a0.cat), t: 1, alvo: 1, sujo: true });
  pintaPortal(a0.cat); medeOrigem();
  if (a0.n === 'peca') setTimeout(() => Peca.abre(a0.i), 60);
}
})();
