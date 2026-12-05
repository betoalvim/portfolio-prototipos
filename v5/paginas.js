/* Conteúdo e páginas da v5: tópicos, clientes, peças, menu e rotas.
   Script clássico (sem módulo): roda antes de mundo.js e funciona mesmo se o 3D não abrir.
   Rotas:  #t/<tópico>            a tela do tema: um bloco por cliente
           #t/<tópico>/<cliente>  a tela do cliente: só as peças dele naquele tema
           #p/<imagem da peça>    a peça, aberta da tela do cliente: Voltar, anterior/próxima e as setas ficam no cliente
           #p/<imagem>/t          a mesma peça, aberta da tela do tema: ficam no tema inteiro
           #caso/notecar */
window.Conteudo = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\+/g, 'mais').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // cor = a mancha de marcador do tópico; tinta = o símbolo desenhado sobre ela (contraste medido em verificar.py).
  // linha = a cor do traço fino sobre o papel quando a do tópico não tem contraste para isso (lima, amarelo): vale a tinta escura.
  // A ordem é a do menu e não pode mudar no meio: o lugar de cada bairro na cidade sai do índice (mundo.js). Tópico novo entra no fim
  const TOP = [
    { id: 'apps', nome: 'Apps e digital', cor: '#052c56', tinta: '#f7f5ef' },
    { id: 'editorial', nome: 'Editorial', cor: '#a21d03', tinta: '#f7f5ef' },
    { id: 'redes', nome: 'Redes sociais', cor: '#ff781f', tinta: '#001427' },
    { id: 'esportivo', nome: 'Marketing esportivo', cor: '#27cfce', tinta: '#001427' },
    { id: 'identidade', nome: 'Identidade visual', cor: '#750600', tinta: '#ffefc3' },
    { id: 'logos', nome: 'Logos', cor: '#b8fe15', tinta: '#001427', linha: '#001427' },
    { id: 'clientes', nome: 'Clientes atendidos', cor: '#ffd23a', tinta: '#001427', linha: '#001427' },   // quem tem pouca peça fica junto aqui, por cliente. Amarelo e sinal iguais aos da b-placas
  ];
  // sinais de cliente que a b-placas não tem (mesmo espírito: hieróglifo simples, nunca logo)
  Object.assign(Sinais.D, {
    clientes: 'c 36 33 11|a 36 80 25 207 333|c 68 41 8|a 68 80 17 216 324',           // sinal do tópico «Clientes atendidos»: o mesmo desenho da b-placas
    prancheta: 'p 26 18 74 18 74 88 26 88|p 40 11 60 11 60 24 40 24|l 36 42 64 42|l 36 56 64 56|l 36 70 54 70',
    velha: 'l 38 15 38 85|l 62 15 62 85|l 15 38 85 38|l 15 62 85 62|c 26 26 7|l 44 44 56 56|l 56 44 44 56|c 74 74 7',
    ciclo: 'a 50 50 31 30 320|l 70 18 75 37 57 35|d 50 50',
    presente: 'p 20 42 80 42 80 87 20 87|p 14 28 86 28 86 42 14 42|l 50 28 50 87|q 50 28 33 6 27 22|q 50 28 67 6 73 22',
    caneta: 'p 68 12 88 32 40 80 20 60|l 20 60 12 88 40 80|l 56 24 76 44|d 17 83',     // o sinal do totem de abertura: a caneta que desenha a cidade
  });
  // sinal de cada cliente (chave "tópico/cliente" vence "cliente"): os mesmos da b-placas, para os dois conceitos falarem a mesma língua
  const SINAL = {
    'Artplan': 'livreto', 'editorial/Senado Federal': 'jornal', 'redes/Senado Federal': 'balaoestrela', 'Eletrobras': 'torre', 'FNP': 'cidade',
    'Agnello Pacheco': 'pilha', 'AGECEF': 'cerquilha', 'Duoo Forneria': 'garfo', 'Dudu Ricci': 'camiseta', '+Qpalavras': 'flamula',
    'FC Arquitetura': 'planta', 'Bruno e Leandro': 'disco', 'Pedro, Paulo e Matheus': 'notas', 'MEB': 'podio', 'Carrasco CrossFit': 'halter',
    'AlvSports': 'raquete', 'Iate Clube de Brasília': 'medalha', 'Notecar': 'velocimetro', 'MediQia': 'capsula',
    'CoachOS': 'prancheta', 'OXO': 'velha', 'TPM': 'ciclo', 'Gift': 'presente', 'Camila Siqueira': 'livreto',
  };
  // o que o Beto fez (chave "cliente/projeto" vence "cliente"). Textos já conferidos na b-placas; nada inventado aqui
  const FIZ = {
    'Artplan/CCBB': 'Diagramação dos livretos mensais de programação do CCBB (Rio, São Paulo e Brasília). Trabalho da ONIS para a Artplan.',
    'Artplan/Porto de Galinhas': 'Adaptação dos anúncios de turismo para cada país e idioma. Trabalho da ONIS para a Artplan.',
    'Senado Federal/Jornal do Senado': 'Diagramação do Jornal do Senado.',
    'Senado Federal/Jovem Senador': 'Posts de Instagram e peças do programa Jovem Senador.',
    'Eletrobras': 'Diagramação do Relatório Anual e do livro de 40 anos da Eletronorte, mais banners. Cliente da ONIS.',
    'FNP': 'Revista, livro e boletins informativos da Frente Nacional de Prefeitos.',
    'Agnello Pacheco': 'Diagramação de publicações para a agência Agnello Pacheco.',
    'AGECEF': 'Peças digitais e impressas. Cliente da ONIS.',
    'Duoo Forneria': 'Logo, mídias sociais, cardápio, panfleto, site e peças gráficas. Cliente da ONIS.',
    'FC Arquitetura': 'Esboços de página do site. Cliente da ONIS.',
    'Carrasco CrossFit': 'Projeto de patrocínio do Carrasco Games, evento de crossfit criado pela ONIS.',
    'Notecar': 'Projeto autoral: ideia, UX, UI, design e testes.',
  };
  const SEM_TELA = ['CoachOS', 'OXO', 'TPM', 'Gift'];     // apps sem tela escolhida ainda: o ponto existe, a peça não se inventa
  const CASO = { Notecar: '../caso/notecar/index.html' };  // case pronto (segue caso/MODELO.md)

  const PECAS = window.PECAS || [];
  PECAS.forEach((p, i) => { p.i = i; });
  for (const t of TOP) {
    t.pecas = PECAS.filter(p => p.top === t.id);
    t.clientes = [];
    const cli = nome => t.clientes.find(c => c.nome === nome) || (t.clientes.push({ nome, slug: slug(nome), pecas: [], sinal: SINAL[`${t.id}/${nome}`] || SINAL[nome] || 'pilha' }), t.clientes.at(-1));
    if (t.id === 'apps') ['Notecar', 'MediQia', ...SEM_TELA].forEach(cli);       // os apps vêm primeiro; sites depois
    for (const p of t.pecas) cli(p.cli).pecas.push(p);
    for (const c of t.clientes) c.projetos = [...new Set(c.pecas.map(p => p.proj).filter(Boolean))];
  }
  // os pontos escondidos no emaranhado: um por tópico, um por cliente dentro do tópico
  const PONTOS = [];
  TOP.forEach((t, i) => {
    PONTOS.push({ tipo: 'topico', top: i, nome: t.nome, etq: t.pecas.length ? `Tópico · ${t.pecas.length} peças` : 'Tópico · em breve', sinal: t.id, hash: `#t/${t.id}` });
    for (const c of t.clientes) PONTOS.push({ tipo: 'cliente', top: i, nome: c.nome, etq: c.projetos.length ? `${t.nome} · ${c.projetos.join(' e ')}` : t.nome, sinal: c.sinal, hash: `#t/${t.id}/${c.slug}` });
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

  /* ---------- páginas ---------- */
  const painel = $('#painel'), caso = $('#caso'), aviso = $('#aviso');
  const barra = (volta, rotulo) => `<div class="barra"><a class="pill" href="${volta}" data-voltar>← ${rotulo}</a><a class="pill" href="#" data-mundo>Voltar à cidade</a></div>`;
  const conta = n => `${n} ${n > 1 ? 'peças' : 'peça'}`;
  // suf diz de onde a peça é aberta: '/t' = da tela do tema (anterior e próxima andam pelo tema inteiro); '' = da tela do cliente (andam só por ele)
  function cartao(p, suf) {
    const [w, h] = dim(p.ar, 640), n = p.mais.length;
    return `<a class="pc" href="#p/${p.img}${suf}"><span class="qd" style="--r:${giro(p.i)}deg"><img src="img/${p.img}-g.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">${moldura(p.i)}</span>` +
      `<span class="leg">${esc(p.t)}<small>${esc([p.fmt, p.a].filter(Boolean).join(' · '))}${n ? ` · ${n + 1} imagens` : ''}</small></span></a>`;
  }
  // so = a tela é só deste cliente (o nome já é o título). Na tela do tema o cabeçalho do cliente é um link: abre só as peças dele
  function blocoCliente(t, c, so) {
    const fiz = c.projetos.map(pr => FIZ[`${c.nome}/${pr}`]).filter(Boolean).join(' ') || FIZ[c.nome] || '';
    const nome = `<span class="sinal" aria-hidden="true">${Sinais.svg(c.sinal, c.slug.length * 31 + 5, { j: 1.4, duplo: true })}</span><h2>${esc(c.nome)}<small>${c.pecas.length ? conta(c.pecas.length) : 'em breve'}</small></h2>`;
    return `<section class="cli${so ? ' so' : ''}" id="c-${c.slug}">` +
      (so ? '' : `<header>${c.pecas.length ? `<a class="vercli" href="#t/${t.id}/${c.slug}">${nome}<span class="ver">só este cliente →</span></a>` : nome}</header>`) +
      (fiz ? `<p class="fiz">${esc(fiz)}</p>` : '') +
      (CASO[c.nome] ? `<p style="margin:14px 0 0"><a class="pill" href="#caso/${c.slug}">Ver o case completo do ${esc(c.nome)} →</a></p>` : '') +
      (c.pecas.length ? `<div class="grade">${c.pecas.map(p => cartao(p, so ? '' : '/t')).join('')}</div>` : `<p class="breve">As telas do ${esc(c.nome)} entram aqui quando a seleção estiver fechada.</p>`) + `</section>`;
  }
  // tela do tema (todos os clientes, um bloco por cliente) ou, com c, a tela só daquele cliente.
  // veio = de onde a pessoa chegou: quem abriu o cliente pelo totem dele na cidade ('') volta para a cidade; os outros, para o tema
  function paginaTopico(t, c, veio) {
    const n = (c || t).pecas.length, com = t.clientes.filter(x => x.pecas.length), daCidade = c && veio === '';
    const fora = c ? TOP.filter(x => x !== t).map(x => [x, x.clientes.find(y => y.nome === c.nome && y.pecas.length)]).filter(x => x[1]) : [];   // o mesmo cliente em outro tema
    return barra(c && !daCidade ? `#t/${t.id}` : '#', c && !daCidade ? esc(t.nome) : 'Cidade') +
      `<div class="corpo" style="--cor-t:${t.linha || t.cor}"><div class="cab">${selo(t, 3)}<div><p class="etq">${c ? 'Cliente · ' + esc(t.nome) : 'Tópico'}</p><h1>${esc(c ? c.nome : t.nome)}</h1></div></div>` +
      `<p class="resumo">${!n ? '' : c ? conta(n) : `${conta(n)} · ${t.clientes.length} ${t.id === 'apps' ? 'projetos' : 'clientes'}`}</p>` +
      (!c && com.length > 1 ? `<nav class="indice" aria-label="Abrir só um cliente de ${esc(t.nome)}"><span class="etq">Por cliente</span>${com.map(x => `<a href="#t/${t.id}/${x.slug}">${esc(x.nome)}<small>${x.pecas.length}</small></a>`).join('')}</nav>` : '') +
      (c ? blocoCliente(t, c, true) : t.clientes.length ? t.clientes.map(x => blocoCliente(t, x)).join('') : `<p class="breve">A seleção de ${esc(t.nome.toLowerCase())} ainda está em preparo. Em breve.</p>`) +
      (c && (daCidade || fora.length) ? `<p class="saidas">${daCidade ? `<a class="pill" href="#t/${t.id}">Tudo de ${esc(t.nome)}</a>` : ''}${fora.map(([x, y]) => `<a class="pill" href="#t/${x.id}/${y.slug}">${esc(c.nome)} em ${esc(x.nome)} · ${conta(y.pecas.length)}</a>`).join('')}</p>` : '') + `</div>`;
  }
  // noTema = a peça foi aberta da tela do tema: o Voltar, o anterior/próxima e as setas valem para o tema inteiro; senão, só para o cliente
  function paginaPeca(p, noTema) {
    const t = TOP.find(x => x.id === p.top), c = t.clientes.find(x => x.nome === p.cli), conj = noTema ? t.pecas : c.pecas, suf = noTema ? '/t' : '';
    const k = conj.indexOf(p), n = conj.length, ant = conj[(k - 1 + n) % n], prox = conj[(k + 1) % n], dono = esc(noTema ? t.nome : p.cli);
    const hCli = `#t/${t.id}/${c.slug}`, hTop = `#t/${t.id}`;
    const fiz = FIZ[`${p.cli}/${p.proj}`] || FIZ[p.cli] || '';
    const figs = [{ img: p.img, ar: p.ar, leg: p.leg || (p.mais.length ? (/página/.test(p.mais[0].leg) ? 'capa' : '') : '') }, ...p.mais];
    const ficha = [['Cliente', p.cli], ['Projeto', p.proj], ['Ano', p.a], ['Formato', p.fmt], ['Tópico', t.nome]].filter(x => x[1]);
    // a linha de rodapé: mora sob a imagem principal, da largura dela. Tudo o que estava na barra escura do fim da página veio para cá
    const seta = (q, d) => n > 1 ? `<a class="seta" href="#p/${q.img}${suf}" data-passa="${d}" aria-label="${d < 0 ? 'Peça anterior' : 'Próxima peça'}: ${esc(q.t)}" title="${d < 0 ? 'Anterior' : 'Próxima'}: ${esc(q.t)} (tecla ${d < 0 ? '←' : '→'})">${d < 0 ? '←' : '→'}</a>` : '';
    const rodape = leg => `<figcaption><nav class="rodape" aria-label="Passar de peça em ${dono}"><span class="passa">${seta(ant, -1)}<span class="onde">${n > 1 ? `<b>${k + 1} de ${n}</b> · ` : ''}${dono}</span>${seta(prox, 1)}` +
      (leg ? `<span class="leg">${esc(leg)}</span>` : '') + `</span><span class="outros"><a href="${noTema ? hCli : hTop}">${noTema ? 'Só ' + esc(p.cli) : 'Tudo de ' + esc(t.nome)}</a><a href="#" data-mundo>Voltar à cidade</a></span></nav></figcaption>`;
    // peça com várias páginas (PDF, jornal, livreto): abre também no simulador de livro de ../comum. Sem o módulo, a página fica como era
    const L = p.livro && window.abrirLivro && window.LIVROS && window.LIVROS[p.livro], dl = L ? ` data-livro="${esc(p.livro)}" data-titulo="${esc(p.t)}"` : '';
    const fig = (f, i) => { const [w, h] = dim(f.ar, 1200), capa = i === 0,
      dentro = `<img src="img/${f.img}.webp" width="${w}" height="${h}" alt="${esc(p.t)}${f.leg ? ', ' + esc(f.leg) : ''}"${i ? ' loading="lazy"' : ''} decoding="async" style="max-height:${f.ar < .8 ? '92vh' : 'none'}">${moldura(p.i * 5 + i)}`;
      return `<figure${capa ? ' class="capa"' : ''}>` + (capa && L
        ? `<button type="button" class="qd abre"${dl} aria-label="Folhear ${esc(p.t)}, ${L.n} páginas">${dentro}<span class="tag" aria-hidden="true">folhear →</span></button>`
        : `<a class="qd" href="img/${f.img}.webp" target="_blank" rel="noopener" aria-label="Abrir a imagem ${i + 1} em tamanho real">${dentro}</a>`) +
        (capa ? rodape(f.leg) : f.leg ? `<figcaption>${esc(f.leg)}</figcaption>` : '') + `</figure>`; };
    return barra(noTema ? hTop : hCli, dono) +
      `<article class="peca" data-img="${p.img}" style="--cor-t:${t.linha || t.cor}"><div class="corpo">` +
      `<div class="topo${p.ar < .95 ? ' alta' : ''}"><div><p class="etq"><i></i>${esc([p.fmt, p.a].filter(Boolean).join(' · '))}</p><h1>${esc(p.t)}</h1>` + (fiz ? `<p class="frase">${esc(fiz)}</p>` : '') +
      (L ? `<p class="acoes"><button type="button" class="pill folhear"${dl}>${Sinais.svg('livreto', 7, { j: 1 })}Folhear · ${L.n} páginas</button><small>O livro inteiro, da capa à última página.</small></p>` : '') +
      `<dl class="ficha">${ficha.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>${fig(figs[0], 0)}</div>` +
      (figs.length > 1 ? `<h2 class="sub">${L ? 'Páginas de amostra' : 'Mais imagens'}</h2><div class="pranchas">${figs.slice(1).map((f, i) => fig(f, i + 1)).join('')}</div>` : '') + `</div></article>`;
  }

  /* ---------- rotas ---------- */
  const api = { TOP, PONTOS, aberto: () => !painel.hidden || !caso.hidden, aoAbrir: null, aoFechar: null };
  // H guarda o endereço de cada entrada do histórico aberta aqui dentro (o número da entrada mora em history.state).
  // Serve para o Voltar: só usa history.back() quando a entrada anterior é mesmo a tela de destino; senão vai para ela pelo endereço
  const H = []; let n = -1, ultima = null;              // ultima = a peça que estava aberta: ao voltar para a lista, a tela pousa no cartão dela
  function marca() { const s = history.state; if (s && s.v5 !== undefined) n = s.v5; else { n++; H.length = n; history.replaceState({ v5: n }, ''); } H[n] = location.hash; }
  function voltarPara(h) { if (n > 0 && H[n - 1] === h) history.back(); else location.hash = h; }
  function ir(h) { location.hash = h; }
  function fecharTudo() { if (location.hash.length > 1) voltarPara(''); }
  function rota(troca) {                                // troca = passou de peça: a tela não rola nem desliza, só funde
    marca();
    const h = decodeURIComponent(location.hash), m = h.match(/^#(t|p|caso)\/([^/]+)(?:\/(.+))?$/);
    let html = null, ponto = null, quadro = null, peca = null;
    if (m && m[1] === 't') { const t = TOP.find(x => x.id === m[2]), c = t && m[3] && t.clientes.find(x => x.slug === m[3]);
      if (t && (!m[3] || c)) { html = paginaTopico(t, c, H[n - 1]); ponto = PONTOS.find(p => p.hash === (c ? `#t/${t.id}/${c.slug}` : `#t/${t.id}`)); } }
    else if (m && m[1] === 'p') { const p = PECAS.find(x => x.img === m[2]), noTema = m[3] === 't';
      if (p) { peca = p; html = paginaPeca(p, noTema); ponto = PONTOS.find(q => TOP[q.top].id === p.top && (noTema ? q.tipo === 'topico' : q.tipo === 'cliente' && q.nome === p.cli)); } }
    else if (m && m[1] === 'caso') { const nome = Object.keys(CASO).find(n => slug(n) === m[2]); if (nome) { quadro = CASO[nome]; ponto = PONTOS.find(q => q.nome === nome); } }
    const estava = api.aberto();
    caso.hidden = !quadro; painel.hidden = html === null;
    const fr = caso.querySelector('iframe');
    if (quadro) { if (fr.getAttribute('src') !== quadro) fr.src = quadro; fr.focus(); } else if (fr.getAttribute('src')) fr.removeAttribute('src');
    if (html !== null) {
      painel.innerHTML = html; painel.scrollTop = 0;
      const de = !peca && ultima && painel.querySelector(`a.pc[href="#p/${ultima}"], a.pc[href="#p/${ultima}/t"]`);   // voltou de uma peça: pousa no cartão dela, não no topo da lista
      (de || painel.querySelector('[data-voltar]')).focus({ preventScroll: true }); if (de) de.scrollIntoView({ block: 'center' });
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

  /* ---------- menu: não abre a página, leva a câmera até o totem do tópico (o totem é a porta). Sem o 3D, o link abre a página como antes ---------- */
  $('#menuLista').innerHTML = TOP.map((t, i) => `<li><a href="#t/${t.id}"><span class="chip">${selo(t, i)}<span class="nome">${esc(t.nome)}</span></span></a></li>`).join('');
  $('#menu').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return;
    if (!api.aoMenu) return;
    e.preventDefault(); api.aoMenu(a.getAttribute('href'));
    a.classList.add('dito'); clearTimeout(a.dito); a.dito = setTimeout(() => a.classList.remove('dito'), 1800); });   // no celular o nome aparece por um instante sobre o sinal tocado

  api.ir = ir; api.rota = rota; api.selo = selo;
  rota();
  return api;
})();
