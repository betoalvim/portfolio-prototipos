// Tela cheia no celular e no tablet. O navegador só entra em tela cheia depois de um toque do visitante (não dá para abrir
// o link já em tela cheia), então a página pergunta na entrada. Quem recusa não é perguntado de novo nesta visita.
// iPhone: o Safari não tem tela cheia para página (só para vídeo); lá a função não existe e nada aparece.
// Cores e fonte vêm das mesmas variáveis do livro (--livro-fundo, --livro-tinta, --livro-acento, --livro-fonte).
// Teste automático (navigator.webdriver) não vê o aviso, para não travar as suítes; «?telacheia» no endereço força o aviso.
(() => {
  const raiz = document.documentElement, pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  const forca = /[?&]telacheia\b/.test(location.search);
  if (!pede || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled)) return;
  if (!forca && (!matchMedia('(pointer: coarse)').matches || navigator.webdriver || sessionStorage.getItem('telacheia') === 'nao')) return;

  const css = document.createElement('style');
  css.textContent = `dialog.tcheia{--f:var(--livro-fundo,#f3efe6);--t:var(--livro-tinta,#001123);--a:var(--livro-acento,#a21d03);
  width:min(92vw,360px);max-width:none;margin:auto auto max(18px,env(safe-area-inset-bottom));padding:20px 20px 18px;border:1.5px solid var(--t);border-radius:14px;
  background:var(--f);color:var(--t);font:500 15px/1.4 var(--livro-fonte,Raleway,system-ui,sans-serif)}
dialog.tcheia::backdrop{background:rgba(0,10,22,.55)}
dialog.tcheia h2{margin:0 0 4px;font-size:18px;font-weight:700}
dialog.tcheia p{margin:0 0 16px}
dialog.tcheia div{display:flex;flex-wrap:wrap;gap:10px}
dialog.tcheia button{flex:1 1 auto;min-height:48px;padding:0 18px;border:1.5px solid currentColor;border-radius:999px;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}
dialog.tcheia button.sim{background:var(--t);color:var(--f);border-color:var(--t)}
dialog.tcheia button:focus-visible{outline:3px solid var(--a);outline-offset:2px}`;
  const dlg = document.createElement('dialog');
  dlg.className = 'tcheia';
  dlg.setAttribute('aria-labelledby', 'tcheia-t');
  dlg.innerHTML = `<h2 id="tcheia-t">Ver em tela cheia?</h2>
<p>O portfólio aproveita a tela inteira do aparelho. Para sair, é só usar o voltar.</p>
<div><button type="button" class="sim">Tela cheia</button><button type="button" class="nao">Continuar assim</button></div>`;
  dlg.querySelector('.sim').onclick = () => {
    try { Promise.resolve(pede.call(raiz, { navigationUI: 'hide' })).catch(() => {}); } catch (e) { /* navegador recusou: segue como está */ }
    dlg.close('sim');
  };
  dlg.querySelector('.nao').onclick = () => dlg.close('nao');
  dlg.addEventListener('close', () => { if (dlg.returnValue !== 'sim') sessionStorage.setItem('telacheia', 'nao'); dlg.remove(); css.remove(); });
  const abre = () => { document.head.append(css); document.body.append(dlg); dlg.showModal(); };
  if (document.body) abre(); else addEventListener('DOMContentLoaded', abre);
})();
