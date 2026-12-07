/* Conteúdo e páginas da v5: tópicos, clientes, peças, perfil, menu e rotas.
   Script clássico (sem módulo): roda antes de mundo.js e funciona mesmo se o 3D não abrir.
   A peça está sempre nos dois eixos (Beto, 06/12/2026): no TÓPICO, marcada com projeto e cliente; no CLIENTE, separada por tópico/projeto.
   Rotas:  #t/<tópico>            a tela do tópico: um bloco por cliente; quem não tem link próprio vai junto no bloco «Clientes atendidos»
           #t/<tópico>/<bloco>    a mesma tela, pousada naquele bloco
           #c                     Clientes: quem tem página própria, mais «Clientes atendidos»
           #c/<cliente>           a tela do cliente: as peças dele separadas por tópico/projeto (#c/<cliente>/<seção> pousa na seção)
           #c/atendidos           quem tem menos de 5 peças, agrupado por cliente (#c/atendidos/<cliente> pousa no cliente)
           #p/<imagem da peça>    a peça, aberta do eixo cliente: Voltar, anterior/próxima e as setas ficam no cliente
           #p/<imagem>/t          a mesma peça, aberta da tela do tópico: ficam no tópico inteiro
           #perfil                o Beto: o currículo de ../comum/perfil.js
           #caso/notecar */
window.Conteudo = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\+/g, 'mais').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // cor = a mancha de marcador do tópico; tinta = o símbolo desenhado sobre ela (contraste medido em verificar.py).
  // linha = a cor do traço fino sobre o papel quando a do tópico não tem contraste para isso (lima, amarelo): vale a tinta escura.
  // A ordem é a do menu e não pode mudar no meio: o lugar de cada bairro na cidade sai do índice (mundo.js). Lugar novo entra no fim.
  // g = entra no grupo «Tópicos» do menu. Os outros são entradas de primeiro nível: Logomarcas, Clientes e (fora desta lista) Perfil
  const TOP = [
    { id: 'apps', nome: 'Apps e digital', cor: '#052c56', tinta: '#f7f5ef', g: 1 },
    { id: 'editorial', nome: 'Editorial e diagramação', cor: '#a21d03', tinta: '#f7f5ef', g: 1 },
    { id: 'redes', nome: 'Redes sociais', cor: '#ff781f', tinta: '#001427', g: 1 },
    { id: 'esportivo', nome: 'Marketing esportivo', cor: '#27cfce', tinta: '#001427', g: 1 },
    { id: 'identidade', nome: 'Identidade visual', cor: '#750600', tinta: '#ffefc3', g: 1 },
    { id: 'logos', nome: 'Logomarcas', cor: '#b8fe15', tinta: '#001427', linha: '#001427' },
    { id: 'clientes', nome: 'Clientes', cor: '#ffd23a', tinta: '#001427', linha: '#001427', hash: '#c' },   // não é tópico (07/12/2026): é o lugar do eixo CLIENTE. Nenhuma peça tem top «clientes»
  ];
  const EU = { id: 'caneta', nome: 'Perfil', cor: '#001427', tinta: '#ffefc3', hash: '#perfil' };   // o lugar do Beto: o totem de abertura (mundo.js) é a porta
  const GRUPO = 'Clientes atendidos';                    // o mesmo nome de ../comum/regras.py (NOME_DO_GRUPO)
  // sinais de cliente que a b-placas não tem (mesmo espírito: hieróglifo simples, nunca logo)
  Object.assign(Sinais.D, {
    clientes: 'c 36 33 11|a 36 80 25 207 333|c 68 41 8|a 68 80 17 216 324',           // sinal do tópico «Clientes atendidos»: o mesmo desenho da b-placas
    prancheta: 'p 26 18 74 18 74 88 26 88|p 40 11 60 11 60 24 40 24|l 36 42 64 42|l 36 56 64 56|l 36 70 54 70',
    velha: 'l 38 15 38 85|l 62 15 62 85|l 15 38 85 38|l 15 62 85 62|c 26 26 7|l 44 44 56 56|l 56 44 44 56|c 74 74 7',
    ciclo: 'a 50 50 31 30 320|l 70 18 75 37 57 35|d 50 50',
    presente: 'p 20 42 80 42 80 87 20 87|p 14 28 86 28 86 42 14 42|l 50 28 50 87|q 50 28 33 6 27 22|q 50 28 67 6 73 22',
    caneta: 'p 68 12 88 32 40 80 20 60|l 20 60 12 88 40 80|l 56 24 76 44|d 17 83',     // o sinal do totem de abertura: a caneta que desenha a cidade
    // só para a marca-d'água das páginas internas: o anel do carimbo, a rosa dos ventos e o traço solto da caneta
    anel: 'c 50 50 46|c 50 50 31',
    rosa: 'c 50 54 27|l 50 12 50 96|l 8 54 92 54|l 33 37 67 71|l 67 37 33 71|p 50 12 56 48 50 54 44 48|d 50 54',
    rubrica: 'q 4 56 20 30 38 56|q 38 56 54 80 68 52|q 68 52 80 34 97 47',
  });
  // sinal de cada cliente (chave "tópico/cliente" vence "cliente"): os mesmos da b-placas, para os dois conceitos falarem a mesma língua
  const SINAL = {
    'Artplan': 'livreto', 'editorial/Senado Federal': 'jornal', 'redes/Senado Federal': 'balaoestrela', 'Eletrobras': 'torre', 'FNP': 'cidade',
    'Agnelo Pacheco': 'pilha', 'AGECEF': 'cerquilha', 'Duoo Forneria': 'garfo', 'Dudu Ricci': 'camiseta', '+Qpalavras': 'flamula',
    'FC Arquitetura': 'planta', 'Bruno e Leandro': 'disco', 'Pedro, Paulo e Matheus': 'notas', 'MEB': 'podio', 'Carrasco Games': 'halter',
    'AlvSports': 'raquete', 'Iate Clube de Brasília': 'medalha', 'Notecar': 'velocimetro', 'MediQia': 'capsula',
    'CoachOS': 'prancheta', 'OXO': 'velha', 'TPM': 'ciclo', 'Gift': 'presente', 'Camila Siqueira': 'livreto',
    // clientes de 07/12/2026: sinais já desenhados (os de enfeite da b-placas), escolhidos aqui. Falta alinhar com a b-placas
    'Câmara dos Deputados': 'arcos', 'Bichos em Revista': 'peixe', 'D.O.T.S. Gráfica Digital': 'pontilhado', 'Enjoy Hair Make Up': 'pente', 'Gira Sol': 'sol',
    'JL Rodrigues & Consultores Associados': 'colchete', 'Porão do Rock': 'antena', 'Revista Questão': 'olho', 'Sinduscon-DF': 'casa', 'Taty Joalheiros': 'elo',
  };
  // o que o Beto fez (chave "cliente/projeto" vence "cliente"). Textos já conferidos na b-placas; nada inventado aqui
  const FIZ = {
    'Artplan/CCBB': 'Diagramação dos livretos mensais de programação do CCBB (Rio, São Paulo e Brasília). Trabalho da ONIS para a Artplan.',
    'Artplan/Porto de Galinhas': 'Adaptação dos anúncios de turismo para cada país e idioma. Trabalho da ONIS para a Artplan.',
    'Senado Federal/Jornal do Senado': 'Diagramação do Jornal do Senado.',
    'Senado Federal/Jovem Senador': 'Posts de Instagram, stories animados e peças do programa Jovem Senador.',
    'Câmara dos Deputados/Bosque dos Constituintes': 'Apresentação interativa do Bosque dos Constituintes, feita na Câmara em 2010: telas e animação da marca.',
    'Eletrobras': 'Diagramação do Relatório Anual e do livro de 40 anos da Eletronorte, mais banners. Cliente da ONIS.',
    'FNP': 'Revista, livro e boletins informativos da Frente Nacional de Prefeitos.',
    'Agnelo Pacheco': 'Diagramação de publicações para a agência Agnelo Pacheco.',
    'AGECEF': 'Peças digitais e impressas. Cliente da ONIS.',
    'Duoo Forneria': 'Logo, mídias sociais, cardápio, panfleto, site e peças gráficas. Cliente da ONIS.',
    'FC Arquitetura': 'Esboços de página do site. Cliente da ONIS.',
    'Carrasco Games': 'Projeto de patrocínio do Carrasco Games, evento de crossfit criado pela ONIS.',
    'Notecar': 'Projeto autoral: ideia, conceito, UX, UI, design e testes.',
    'MediQia': 'Projeto autoral: ideia, conceito, UX, UI e design.',
    'OXO': 'Projeto autoral: ideia, conceito, UX, UI e design.',
    'Gift': 'UX e UI do aplicativo: navegação, interação e design das telas, para deixar o uso mais intuitivo. A ideia do produto é do cliente.',
    'Onis Publicidade': 'Marca própria: a ONIS é a agência do Beto.',
    'ALV': 'Marca própria. As letras foram desenhadas; não vêm de fonte pronta.',
  };
  const SEM_TELA = ['CoachOS', 'OXO', 'TPM', 'Gift'];     // apps sem tela escolhida ainda: o ponto existe, a peça não se inventa
  const CASO = { Notecar: '../caso/notecar/index.html' };  // case pronto (segue caso/MODELO.md)

  const PECAS = window.PECAS || [], AT = new Set(window.ATENDIDOS || []);
  // o que é do Beto (07/12/2026): Onis e ALV são empresas dele; Notecar, MediQia e OxO, projetos autorais. Não são clientes: ficam fora do eixo cliente
  const MEU = new Set(window.DO_BETO || []), rotMeu = p => p.top === 'logos' ? 'Marca própria' : 'Projeto autoral';
  PECAS.forEach((p, i) => { p.i = i; });
  const conta = n => `${n} ${n > 1 ? 'peças' : 'peça'}`;
  const sinalDe = (nome, top) => SINAL[`${top}/${nome}`] || SINAL[nome] || 'pilha';
  /* eixo TÓPICO: os blocos da tela de cada tópico. Cliente com link próprio tem bloco e totem; os de «Clientes atendidos» vão juntos num bloco só,
     cada peça marcada com o cliente. Em Apps os blocos são projetos (autorais, mais o Gift, que é de cliente): ficam um por um, inclusive os que ainda não têm tela */
  for (const t of TOP) {
    t.hash = t.hash || `#t/${t.id}`;
    t.clientes = [];
    const cli = (nome, grupo) => t.clientes.find(c => c.nome === nome) || (t.clientes.push({ nome, grupo, slug: grupo ? 'atendidos' : slug(nome), pecas: [], sinal: grupo ? 'clientes' : sinalDe(nome, t.id) }), t.clientes.at(-1));
    if (t.id === 'apps') ['Notecar', 'MediQia', ...SEM_TELA].forEach(n => cli(n));    // os apps vêm primeiro; sites depois
    for (const p of PECAS) if (p.top === t.id) { const g = t.id !== 'apps' && AT.has(p.cli); cli(g ? GRUPO : p.cli, g).pecas.push(p); }
    t.clientes.sort((a, b) => !!a.grupo - !!b.grupo);                                    // «Clientes atendidos» fecha a tela
    t.pecas = t.clientes.flatMap(c => c.pecas);                                           // na ordem da tela: é por ela que anterior/próxima andam
    if (t.id === 'logos') t.pecas.sort((a, b) => a.i - b.i);                              // Logomarcas é uma parede só, sem bloco por cliente: fica a ordem do índice
    for (const c of t.clientes) {
      c.projetos = [...new Set(c.pecas.map(p => p.proj).filter(Boolean))];
      const meu = MEU.has(c.nome), proprio = c.pecas.length && !c.grupo && !AT.has(c.nome) && !meu;   // o que é do Beto não tem lugar no eixo cliente: o cabeçalho não leva a lugar nenhum
      c.href = c.grupo ? '#c/atendidos' : proprio ? `#c/${c.slug}/${t.id}` : c.pecas.length && !meu ? `#c/atendidos/${c.slug}` : '';   // para onde o cabeçalho do bloco leva: o lugar do cliente
      c.totem = c.grupo || (meu && t.id === 'logos') ? '' : proprio ? c.href : `#t/${t.id}/${c.slug}`;                // o totem dele na cidade. Sem link próprio (Apps): pousa no bloco dele, na tela do tópico
    }
  }
  /* eixo CLIENTE: todo cliente com peça, e as peças dele separadas por tópico e projeto (uma seção para cada par) */
  // SEM = peças sem tópico (Beto, 07/12/2026: AGECEF e FC Arquitetura não são rede social; ficam só em «Clientes atendidos»). Chave `top: 'fora'` no dados.js.
  // ponytail: só funciona para cliente sem página própria; se um cliente com página ganhar peça sem tópico, paginaCliente precisa de um cabeçalho para a seção
  const CLI = [], SEM = { id: 'fora', nome: '', hash: '', pecas: PECAS.filter(p => p.top === 'fora') };
  for (const t of [...TOP, SEM]) for (const p of t.pecas) {
    if (MEU.has(p.cli)) continue;
    const c = CLI.find(x => x.nome === p.cli) || (CLI.push({ nome: p.cli, slug: slug(p.cli), sinal: sinalDe(p.cli, t.id), at: AT.has(p.cli), secoes: [] }), CLI.at(-1));
    let sc = c.secoes.find(x => x.t === t && x.proj === p.proj);
    if (!sc) c.secoes.push(sc = { t, proj: p.proj, id: c.secoes.some(x => x.t === t) ? `${t.id}-${slug(p.proj) || c.secoes.length}` : t.id, pecas: [] });
    sc.pecas.push(p);
  }
  for (const c of CLI) c.pecas = c.secoes.flatMap(x => x.pecas);
  const PROPRIOS = CLI.filter(c => !c.at).sort((a, b) => b.pecas.length - a.pecas.length || a.nome.localeCompare(b.nome, 'pt'));   // quem tem página própria: os de mais peça primeiro
  const ATEND = [...AT].map(n => CLI.find(c => c.nome === n)).filter(Boolean), pecasAt = ATEND.flatMap(c => c.pecas);             // «Clientes atendidos», na ordem de window.ATENDIDOS
  // os pontos escondidos no emaranhado: um por lugar (tópico, Clientes), um por cliente com bloco próprio dentro do tópico, e «Clientes atendidos»
  const PONTOS = [];
  TOP.forEach((t, i) => {
    const lugar = t.hash === '#c';
    PONTOS.push({ tipo: 'topico', top: i, nome: t.nome, sinal: t.id, hash: t.hash, rot: lugar ? 'Abrir Clientes: a lista de clientes' : '',
      etq: lugar ? `Por cliente · ${CLI.length} clientes` : t.pecas.length ? `Tópico · ${conta(t.pecas.length)}` : 'Tópico · em breve' });
    for (const c of t.clientes) if (c.totem) PONTOS.push({ tipo: 'cliente', top: i, nome: c.nome, etq: c.projetos.length ? `${t.nome} · ${c.projetos.join(' e ')}` : t.nome, sinal: c.sinal, hash: c.totem });
    if (lugar) PONTOS.push({ tipo: 'cliente', top: i, nome: GRUPO, etq: `Clientes · ${ATEND.length} nomes`, sinal: 'pilha', hash: '#c/atendidos', rot: `Abrir ${GRUPO}` });
  });

  /* ---------- desenho à mão em SVG (páginas): selo do tópico, sinal do cliente, moldura da peça ---------- */
  const selo = (t, k = 0, tag = 'span') => `<${tag} class="selo" style="--cor:${t.cor};--tinta-s:${t.tinta}" aria-hidden="true">${Sinais.svg(t.id, 11 + k, { j: 1.2 })}</${tag}>`;
  function moldura(semente) {          // quatro lados riscados duas vezes; cada risco passa do canto, como na cidade
    const r = Sinais.rng(semente * 7919 + 13), J = k => (r() - .5) * k; let d = '';
    for (let v = 0; v < 2; v++) for (const [x0, y0, x1, y1] of [[0, 0, 100, 0], [100, 0, 100, 100], [100, 100, 0, 100], [0, 100, 0, 0]]) {
      const ex = (x1 - x0) / 100, ey = (y1 - y0) / 100, a = 1.5 + r() * 5, b = 1.5 + r() * 5;
      d += `M${(x0 - ex * a + J(1.6)).toFixed(1)} ${(y0 - ey * a + J(1.6)).toFixed(1)}L${(x1 + ex * b + J(1.6)).toFixed(1)} ${(y1 + ey * b + J(1.6)).toFixed(1)}`;
    }
    return `<svg class="mold" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const dim = (ar, lado) => ar >= 1 ? [lado, Math.round(lado / ar)] : [Math.round(lado * ar), lado];
  const giro = i => (((i * 37) % 9) - 4) * .22;
  const sinal = (nome, semente) => `<span class="sinal" aria-hidden="true">${Sinais.svg(nome, semente, { j: 1.4, duplo: true })}</span>`;

  /* ---------- marca-d'água das páginas internas (Beto, 06/12/2026: «está sempre um bege muito chapado»). Detalhe pequeno, no idioma da cidade,
     e um por tipo de página, para dizer onde se está:  tópico = fragmento do mapa, com a quadra dele riscada · Clientes = rosa dos ventos ·
     cliente = carimbo com o nome · «Clientes atendidos» = folha de carimbos · peça = planta de situação (o lote dela no conjunto) ·
     perfil = o ano em que tudo começa. Mais o número do lote em cada bloco (.lt). Fica atrás do conteúdo, não recebe clique e é aria-hidden;
     o contraste do texto com ela por baixo e a imagem sem véu são medidos em verificar.py ---------- */
  const risco = (r, x0, y0, x1, y1, e = 3) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, a = r() * e, b = r() * e, J = () => (r() - .5) * 1.1;
    return `M${(x0 - ux * a + J()).toFixed(1)} ${(y0 - uy * a + J()).toFixed(1)}L${(x1 + ux * b + J()).toFixed(1)} ${(y1 + uy * b + J()).toFixed(1)}`; };   // um traço que passa do canto, como na cidade
  const quadra = (r, x, y, w, h, e) => risco(r, x, y, x + w, y, e) + risco(r, x + w, y, x + w, y + h, e) + risco(r, x + w, y + h, x, y + h, e) + risco(r, x, y + h, x, y, e);
  const hachura = (r, x, y, w, h, passo) => { let d = ''; for (let k = passo; k < w + h; k += passo) d += risco(r, x + Math.max(0, k - h), y + Math.min(k, h), x + Math.min(k, w), y + Math.max(0, k - w), 0); return d; };
  const tr = (d, cor) => `<path class="ag-t${cor ? ' cor' : ''}" d="${d}"/>`;
  function mapa(k) {                   // 4 x 3 quadras de tamanho desigual, umas loteadas; a de número k vem hachurada na cor do tópico
    const r = Sinais.rng(k * 131 + 7), X = [0], Y = [0]; let d = '', dk = '';
    for (let i = 0; i < 4; i++) X.push(X[i] + 44 + r() * 24); for (let j = 0; j < 3; j++) Y.push(Y[j] + 34 + r() * 18);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = X[i], y = Y[j], w = X[i + 1] - x - 8, h = Y[j + 1] - y - 8;
      if (j * 4 + i === (k * 5 + 1) % 12) dk = quadra(r, x, y, w, h, 2) + hachura(r, x, y, w, h, 5.5);
      else { d += quadra(r, x, y, w, h, 5); const q = .3 + r() * .4; if (r() < .5) d += r() < .5 ? risco(r, x + w * q, y, x + w * q, y + h, 0) : risco(r, x, y + h * q, x + w, y + h * q, 0); } }
    return `<svg viewBox="-7 -7 ${(X[4] + 6).toFixed(0)} ${(Y[3] + 6).toFixed(0)}">${tr(d)}${tr(dk, 1)}</svg>`;
  }
  let arcos = 0;
  function carimbo(texto, sin, semente) {   // anel riscado à mão, o texto em volta, o sinal no meio
    const id = `ag-arco-${arcos++}`; let t = `${texto} · `.toUpperCase(); while (t.length < 30) t += t;
    return `<svg viewBox="0 0 100 100">${Sinais.svg('anel', semente, { j: .8 })}<path id="${id}" d="M14 50A36 36 0 1 1 14 50.01" fill="none"/>` +
      `<text class="ag-x"><textPath href="#${id}" textLength="222" lengthAdjust="spacing">${esc(t)}</textPath></text>${Sinais.svg(sin, semente + 3, { j: 1 }).replace('<svg ', '<svg x="33" y="33" width="34" height="34" ')}</svg>`;
  }
  function planta(n, k, semente) {     // os n lotes do conjunto em fileiras; o da peça aberta, hachurado
    const cols = Math.min(n, Math.max(4, Math.ceil(Math.sqrt(n * 2.4)))), rows = Math.ceil(n / cols), r = Sinais.rng(semente + 3), w = cols * 15 + 3, h = rows * 12 + 3; let d = '', dk = '';
    for (let i = 0; i < n; i++) { const x = (i % cols) * 15, y = Math.floor(i / cols) * 12; if (i === k) dk = quadra(r, x, y, 12, 9, 1.5) + hachura(r, x, y, 12, 9, 3); else d += quadra(r, x, y, 12, 9, 1.5); }
    return `<svg viewBox="-3 -3 ${w} ${h}" width="${w}" height="${h}">${tr(d)}${tr(dk, 1)}</svg>`;
  }
  const doisDig = k => String(k).padStart(2, '0');
  function agua(tipo, o) {
    const n = t => `<span class="ag-n">${esc(t)}</span>`;
    const m = tipo === 'topico' ? mapa(TOP.indexOf(o)) + n(`Quadra ${doisDig(TOP.indexOf(o) + 1)}`)
      : tipo === 'clientes' ? Sinais.svg('rosa', 5, { j: .9 }).replace('</svg>', '<text class="ag-x" x="50" y="8" text-anchor="middle">N</text></svg>') + n(`${CLI.length} clientes`)
      : tipo === 'cliente' ? carimbo(`${o.nome} · cliente`, o.sinal, o.slug.length * 17 + 1)
      : tipo === 'atendidos' ? carimbo(GRUPO, 'clientes', 11) + carimbo(`${ATEND.length} clientes · ${conta(pecasAt.length)}`, 'pilha', 23) + carimbo('Beto Alvim · designer desde 1994', 'caneta', 37)
      : tipo === 'peca' ? planta(o.n, o.k, o.i) + n(`Lote ${o.k + 1} de ${o.n}`)
      : `<span class="ag-ano">${esc(o.desde)}</span>${Sinais.svg('rubrica', 9, { j: 1 }).replace('0 0 100 100', '0 24 100 52')}` + n(o.local);
    return `<div class="agua" aria-hidden="true"><div class="ag ag-${tipo}">${m}</div></div>`;
  }
  // toda página interna: a folha (marca-d'água atrás), a barra de voltar e o corpo. cor = a do tópico, quando a página é de um só
  const folha = (tipo, o, cor, bar, html) => `<div class="folha"${cor ? ` style="--cor-t:${cor}"` : ''}>${agua(tipo, o)}${bar}${html}</div>`;
  const cab = (icone, etq, h1) => `<div class="cab">${icone}<div><p class="etq">${etq}</p><h1>${esc(h1)}</h1></div></div>`;

  /* ---------- páginas ---------- */
  const painel = $('#painel'), caso = $('#caso'), aviso = $('#aviso');
  const barra = (volta, rotulo) => `<div class="barra"><a class="pill" href="${volta}" data-voltar>← ${rotulo}</a><a class="pill" href="#" data-mundo>Voltar à cidade</a></div>`;
  // de onde a pessoa chegou a uma tela do eixo cliente: da cidade (pelo totem) volta para a cidade; de um tópico, para ele; senão, para o pai
  const volta = (veio, pai = '#c', rot = 'Clientes') => { const t = veio && TOP.find(x => x.hash !== '#c' && x.hash === veio.replace(/^(#t\/[^/]+).*/, '$1'));
    return veio === '' ? barra('#', 'Cidade') : t ? barra(t.hash, esc(t.nome)) : barra(pai, rot); };
  const fizDe = (nome, projs) => projs.map(pr => FIZ[`${nome}/${pr}`]).filter(Boolean).join(' ') || FIZ[nome] || '';
  // suf diz de onde a peça é aberta: '/t' = da tela do tópico (anterior e próxima andam pelo tópico inteiro); '' = do eixo cliente (andam só por ele)
  // de = a marca da peça no cartão: «projeto · cliente» na tela do tópico; «tópico · projeto» em «Clientes atendidos»
  function cartao(p, suf, de) {
    const [w, h] = dim(p.ar, 640), n = p.mais.length, L = p.top === 'logos' && p.livro && window.LIVROS && window.LIVROS[p.livro];
    return `<a class="pc" href="#p/${p.img}${suf}"><span class="qd" style="--r:${giro(p.i)}deg"><img src="img/${p.img}-g.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">${moldura(p.i)}</span>` +
      `<span class="leg">${esc(p.t)}${de ? `<small class="de">${esc(de)}</small>` : ''}<small>${esc([p.fmt, p.a].filter(Boolean).join(' · '))}${n ? ` · ${n + 1} imagens` : ''}</small>` +
      (L ? `<small class="man">${Sinais.svg('livreto', 7, { j: 1 })}Manual de identidade visual · ${L.n} páginas</small>` : '') + `</span></a>`;   // a marca tem manual: fica dito no cartão
  }
  const deTopico = p => [p.proj, MEU.has(p.cli) ? '' : p.cli].filter(Boolean).join(' · '), deCliente = p => [(TOP.find(t => t.id === p.top) || SEM).nome, p.proj].filter(Boolean).join(' · ');
  // um bloco com cabeçalho e grade: um cliente (na tela do tópico e em «Clientes atendidos») ou um tópico/projeto (na tela do cliente).
  // k = o número do lote, em marca-d'água. href = para onde o cabeçalho leva (o outro eixo)
  function bloco({ id, k, icone, nome, sub, href, ver, fiz, casos = [], pecas, suf, de, cor, vazio }) {
    const titulo = `${icone}<h2>${esc(nome)}<small>${sub}</small></h2>`;
    return `<section class="cli" id="${id}"${cor ? ` style="--cor-t:${cor}"` : ''}><span class="lt" aria-hidden="true">${doisDig(k)}</span>` +
      `<header>${href ? `<a class="vercli" href="${href}">${titulo}<span class="ver">${ver} →</span></a>` : titulo}</header>` +
      (fiz ? `<p class="fiz">${esc(fiz)}</p>` : '') +
      casos.map(n => `<p style="margin:14px 0 0"><a class="pill" href="#caso/${slug(n)}">Ver o case completo do ${esc(n)} →</a></p>`).join('') +
      (pecas.length ? `<div class="grade">${pecas.map(p => cartao(p, suf, de && de(p))).join('')}</div>` : `<p class="breve">${vazio}</p>`) + `</section>`;
  }
  const casosDe = (nome, pecas) => Object.keys(CASO).filter(n => n === nome || pecas.some(p => p.cli === n));
  // tela do tópico: um bloco por cliente, e cada peça marcada com projeto e cliente. Logomarcas é uma parede só: cada marca é uma peça
  function paginaTopico(t) {
    const n = t.pecas.length, com = t.clientes.filter(x => x.pecas.length), nCli = new Set(t.pecas.filter(p => !MEU.has(p.cli)).map(p => p.cli)).size, apps = t.id === 'apps';
    const blocos = t.id === 'logos'
      ? `<div class="grade marcas">${t.pecas.map(p => { const c = t.clientes.find(x => x.pecas.includes(p)); return `<div class="marca">${cartao(p, '/t')}` + (MEU.has(p.cli) ? `<span class="dono">${esc(p.cli)} · ${rotMeu(p).toLowerCase()}</span>`
          : `<a class="dono" href="${c.grupo ? `#c/atendidos/${slug(p.cli)}` : c.href}">${esc(deTopico(p))} →</a>`) + `</div>`; }).join('')}</div>`
      : t.clientes.map((c, k) => bloco({ id: 'c-' + c.slug, k: k + 1, icone: sinal(c.sinal, c.slug.length * 31 + 5), nome: c.nome,
          sub: !c.pecas.length ? 'em breve' : c.grupo ? `${conta(c.pecas.length)} · ${new Set(c.pecas.map(p => p.cli)).size} clientes` : conta(c.pecas.length),
          href: c.href, ver: c.grupo ? 'todos os atendidos' : c.href.startsWith('#c/atendidos') ? `em ${GRUPO}` : 'página do cliente', fiz: c.grupo ? '' : fizDe(c.nome, c.projetos),
          casos: casosDe(c.nome, c.pecas), pecas: c.pecas, suf: '/t', de: deTopico, vazio: `As telas do ${esc(c.nome)} entram aqui quando a seleção estiver fechada.` })).join('');
    return folha('topico', t, t.linha || t.cor, barra('#', 'Cidade'), `<div class="corpo">` + cab(selo(t, 3), 'Tópico', t.nome) +
      `<p class="resumo">${!n ? '' : `${conta(n)} · ${apps ? `${t.clientes.length} projetos` : `${nCli} ${nCli > 1 ? 'clientes' : 'cliente'}`}`}</p>` +
      (t.id !== 'logos' && com.length > 1 ? `<nav class="indice" aria-label="Ir para ${apps ? 'um projeto' : 'a página de um cliente'} de ${esc(t.nome)}"><span class="etq">${apps ? 'Por projeto' : 'Por cliente'}</span>${com.map(x => `<a href="${x.href || x.totem}">${esc(x.nome)}<small>${x.pecas.length}</small></a>`).join('')}</nav>` : '') +
      (n || t.clientes.length ? blocos : `<p class="breve">A seleção de ${esc(t.nome.toLowerCase())} ainda está em preparo. Em breve.</p>`) + `</div>`);
  }
  // Clientes: a entrada do eixo cliente. Quem tem página própria, em placas; e a placa de «Clientes atendidos», com os nomes de quem está lá
  function paginaClientes() {
    const placa = (h, sin, nome, sub, mais = '') => `<li${mais ? ' class="larga"' : ''}><a class="placa" href="${h}">${sin}<span><b>${esc(nome)}</b><small>${sub}</small>${mais}</span><i class="go" aria-hidden="true">→</i></a></li>`;
    return folha('clientes', null, '', barra('#', 'Cidade'), `<div class="corpo">` + cab(selo(TOP.find(t => t.hash === '#c'), 3), 'Por cliente', 'Clientes') +
      `<p class="resumo">${conta(CLI.reduce((a, c) => a + c.pecas.length, 0))} · ${CLI.length} clientes</p><ul class="placas">` +
      PROPRIOS.map(c => placa(`#c/${c.slug}`, sinal(c.sinal, c.slug.length * 31 + 5), c.nome, `${conta(c.pecas.length)} · ${esc([...new Set(c.secoes.map(x => x.t.nome))].join(', '))}`)).join('') +
      (ATEND.length ? placa('#c/atendidos', sinal('pilha', 41), GRUPO, `${ATEND.length} clientes · ${conta(pecasAt.length)}`, `<small class="nomes">${esc(ATEND.map(c => c.nome).join(' · '))}</small>`) : '') + `</ul></div>`);
  }
  // tela do cliente: as peças dele separadas por tópico/projeto. Do cabeçalho de cada seção se chega ao tópico
  function paginaCliente(c, veio) {
    return folha('cliente', c, '', volta(veio), `<div class="corpo">` + cab(sinal(c.sinal, c.slug.length * 31 + 5), 'Cliente', c.nome) +
      `<p class="resumo">${conta(c.pecas.length)} · ${esc([...new Set(c.secoes.map(x => x.t.nome))].join(' · '))}</p>` + (FIZ[c.nome] ? `<p class="frase">${esc(FIZ[c.nome])}</p>` : '') +
      (c.secoes.length > 1 ? `<nav class="indice" aria-label="Ir para uma seção de ${esc(c.nome)}"><span class="etq">Por tópico</span>${c.secoes.map(x => `<a href="#c/${c.slug}/${x.id}">${esc(x.proj || x.t.nome)}<small>${x.pecas.length}</small></a>`).join('')}</nav>` : '') +
      c.secoes.map((x, k) => bloco({ id: 's-' + x.id, k: k + 1, icone: selo(x.t, k), nome: x.proj || x.t.nome, sub: conta(x.pecas.length), href: x.t.hash, ver: x.proj ? esc(x.t.nome) : 'ver o tópico',
        fiz: FIZ[`${c.nome}/${x.proj}`] || '', casos: k ? [] : casosDe(c.nome, []), pecas: x.pecas, suf: '', cor: x.t.linha || x.t.cor })).join('') + `</div>`);
  }
  // «Clientes atendidos»: quem tem menos de 5 peças e por isso não tem link próprio. As peças vêm agrupadas por cliente; cada uma diz o tópico
  function paginaAtendidos(veio) {
    return folha('atendidos', null, '', volta(veio), `<div class="corpo">` + cab(selo(TOP.find(t => t.hash === '#c'), 5), 'Clientes', GRUPO) +
      `<p class="resumo">${conta(pecasAt.length)} · ${ATEND.length} clientes</p>` +
      `<nav class="indice" aria-label="Ir para um cliente de ${GRUPO}"><span class="etq">Por cliente</span>${ATEND.map(c => `<a href="#c/atendidos/${c.slug}">${esc(c.nome)}<small>${c.pecas.length}</small></a>`).join('')}</nav>` +
      `<div class="lotes">${ATEND.map((c, k) => bloco({ id: 'c-' + c.slug, k: k + 1, icone: sinal(c.sinal, c.slug.length * 31 + 5), nome: c.nome, sub: conta(c.pecas.length), fiz: fizDe(c.nome, c.secoes.map(x => x.proj)),
        casos: casosDe(c.nome, []), pecas: c.pecas, suf: '', de: deCliente })).join('')}</div></div>`);
  }
  // Perfil: o currículo do Beto. Todo o texto vem de ../comum/perfil.js (window.PERFIL); aqui só a arrumação. Sem telefone e sem e-mail
  function paginaPerfil(P) {
    const sec = (t, h) => h ? `<section><h2 class="sub">${t}</h2>${h}</section>` : '', lista = (a, f) => `<ul class="lst">${a.map(x => `<li>${f(x)}</li>`).join('')}</ul>`;
    return folha('perfil', P, '', barra('#', 'Cidade'), `<div class="corpo perfil">` + cab(selo(EU, 3), 'Perfil', P.nome) +
      `<p class="titulo">${esc(P.titulo)}</p><p class="resumo">${esc(P.chamada)} · ${esc(P.local)} · desde ${esc(P.desde)}</p><div class="pf"><div>` +
      `<p class="frase">${esc(P.resumo)}</p>` + (P.links || []).map(l => `<p class="acoes"><a class="pill" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.rotulo)} ↗</a></p>`).join('') +
      sec('Experiência profissional', `<ol class="xp">${P.experiencia.map(x => `<li><span class="q">${esc(x.quando)}</span><div><h3>${esc(x.onde)}</h3><p class="cargo">${esc(x.cargo)}</p>${x.texto ? `<p>${esc(x.texto)}</p>` : ''}</div></li>`).join('')}</ol>` +
        (P.anteriores ? `<p class="t">${esc(P.anteriores)}</p>` : '')) +
      sec('Projetos autorais em desenvolvimento', P.autorais && `<ul class="tags">${P.autorais.nomes.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="t">${esc(P.autorais.texto)}</p>`) +
      sec('Outros trabalhos', P.outros && `<p class="t">${esc(P.outros)}</p>`) + `</div><div>` +
      sec('Especialidades', `<ul class="tags">${P.especialidades.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`) +
      sec('Formação', lista(P.formacao, x => `<b>${esc(x.curso)}</b><span>${esc([x.onde, x.quando].filter(Boolean).join(' · '))}</span>`)) +
      sec('Ferramentas', lista(P.ferramentas, x => `<b>${esc(x.grupo)}</b><span>${esc(x.itens.join(' · '))}</span>`)) + `</div></div></div>`);
  }
  // noTema = a peça foi aberta da tela do tópico: o Voltar, o anterior/próxima e as setas valem para o tópico inteiro; senão, para o cliente
  // (ou para «Clientes atendidos» inteiro, quando o cliente não tem página própria). Da peça sempre se chega aos dois eixos: o Voltar leva a um, a linha de rodapé ao outro
  function paginaPeca(p, noTema) {
    const t = TOP.find(x => x.id === p.top) || SEM, c = CLI.find(x => x.nome === p.cli) || { meu: true, slug: slug(p.cli) };   // peça do próprio Beto: só existe no eixo tópico
    if (c.meu) noTema = true; else if (t === SEM) noTema = false;   // e a peça sem tópico, só no eixo cliente
    const conj = noTema ? t.pecas : c.at ? pecasAt : c.pecas, suf = noTema ? '/t' : '';
    const k = conj.indexOf(p), n = conj.length, ant = conj[(k - 1 + n) % n], prox = conj[(k + 1) % n], dono = esc(noTema ? t.nome : c.at ? GRUPO : p.cli);
    const hCli = c.at ? '#c/atendidos' : `#c/${c.slug}`, hTop = t.hash, man = p.top === 'logos';
    const fiz = FIZ[`${p.cli}/${p.proj}`] || FIZ[p.cli] || '';
    const figs = [{ img: p.img, ar: p.ar, leg: p.leg || (p.mais.length ? (/página/.test(p.mais[0].leg) ? 'capa' : '') : '') }, ...p.mais];
    // a linha de rodapé: mora sob a imagem principal, da largura dela. Tudo o que estava na barra escura do fim da página veio para cá
    const seta = (q, d) => n > 1 ? `<a class="seta" href="#p/${q.img}${suf}" data-passa="${d}" aria-label="${d < 0 ? 'Peça anterior' : 'Próxima peça'}: ${esc(q.t)}" title="${d < 0 ? 'Anterior' : 'Próxima'}: ${esc(q.t)} (tecla ${d < 0 ? '←' : '→'})">${d < 0 ? '←' : '→'}</a>` : '';
    const rodape = leg => `<figcaption><nav class="rodape" aria-label="Passar de peça em ${dono}"><span class="passa">${seta(ant, -1)}<span class="onde">${n > 1 ? `<b>${k + 1} de ${n}</b> · ` : ''}${dono}</span>${seta(prox, 1)}` +
      (leg ? `<span class="leg">${esc(leg)}</span>` : '') + `</span><span class="outros">${(c.meu && man) || t === SEM ? '' : `<a href="${c.meu ? `${hTop}/${c.slug}` : noTema ? `${hCli}/${c.at ? c.slug : t.id}` : hTop}">${noTema ? 'Só ' + esc(p.cli) : 'Tudo de ' + esc(t.nome)}</a>`}<a href="#" data-mundo>Voltar à cidade</a></span></nav></figcaption>`;
    // peça com várias páginas (PDF, jornal, livreto): abre também no simulador de livro de ../comum. Sem o módulo, a página fica como era.
    // Na marca (Logomarcas) o livro é o MANUAL DE IDENTIDADE VISUAL: o botão e a etiqueta dizem isso
    const L = p.livro && window.abrirLivro && window.LIVROS && window.LIVROS[p.livro], dl = L ? ` data-livro="${esc(p.livro)}" data-titulo="${esc(man ? 'Manual de identidade visual · ' + p.t : p.t)}"` : '';
    const ficha = [[c.meu ? rotMeu(p) : 'Cliente', p.cli], ['Projeto', p.proj], ['Ano', p.a], ['Formato', p.fmt], ['Tópico', t.nome], ['Manual de identidade visual', man && L ? `${L.n} páginas` : '']].filter(x => x[1]);
    const fig = (f, i) => { const [w, h] = dim(f.ar, 1200), capa = i === 0,
      dentro = `<img src="img/${f.img}.webp" width="${w}" height="${h}" alt="${esc(p.t)}${f.leg ? ', ' + esc(f.leg) : ''}"${i ? ' loading="lazy"' : ''} decoding="async" style="max-height:${f.ar < .8 ? '92vh' : 'none'}">${moldura(p.i * 5 + i)}`;
      // peça em vídeo (motion graphic): o tocador do navegador no lugar da imagem; o quadro de capa é a imagem da peça
      return `<figure${capa ? ' class="capa"' : ''}>` + (capa && p.video
        ? `<div class="qd vd"><video controls playsinline preload="none" poster="img/${f.img}.webp" width="${w}" height="${h}" aria-label="Vídeo: ${esc(p.t)}" style="max-height:${f.ar < .8 ? '92vh' : 'none'}"><source src="../comum/video/${p.video}.mp4" type="video/mp4"></video>${moldura(p.i * 5 + i)}</div>`
        : capa && L
        ? `<button type="button" class="qd abre"${dl} aria-label="Folhear ${man ? 'o manual de identidade visual de ' : ''}${esc(p.t)}, ${L.n} páginas">${dentro}<span class="tag" aria-hidden="true">${man ? 'manual' : 'folhear'} →</span></button>`
        : `<a class="qd" href="img/${f.img}.webp" target="_blank" rel="noopener" aria-label="Abrir a imagem ${i + 1} em tamanho real">${dentro}</a>`) +
        (capa ? rodape(f.leg) : f.leg ? `<figcaption>${esc(f.leg)}</figcaption>` : '') + `</figure>`; };
    return folha('peca', { n, k, i: p.i }, t.linha || t.cor, barra(noTema ? hTop : hCli, dono),
      `<article class="peca" data-img="${p.img}"><div class="corpo">` +
      `<div class="topo${p.ar < .95 ? ' alta' : ''}"><div><p class="etq"><i></i>${esc([p.fmt, p.a].filter(Boolean).join(' · '))}</p><h1>${esc(p.t)}</h1>` + (fiz ? `<p class="frase">${esc(fiz)}</p>` : '') +
      (L ? `<p class="acoes"><button type="button" class="pill folhear"${dl}>${Sinais.svg('livreto', 7, { j: 1 })}${man ? 'Manual de identidade visual' : 'Folhear'} · ${L.n} páginas</button>${man ? '' : '<small>O livro inteiro, da capa à última página.</small>'}</p>` : '') +
      `<dl class="ficha">${ficha.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>${fig(figs[0], 0)}</div>` +
      (figs.length > 1 ? `<h2 class="sub">${man ? 'Outras versões' : L ? 'Páginas de amostra' : 'Mais imagens'}</h2><div class="pranchas">${figs.slice(1).map((f, i) => fig(f, i + 1)).join('')}</div>` : '') + `</div></article>`);
  }

  /* ---------- rotas ---------- */
  const api = { TOP, PONTOS, aberto: () => !painel.hidden || !caso.hidden, aoAbrir: null, aoFechar: null };
  // H guarda o endereço de cada entrada do histórico aberta aqui dentro (o número da entrada mora em history.state).
  // Serve para o Voltar: só usa history.back() quando a entrada anterior é mesmo a tela de destino; senão vai para ela pelo endereço
  const H = []; let n = -1, ultima = null;              // ultima = a peça que estava aberta: ao voltar para a lista, a tela pousa no cartão dela
  function marca() { const s = history.state; if (s && s.v5 !== undefined) n = s.v5; else { n++; H.length = n; history.replaceState({ v5: n }, ''); } H[n] = location.hash; }
  // a entrada anterior vale também quando é a mesma tela pousada num bloco (#c/<cliente>/<seção>, #t/<tópico>/<bloco>): assim a tela de origem volta inteira,
  // com o seu próprio Voltar. «#c» não entra nessa conta: «#c/<cliente>» é outra tela, não um pouso
  function voltarPara(h) { const antes = n > 0 ? H[n - 1] : null; if (antes === h || (antes && h.split('/').length > 1 && antes.startsWith(h + '/'))) history.back(); else location.hash = h; }
  function ir(h) { location.hash = h; }
  function fecharTudo() { if (location.hash.length > 1) voltarPara(''); }
  // a marca-d'água começa onde começa o cabeçalho da página (no celular, o resumo): diz isso ao CSS. A barra de voltar pode quebrar em duas linhas
  function assentaAgua() { const f = painel.querySelector('.folha'); if (!f) return; const y0 = f.getBoundingClientRect().top;
    for (const [v, s] of [['--ag-y', '.corpo > .cab'], ['--ag-y2', '.corpo > .resumo']]) { const e = f.querySelector(s); if (e) f.style.setProperty(v, Math.round(e.getBoundingClientRect().top - y0) + 'px'); } }
  addEventListener('resize', assentaAgua); if (document.fonts && document.fonts.ready) document.fonts.ready.then(assentaAgua);
  function rota(troca) {                                // troca = passou de peça: a tela não rola nem desliza, só funde
    marca();
    const h = decodeURIComponent(location.hash), m = h.match(/^#(t|c|p|caso|perfil)(?:\/([^/]+))?(?:\/([a-z0-9-]+))?$/) || [], veio = H[n - 1];
    let html = null, ponto = null, quadro = null, peca = null, pouso = '';    // pouso = o bloco em que a tela chega (terceira parte do endereço)
    const pt = (...hs) => { for (const x of hs) { const q = PONTOS.find(p => p.hash === x); if (q) return q; } return null; };   // o totem da tela: o primeiro que existir
    if (m[1] === 't') { const t = TOP.find(x => x.hash === `#t/${m[2]}`);
      if (t) { html = paginaTopico(t); pouso = m[3] && `c-${m[3]}`; ponto = pt(`#t/${t.id}/${m[3]}`, t.hash); } }
    else if (m[1] === 'c') { const c = CLI.find(x => x.slug === m[2]);
      if (!m[2]) { html = paginaClientes(); ponto = pt('#c'); }
      else if (c && !c.at) { html = paginaCliente(c, veio); pouso = m[3] && `s-${m[3]}`; ponto = pt(`#c/${c.slug}/${m[3]}`, (PONTOS.find(p => p.hash.startsWith(`#c/${c.slug}/`)) || {}).hash, '#c'); }
      else if (c || m[2] === 'atendidos') { html = paginaAtendidos(veio); pouso = `c-${c ? c.slug : m[3]}`; ponto = pt('#c/atendidos'); } }   // cliente sem página própria: o endereço dele cai no bloco dele
    else if (m[1] === 'p') { const p = PECAS.find(x => x.img === m[2]), noTema = m[3] === 't' || (p && MEU.has(p.cli));
      if (p) { peca = p; html = paginaPeca(p, noTema); const t = TOP.find(x => x.id === p.top) || SEM, s = slug(p.cli); ponto = noTema && t !== SEM ? pt(t.hash) : pt(`#c/${s}/${t.id}`, `#t/${t.id}/${s}`, '#c/atendidos'); } }
    else if (m[1] === 'perfil' && window.PERFIL) { html = paginaPerfil(window.PERFIL); ponto = { hash: EU.hash }; }
    else if (m[1] === 'caso') { const nome = Object.keys(CASO).find(n => slug(n) === m[2]); if (nome) { quadro = CASO[nome]; ponto = PONTOS.find(q => q.nome === nome); } }
    const estava = api.aberto();
    caso.hidden = !quadro; painel.hidden = html === null;
    const fr = caso.querySelector('iframe');
    if (quadro) { if (fr.getAttribute('src') !== quadro) fr.src = quadro; fr.focus(); } else if (fr.getAttribute('src')) fr.removeAttribute('src');
    if (html !== null) {
      painel.innerHTML = html; painel.scrollTop = 0; assentaAgua();
      const de = !peca && ultima && painel.querySelector(`a.pc[href="#p/${ultima}"], a.pc[href="#p/${ultima}/t"]`);   // voltou de uma peça: pousa no cartão dela, não no topo da lista
      const bl = !de && pouso && painel.querySelector('#' + pouso);         // o endereço pede um bloco (o cliente dentro do tópico, o tópico dentro do cliente): pousa nele
      (de || (bl && bl.querySelector('a')) || painel.querySelector('[data-voltar]')).focus({ preventScroll: true }); if (de) de.scrollIntoView({ block: 'center' }); else if (bl) bl.scrollIntoView();
      ultima = peca && peca.img;
      if (!RM) painel.animate(troca ? [{ opacity: .25 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: troca ? 260 : 520, easing: 'cubic-bezier(.32,.72,0,1)' });
    }
    api.ponto = ponto;                                  // o mundo lê isto ao nascer, se a página já veio aberta pelo endereço
    if (ponto && api.aoAbrir) api.aoAbrir(ponto);
    if (estava && !api.aberto()) { $('#mundo').focus({ preventScroll: true }); if (api.aoFechar) api.aoFechar(); }
  }
  // anterior/próxima (seta da linha de rodapé ou tecla): troca a peça na mesma entrada do histórico, então o Voltar continua levando à tela de onde
  // a pessoa veio. Se a linha de rodapé estava à vista, ela fica no mesmo lugar da tela: a seta continua sob o dedo para passar de novo
  function passa(h, d) {                                // d = a seta clicada (-1 ou 1): o foco fica nela para passar de novo
    const y = painel.querySelector('.rodape').getBoundingClientRect().top, f = d || document.activeElement.dataset.passa;
    history.replaceState(history.state, '', h); rota(true);
    const r = painel.querySelector('.rodape'), a = f && painel.querySelector(`[data-passa="${f}"]`), im = painel.querySelector('.capa img'), corpo = painel.querySelector('.corpo');
    let rolou = 0;
    const poe = () => { if (!r.isConnected || Math.abs(painel.scrollTop - rolou) > 2) return;        // já passou para outra peça, ou a pessoa rolou a tela: não se mexe mais
      const quer = r.getBoundingClientRect().top + painel.scrollTop - y, falta = quer - (painel.scrollHeight - painel.clientHeight);   // quer = quanto rolar para a linha ficar em y
      if (falta > 0) corpo.style.paddingBottom = `${parseFloat(getComputedStyle(corpo).paddingBottom) + falta}px`;   // página curta demais para rolar tanto: ganha chão embaixo
      painel.scrollTop = quer; rolou = painel.scrollTop; };  // (se a linha nova fica mais alta que a antiga e a página já está no topo, ela sobe: não se empurra o conteúdo para baixo)
    // ponytail: a imagem só ocupa o lugar dela quando carrega, então a conta é refeita no load; até lá a linha aparece mais alta e depois volta.
    // Teto: um salto na primeira vez que cada imagem é vista. Sai reservando a caixa da imagem, o que pede a largura natural nos dados (gera_img.py)
    if (y > 0 && y < innerHeight - 44) { poe(); if (!im.complete) im.addEventListener('load', poe, { once: true }); }
    if (a) a.focus({ preventScroll: true });
    aviso.textContent = `${r.querySelector('.onde').textContent}: ${painel.querySelector('h1').textContent}`;
  }
  addEventListener('hashchange', () => rota());
  painel.addEventListener('click', e => {
    const b = e.target.closest('[data-livro]'); if (b) { window.abrirLivro(b.dataset.livro, { titulo: b.dataset.titulo, origem: b }); return; }   // capa ou «Folhear»: abre o livro; ao fechar, o foco volta para quem abriu
    const a = e.target.closest('a'); if (!a) return;
    if (a.matches('[data-passa]')) { e.preventDefault(); passa(a.getAttribute('href'), a.dataset.passa); }
    else if (a.matches('[data-mundo], [data-voltar]')) { e.preventDefault(); voltarPara(a.getAttribute('href').slice(1) && a.getAttribute('href')); }   // '#' = a cidade
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && api.aberto() && !document.querySelector('dialog[open]')) { e.stopImmediatePropagation(); const v = painel.hidden ? null : painel.querySelector('[data-voltar]'); if (v) v.click(); else fecharTudo(); } }, true);   // com o livro aberto (dialog), o Esc é dele
  // ← → passam de peça dentro do conjunto de onde a pessoa veio, dando a volta nas pontas (mesma convenção da b-placas). Com o livro aberto as setas
  // são dele (o <dialog> segura o teclado); atalho do navegador (Alt+←) e campo de texto não são nossos
  addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || painel.hidden || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || document.querySelector('dialog[open]') || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) return;
    const a = painel.querySelector(`[data-passa="${d}"]`); if (!a) return;
    e.preventDefault(); passa(a.getAttribute('href'));
  });
  addEventListener('message', e => { if (e.data === 'caso:voltar' && !caso.hidden) voltarPara('#t/apps/notecar'); });   // o case embutido pede para sair (ver caso/MODELO.md)

  /* ---------- menu: não abre a página, leva a câmera até o totem do lugar (o totem é a porta). Sem o 3D, o link abre a página como antes.
     Quatro entradas de primeiro nível (Beto, 07/12/2026): Tópicos (com os tópicos dentro), Logomarcas, Clientes e Perfil.
     Os links ficam na ordem de TOP: mundo.js marca por índice o bairro em que a câmera está ---------- */
  const item = (t, i) => `<li><a href="${t.hash}"><span class="chip">${selo(t, i)}<span class="nome">${esc(t.nome)}</span></span></a></li>`;
  $('#menuLista').innerHTML = `<li class="grupo"><span class="etq" id="menuTopicos">Tópicos</span><ul aria-labelledby="menuTopicos">${TOP.filter(t => t.g).map(item).join('')}</ul></li>` +
    [...TOP.filter(t => !t.g), EU].map((t, i) => item(t, i + 5)).join('');
  $('#menu').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return;
    if (!api.aoMenu) return;
    e.preventDefault(); api.aoMenu(a.getAttribute('href'));
    a.classList.add('dito'); clearTimeout(a.dito); a.dito = setTimeout(() => a.classList.remove('dito'), 1800); });   // no celular o nome aparece por um instante sobre o sinal tocado

  api.ir = ir; api.rota = rota; api.selo = selo; api.CLI = CLI; api.ATENDIDOS = ATEND; api.EU = EU;
  rota();
  return api;
})();
