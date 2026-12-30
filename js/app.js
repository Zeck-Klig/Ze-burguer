/* ============================================================
   Zé Burger — aplicativo (telas)
   Cliente monta e pede; chapa e bar recebem comandas; dono,
   financeiro, compras e estoque veem só a área deles.
   O rascunho (lanche, comanda, tela e rolagem) salva sozinho
   no aparelho: recarregar não perde nada nem volta ao topo.
   ============================================================ */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var navTopo = document.getElementById('navTopo');
  var menuLateral = document.getElementById('menuLateral');
  var fundoMenu = document.getElementById('fundoMenu');
  var menuVistas = document.getElementById('menuVistas');

  /* ---------- estado ---------- */
  var catalogo = window.ZB_DADOS.catalogo;
  var casa = window.ZB_DADOS.casa;
  var usuario = null;
  var token = localStorage.getItem('zb-v2-token') || '';
  var vista = localStorage.getItem('zb-v2-vista') || 'montar';
  var rascunho = lerJson('zb-v2-rascunho', { nome: 'Meu lanche', camadas: [], comanda: [] });
  var categoriaAtual = 'pao';
  var pararJogo = null;
  var rolagemPorVista = lerJson('zb-v2-rolagem', {});

  function lerJson(chave, padrao) {
    try { return JSON.parse(localStorage.getItem(chave)) || padrao; }
    catch (e) { return padrao; }
  }
  function salvarRascunho() {
    localStorage.setItem('zb-v2-rascunho', JSON.stringify(rascunho));
  }

  /* ---------- utilidades ---------- */
  function esc(texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dinheiro(centavos) {
    return 'R$ ' + ((Number(centavos) || 0) / 100).toFixed(2).replace('.', ',');
  }
  function itemPorChave(chave) {
    return catalogo.find(function (i) { return i.key === chave; });
  }
  var CORES_CATEGORIA = {
    pao: '#f4a950', blend: '#7a3b12', queijo: '#ffb703',
    acompanhamento: '#7ac74f', molho: '#e63946',
    bebida: '#4cc9f0', shake: '#f7a8c4', porcao: '#ffd166'
  };

  // Chama o backend: local (localStorage) ou PHP, conforme a hospedagem.
  // Na versão InfinityFree, window.ZB_USAR_PHP vem ligado no index.
  function api(acao, dados) {
    dados = dados || {};
    dados.token = token;
    if (window.ZB_USAR_PHP) {
      return fetch('api.php?action=' + acao + '&i=1&data=' +
        encodeURIComponent(JSON.stringify(dados)))
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.error || 'Erro no servidor.');
          return j;
        });
    }
    return window.ZB_API_LOCAL(acao, dados);
  }

  /* ---------- matriz de acesso: quem vê o quê ---------- */
  function papel() { return usuario ? usuario.role : 'visitante'; }

  function vistasPermitidas() {
    switch (papel()) {
      case 'cozinha': return ['fila', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'bar': return ['fila', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'dono': return ['painel', 'fila', 'cardapio', 'casa', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'financeiro': return ['caixa', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'compras': return ['compras', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'estoque': return ['estoque', 'conta', 'sobre', 'enderecos', 'contato'];
      case 'cliente': return ['montar', 'pedidos', 'jogo', 'conta', 'sobre', 'enderecos', 'contato'];
      default: return ['montar', 'jogo', 'entrar', 'sobre', 'enderecos', 'contato'];
    }
  }
  function telaInicial() {
    return { cozinha: 'fila', bar: 'fila', dono: 'painel', financeiro: 'caixa',
             compras: 'compras', estoque: 'estoque' }[papel()] || 'montar';
  }
  var ROTULOS = {
    montar: 'Montar lanche', jogo: 'Jogo do Zé', entrar: 'Entrar',
    pedidos: 'Meus pedidos', conta: 'Minha conta', fila: 'Fila de pedidos',
    painel: 'Painel do dono', cardapio: 'Cardápio e preços', casa: 'Informações da casa',
    caixa: 'Caixa', compras: 'Compras', estoque: 'Estoque',
    sobre: 'Sobre nós', enderecos: 'Endereços', contato: 'Contato'
  };

  function irPara(novaVista) {
    rolagemPorVista[vista] = window.scrollY;
    localStorage.setItem('zb-v2-rolagem', JSON.stringify(rolagemPorVista));
    vista = novaVista;
    localStorage.setItem('zb-v2-vista', vista);
    fecharMenu();
    desenhar();
  }

  /* ---------- topo e menu lateral ---------- */
  function desenharTopo() {
    document.getElementById('mascoteTopo').innerHTML =
      window.ZB_MASCOTE.desenhar(usuario ? usuario.avatar : null);
    var principais = vistasPermitidas().filter(function (v) {
      return ['sobre', 'enderecos', 'contato'].indexOf(v) < 0;
    }).slice(0, 4);
    navTopo.innerHTML = principais.map(function (v) {
      return '<button data-ir="' + v + '"' + (vista === v ? ' class="ativo"' : '') + '>' +
        esc(ROTULOS[v]) + '</button>';
    }).join('') + (usuario
      ? '<button data-sair="1">Sair (' + esc(usuario.name) + ')</button>' : '');
    ligarNavegacao(navTopo);

    menuVistas.innerHTML = vistasPermitidas().map(function (v) {
      return '<button data-ir="' + v + '">' + esc(ROTULOS[v]) + '</button>';
    }).join('') + (usuario ? '<button data-sair="1">Sair da conta</button>' : '');
    ligarNavegacao(menuVistas);
  }

  function ligarNavegacao(raiz) {
    raiz.querySelectorAll('[data-ir]').forEach(function (b) {
      b.onclick = function () { irPara(b.dataset.ir); };
    });
    raiz.querySelectorAll('[data-sair]').forEach(function (b) {
      b.onclick = sair;
    });
  }

  function abrirMenu() { menuLateral.hidden = false; fundoMenu.hidden = false; }
  function fecharMenu() { menuLateral.hidden = true; fundoMenu.hidden = true; }
  document.getElementById('botaoMenu').onclick = abrirMenu;
  document.getElementById('fecharMenu').onclick = fecharMenu;
  fundoMenu.onclick = fecharMenu;

  function sair() {
    api('logout', {}).catch(function () { /* sessão local já vai embora */ });
    token = ''; usuario = null;
    localStorage.removeItem('zb-v2-token');
    vista = 'montar';
    recarregar();
  }

  /* ---------- tema claro / automático / escuro ---------- */
  var seletorTema = document.getElementById('seletorTema');
  seletorTema.value = localStorage.getItem('zb-v2-tema') || 'auto';
  document.documentElement.dataset.tema = seletorTema.value;
  seletorTema.onchange = function () {
    document.documentElement.dataset.tema = seletorTema.value;
    localStorage.setItem('zb-v2-tema', seletorTema.value);
  };
  document.getElementById('ano').textContent = new Date().getFullYear();

  /* ============================================================
     Tela: montar lanche (cliente e visitante)
     ============================================================ */
  function precoDasCamadas() {
    return rascunho.camadas.reduce(function (soma, chave) {
      var i = itemPorChave(chave);
      return soma + (i && i.priceCents ? i.priceCents : 0);
    }, 0);
  }
  function totalComanda() {
    var extras = rascunho.comanda.reduce(function (soma, linha) {
      var i = itemPorChave(linha.chave);
      return soma + (i && i.priceCents ? i.priceCents * linha.quantidade : 0);
    }, 0);
    return precoDasCamadas() + extras;
  }

  function htmlPilha() {
    if (!rascunho.camadas.length) {
      return '<p class="pilha-vazia">Comanda em branco por enquanto.<br>' +
        'Monta um lanche aqui e adiciona ao pedido.</p>';
    }
    return '<div class="pilha">' + rascunho.camadas.map(function (chave, indice) {
      var i = itemPorChave(chave);
      if (!i) return '';
      var classe = 'camada';
      if (i.category === 'pao' && indice === rascunho.camadas.length - 1) classe += ' pao-topo';
      if (i.category === 'pao' && indice === 0) classe += ' pao-base';
      return '<div class="' + classe + '" style="background:' +
        (CORES_CATEGORIA[i.category] || '#ffd166') + '">' + esc(i.name) + '</div>';
    }).join('') + '</div>';
  }

  function vistaMontar() {
    var classicos = window.ZB_DADOS.classicos.map(function (c, indice) {
      var preco = c.camadas.reduce(function (s, k) {
        var i = itemPorChave(k); return s + (i ? i.priceCents || 0 : 0);
      }, 0);
      return '<div class="cartao"><h3>' + esc(c.nome) + '</h3><p>' + esc(c.descricao) + '</p>' +
        '<p class="preco">' + dinheiro(preco) + '</p>' +
        '<button class="botao secundario" data-classico="' + indice + '">Montar esse</button></div>';
    }).join('');

    var categorias = window.ZB_DADOS.categorias.map(function (c) {
      return '<button data-categoria="' + c.key + '"' +
        (categoriaAtual === c.key ? ' class="ativo"' : '') + '>' + esc(c.nome) + '</button>';
    }).join('');

    var itens = catalogo
      .filter(function (i) { return i.category === categoriaAtual && i.active; })
      .map(function (i) {
        return '<button class="item" data-adicionar="' + i.key + '">' +
          '<span class="ponto" style="background:' + (CORES_CATEGORIA[i.category] || '#ffd166') + '"></span>' +
          '<b>' + esc(i.name) + '</b><span class="preco">' + dinheiro(i.priceCents) + '</span></button>';
      }).join('');

    var linhasComanda = rascunho.comanda.map(function (linha, indice) {
      var i = itemPorChave(linha.chave);
      if (!i) return '';
      return '<div class="comanda-linha"><span>' + linha.quantidade + '× ' + esc(i.name) + '</span>' +
        '<span>' + dinheiro((i.priceCents || 0) * linha.quantidade) +
        ' <button class="botao claro" data-remover-extra="' + indice + '">−</button></span></div>';
    }).join('');

    app.innerHTML =
      '<section class="hero"><div class="mascote-grande">' +
      window.ZB_MASCOTE.desenhar(usuario ? usuario.avatar : null) + '</div>' +
      '<div><span class="selo-1994">★ Desde 1994 · smash na chapa ★</span>' +
      '<h1>Monta teu lanche, do teu jeito!</h1>' +
      '<p>Camada por camada na tela, preço somando ao vivo e o pedido direto para a chapa. Sem regra e sem julgamento.</p>' +
      '<p class="slogan">“O Zé monta, tu manda!”</p></div></section>' +
      '<div class="faixa-frases">SMASH NA CHAPA ★ MILKSHAKE GELADO ★ MONTA DO TEU JEITO ★ GORJETA NO JOGO ★ ZÉ BURGER ★</div>' +

      '<h2>Clássicos do Zé</h2><p class="mudo">Um toque e o lanche cai montado na bancada — aí tu ajusta do teu jeito.</p><div class="grade">' + classicos + '</div>' +

      '<div class="montador">' +
      '<section class="cartao pilha-cartao"><h2>Bancada de montagem</h2>' +
      '<label>Nome do lanche<input id="nomeLanche" value="' + esc(rascunho.nome) + '" maxlength="60"></label>' +
      htmlPilha() +
      '<p class="total">Lanche: ' + dinheiro(precoDasCamadas()) + '</p>' +
      '<div class="linha-botoes">' +
      '<button class="botao claro" id="desfazerCamada">Desfazer camada</button>' +
      '<button class="botao claro" id="limparLanche">Limpar</button></div>' +
      '<h3>🧾 Comanda</h3>' +
      (linhasComanda || '<p class="mudo">Bebidas, shakes e porções entram aqui.</p>') +
      '<p class="total">Total: ' + dinheiro(totalComanda()) + '</p>' +
      '<div id="recadoPedido"></div>' +
      '<div class="linha-botoes"><button class="botao" id="enviarPedido">' +
      (usuario ? 'Enviar pedido para a chapa!' : 'Entrar para pedir') + '</button></div>' +
      '</section>' +

      '<section class="cartao"><h2>Ingredientes</h2>' +
      '<p class="mudo">Toca pra adicionar: pão, blend, queijo e molho vão pra pilha; ' +
      'bebida, shake e porção vão pra comanda.</p>' +
      '<div class="categorias">' + categorias + '</div>' +
      '<div class="itens">' + itens + '</div></section>' +
      '</div>';

    app.querySelectorAll('[data-classico]').forEach(function (b) {
      b.onclick = function () {
        var c = window.ZB_DADOS.classicos[Number(b.dataset.classico)];
        rascunho.nome = c.nome;
        rascunho.camadas = c.camadas.slice();
        salvarRascunho(); desenhar();
      };
    });
    app.querySelectorAll('[data-categoria]').forEach(function (b) {
      b.onclick = function () { categoriaAtual = b.dataset.categoria; desenhar(); };
    });
    app.querySelectorAll('[data-adicionar]').forEach(function (b) {
      b.onclick = function () {
        var i = itemPorChave(b.dataset.adicionar);
        if (['bebida', 'shake', 'porcao'].indexOf(i.category) >= 0) {
          var linha = rascunho.comanda.find(function (l) { return l.chave === i.key; });
          if (linha) linha.quantidade += 1;
          else rascunho.comanda.push({ chave: i.key, quantidade: 1 });
        } else {
          rascunho.camadas.push(i.key);
        }
        salvarRascunho(); desenhar();
      };
    });
    app.querySelectorAll('[data-remover-extra]').forEach(function (b) {
      b.onclick = function () {
        var linha = rascunho.comanda[Number(b.dataset.removerExtra)];
        linha.quantidade -= 1;
        if (linha.quantidade <= 0) rascunho.comanda.splice(Number(b.dataset.removerExtra), 1);
        salvarRascunho(); desenhar();
      };
    });
    document.getElementById('nomeLanche').oninput = function (e) {
      rascunho.nome = e.target.value; salvarRascunho();
    };
    document.getElementById('desfazerCamada').onclick = function () {
      rascunho.camadas.pop(); salvarRascunho(); desenhar();
    };
    document.getElementById('limparLanche').onclick = function () {
      rascunho = { nome: 'Meu lanche', camadas: [], comanda: [] };
      salvarRascunho(); desenhar();
    };
    document.getElementById('enviarPedido').onclick = function () {
      if (!usuario) { irPara('entrar'); return; }
      var totalItens = (rascunho.camadas.length ? 1 : 0) +
        rascunho.comanda.reduce(function (s, l) { return s + l.quantidade; }, 0);
      if (totalItens > 12) {
        app.querySelector('#recadoPedido').innerHTML =
          '<p class="erro">A comanda encheu: são no máximo 12 itens por pedido. Fecha esse e abre outro!</p>';
        return;
      }
      var extras = [];
      rascunho.comanda.forEach(function (linha) {
        for (var n = 0; n < linha.quantidade; n++) extras.push(linha.chave);
      });
      api('placeorder', { nome: rascunho.nome, camadas: rascunho.camadas, extras: extras })
        .then(function (r) {
          rascunho = { nome: 'Meu lanche', camadas: [], comanda: [] };
          salvarRascunho();
          app.querySelector('#recadoPedido').innerHTML =
            '<p class="aviso">Pedido #' + r.order.id + ' na chapa! A cozinha e o bar já receberam a comanda.</p>';
          setTimeout(function () { irPara('pedidos'); }, 900);
        })
        .catch(function (e) {
          app.querySelector('#recadoPedido').innerHTML =
            '<p class="erro">' + esc(e.message) + '</p>';
        });
    };
  }

  /* ============================================================
     Tela: entrar / criar conta (com avatar do mascote)
     ============================================================ */
  function editorAvatar(configAtual, aoMudar) {
    var config = Object.assign({}, window.ZB_MASCOTE.PADRAO, configAtual || {});
    function grupo(titulo, campo, opcoes) {
      return '<label>' + titulo + '</label><div class="opcoes-avatar">' +
        opcoes.map(function (o) {
          var ativo = campo === 'camadas'
            ? config.camadas.indexOf(o.key) >= 0
            : config[campo] === o.key;
          return '<button type="button" data-avatar-campo="' + campo + '" data-avatar-valor="' +
            o.key + '"' + (ativo ? ' class="ativo"' : '') + '>' + esc(o.nome) + '</button>';
        }).join('') + '</div>';
    }
    return {
      html: '<div class="avatar-preview" id="avatarPreview">' +
        window.ZB_MASCOTE.desenhar(config) + '</div>' +
        grupo('Boné', 'bone', window.ZB_MASCOTE.OPCOES.bone) +
        grupo('Roupa', 'roupa', window.ZB_MASCOTE.OPCOES.roupa) +
        grupo('Expressão', 'expressao', window.ZB_MASCOTE.OPCOES.expressao) +
        grupo('Formato', 'formato', window.ZB_MASCOTE.OPCOES.formato) +
        grupo('Tamanho', 'tamanho', window.ZB_MASCOTE.OPCOES.tamanho) +
        grupo('Camadas do teu mascote', 'camadas', window.ZB_MASCOTE.OPCOES.camadas),
      ligar: function (raiz) {
        raiz.querySelectorAll('[data-avatar-campo]').forEach(function (b) {
          b.onclick = function () {
            var campo = b.dataset.avatarCampo, valor = b.dataset.avatarValor;
            if (campo === 'camadas') {
              var pos = config.camadas.indexOf(valor);
              if (pos >= 0) config.camadas.splice(pos, 1);
              else config.camadas.push(valor);
            } else {
              config[campo] = valor;
            }
            raiz.querySelector('#avatarPreview').innerHTML = window.ZB_MASCOTE.desenhar(config);
            raiz.querySelectorAll('[data-avatar-campo="' + campo + '"]').forEach(function (x) {
              var ativo = campo === 'camadas'
                ? config.camadas.indexOf(x.dataset.avatarValor) >= 0
                : config[campo] === x.dataset.avatarValor;
              x.classList.toggle('ativo', ativo);
            });
            if (aoMudar) aoMudar(config);
          };
        });
      },
      config: function () { return config; }
    };
  }

  function vistaEntrar() {
    var editor = editorAvatar(null);
    app.innerHTML =
      '<div class="grade">' +
      '<section class="cartao"><h2>Entrar</h2><div id="recadoEntrar"></div>' +
      '<label>Usuário<input id="loginUsuario" autocomplete="username"></label>' +
      '<label>PIN<input id="loginPin" type="password" inputmode="numeric" autocomplete="current-password"></label>' +
      '<div class="linha-botoes"><button class="botao" id="botaoEntrar">Entrar</button></div>' +
      '<p class="mudo">Contas da equipe entram com o usuário da área (dono, cozinha, bar, ' +
      'financeiro, compras, estoque) e caem direto no seu trabalho.</p></section>' +

      '<section class="cartao"><h2>Criar conta de cliente</h2><div id="recadoCadastro"></div>' +
      '<label>Teu nome<input id="cadNome"></label>' +
      '<label>Usuário<input id="cadUsuario" autocomplete="username"></label>' +
      '<label>PIN (4+ números)<input id="cadPin" type="password" inputmode="numeric"></label>' +
      '<h3>🎨 Teu mascote</h3><p class="mudo">Monta tua versão do Zé pra ser tua foto de perfil.</p>' +
      editor.html +
      '<div class="linha-botoes"><button class="botao" id="botaoCadastrar">Criar conta e entrar</button></div>' +
      '</section></div>';
    editor.ligar(app);

    document.getElementById('botaoEntrar').onclick = function () {
      api('login', {
        username: document.getElementById('loginUsuario').value,
        pin: document.getElementById('loginPin').value
      }).then(function (r) {
        token = r.token; usuario = r.user;
        localStorage.setItem('zb-v2-token', token);
        vista = telaInicial();
        recarregar();
      }).catch(function (e) {
        document.getElementById('recadoEntrar').innerHTML =
          '<p class="erro">' + esc(e.message) + '</p>';
      });
    };
    document.getElementById('botaoCadastrar').onclick = function () {
      api('register', {
        name: document.getElementById('cadNome').value,
        username: document.getElementById('cadUsuario').value,
        pin: document.getElementById('cadPin').value,
        avatar: editor.config()
      }).then(function (r) {
        token = r.token; usuario = r.user;
        localStorage.setItem('zb-v2-token', token);
        vista = 'montar';
        recarregar();
      }).catch(function (e) {
        document.getElementById('recadoCadastro').innerHTML =
          '<p class="erro">' + esc(e.message) + '</p>';
      });
    };
  }

  function vistaConta() {
    var editor = editorAvatar(usuario.avatar);
    app.innerHTML = '<section class="cartao"><h2>👤 Minha conta</h2>' +
      '<p><b>' + esc(usuario.name) + '</b> (@' + esc(usuario.username) + ') — ' +
      esc({ cliente: 'cliente', dono: 'dono', cozinha: 'chapa', bar: 'bar',
            financeiro: 'financeiro', compras: 'compras', estoque: 'estoque' }[usuario.role]) + '</p>' +
      '<h3>🎨 Teu mascote</h3>' + editor.html +
      '<div id="recadoConta"></div>' +
      '<div class="linha-botoes"><button class="botao" id="salvarAvatar">Salvar mascote</button>' +
      '<button class="botao claro" data-sair="1">Sair da conta</button></div></section>';
    editor.ligar(app);
    ligarNavegacao(app);
    document.getElementById('salvarAvatar').onclick = function () {
      api('updateavatar', { avatar: editor.config() }).then(function (r) {
        usuario = r.user;
        document.getElementById('recadoConta').innerHTML =
          '<p class="aviso">Mascote salvo! Ele já aparece no topo.</p>';
        desenharTopo();
      }).catch(function (e) {
        document.getElementById('recadoConta').innerHTML =
          '<p class="erro">' + esc(e.message) + '</p>';
      });
    };
  }

  /* ============================================================
     Tela: meus pedidos (cliente acompanha; dono vê todos)
     ============================================================ */
  function seloStatus(status) {
    var rotulo = { aguardando: '⏳ Aguardando', preparando: '🔥 Preparando',
                   pronto: '🔔 Pronto!', entregue: '✅ Entregue', cancelado: '✕ Cancelado' }[status];
    return '<span class="selo ' + status + '">' + rotulo + '</span>';
  }
  function htmlPedido(pedido, comPreco) {
    return '<div class="cartao"><h3>Pedido #' + pedido.id + ' — ' + esc(pedido.nome) + ' ' +
      seloStatus(pedido.status) + '</h3>' +
      '<p class="mudo">' + esc(pedido.clienteNome) + ' · ' +
      new Date(pedido.criadoEm).toLocaleString('pt-BR') + '</p>' +
      pedido.itens.map(function (i) {
        return '<div class="comanda-linha"><span>' + esc(i.nome) +
          ' <small>(' + (i.estacao === 'bar' ? 'bar' : 'chapa') + ')</small></span>' +
          seloStatus(i.status) + '</div>';
      }).join('') +
      (comPreco && pedido.totalCents != null
        ? '<p class="total">Total: ' + dinheiro(pedido.totalCents) + '</p>' : '') +
      '</div>';
  }

  function vistaPedidos() {
    app.innerHTML = '<h2>🧾 Meus pedidos</h2><div id="listaPedidos"><p class="carregando">Buscando…</p></div>';
    api('myorders', {}).then(function (r) {
      document.getElementById('listaPedidos').innerHTML = r.orders.length
        ? r.orders.map(function (p) {
            var cancelar = p.status === 'aguardando'
              ? '<div class="linha-botoes"><button class="botao claro" data-cancelar="' + p.id + '">Cancelar pedido</button></div>'
              : '';
            return htmlPedido(p, true).replace('</div>', cancelar + '</div>');
          }).join('')
        : '<div class="cartao"><p>Nenhum pedido ainda. Monta um lanche e manda pra chapa! 🍔</p></div>';
      app.querySelectorAll('[data-cancelar]').forEach(function (b) {
        b.onclick = function () {
          api('setorderstatus', { orderId: Number(b.dataset.cancelar), status: 'cancelado' })
            .then(vistaPedidos)
            .catch(function (e) { alert(e.message); });
        };
      });
    }).catch(mostrarErro);
  }

  /* ============================================================
     Tela: fila da estação (chapa recebe lanches; bar, bebidas)
     ============================================================ */
  function vistaFila() {
    var estacao = papel() === 'bar' ? 'bar' : 'cozinha';
    app.innerHTML = '<h2>' + (estacao === 'bar' ? '🥤 Fila do bar' : '🔥 Fila da chapa') + '</h2>' +
      '<p class="mudo">Aqui só chegam comandas: marca preparando e pronto, item a item.</p>' +
      '<div id="listaFila"><p class="carregando">Buscando comandas…</p></div>';
    api('stationqueue', { estacao: estacao }).then(function (r) {
      document.getElementById('listaFila').innerHTML = r.orders.length
        ? r.orders.map(function (p) {
            var itens = p.itens.map(function (i) { var indice = i.indice;
              var botoes = '';
              if (i.status === 'aguardando') {
                botoes = '<button class="botao secundario" data-item="' + p.id + ':' + indice + ':preparando">Preparando</button>';
              } else if (i.status === 'preparando') {
                botoes = '<button class="botao" data-item="' + p.id + ':' + indice + ':pronto">Pronto 🔔</button>';
              }
              return '<div class="comanda-linha"><span>' + esc(i.nome) + '</span>' +
                '<span>' + seloStatus(i.status) + ' ' + botoes + '</span></div>';
            }).join('');
            var entregar = p.status === 'pronto'
              ? '<div class="linha-botoes"><button class="botao" data-entregar="' + p.id + '">Entregar pedido</button></div>'
              : '';
            return '<div class="cartao"><h3>Pedido #' + p.id + ' — ' + esc(p.nome) + ' ' +
              seloStatus(p.status) + '</h3><p class="mudo">' + esc(p.clienteNome) + '</p>' +
              itens + entregar + '</div>';
          }).join('')
        : '<div class="cartao"><p>Fila vazia. Respira, toma uma água. 💧</p></div>';

      app.querySelectorAll('[data-item]').forEach(function (b) {
        b.onclick = function () {
          var partes = b.dataset.item.split(':');
          api('setitemstatus', {
            orderId: Number(partes[0]), itemIndex: Number(partes[1]), status: partes[2]
          }).then(vistaFila).catch(function (e) { alert(e.message); });
        };
      });
      app.querySelectorAll('[data-entregar]').forEach(function (b) {
        b.onclick = function () {
          api('setorderstatus', { orderId: Number(b.dataset.entregar), status: 'entregue' })
            .then(vistaFila).catch(function (e) { alert(e.message); });
        };
      });
    }).catch(mostrarErro);
  }

  /* ============================================================
     Telas do dono: painel, cardápio, informações da casa
     ============================================================ */
  function vistaPainel() {
    app.innerHTML = '<h2>📊 Painel do dono</h2><div id="painel"><p class="carregando">Somando o dia…</p></div>';
    api('ownerdashboard', {}).then(function (r) {
      document.getElementById('painel').innerHTML =
        '<div class="numeros">' +
        '<div class="cartao numero"><b>' + r.pedidosHoje + '</b>pedidos hoje</div>' +
        '<div class="cartao numero"><b>' + dinheiro(r.faturamentoHojeCents) + '</b>faturamento de hoje</div>' +
        '<div class="cartao numero"><b>' + (r.porStatus.preparando || 0) + '</b>preparando agora</div>' +
        '<div class="cartao numero"><b>' + (r.porStatus.pronto || 0) + '</b>prontos pra entregar</div>' +
        '</div>' +
        '<div class="grade">' +
        '<section class="cartao"><h3>⭐ Mais pedidos</h3>' +
        (r.maisPedidos.length
          ? '<ol>' + r.maisPedidos.map(function (i) {
              return '<li>' + esc(i.nome) + ' — ' + i.quantidade + '×</li>';
            }).join('') + '</ol>'
          : '<p class="mudo">Ainda sem pedidos.</p>') + '</section>' +
        '<section class="cartao"><h3>⚠️ Alertas de estoque</h3>' +
        (r.alertasEstoque.length
          ? r.alertasEstoque.map(function (i) {
              return '<div class="comanda-linha"><span>' + esc(i.nome) + '</span><b>' +
                i.stockQty + ' (mín. ' + i.minStock + ')</b></div>';
            }).join('')
          : '<p class="mudo">Estoque tranquilo.</p>') + '</section>' +
        '<section class="cartao"><h3>📅 Últimos 7 dias</h3>' +
        r.ultimos7Dias.map(function (d) {
          return '<div class="comanda-linha"><span>' + esc(d.dia) + '</span><b>' +
            dinheiro(d.totalCents) + '</b></div>';
        }).join('') + '</section></div>';
    }).catch(mostrarErro);
  }

  function vistaCardapio() {
    var linhas = catalogo.map(function (i) {
      return '<div class="comanda-linha"><span><b>' + esc(i.name) + '</b> ' +
        '<small>(' + esc(i.category) + ')</small></span>' +
        '<span><input type="number" step="0.50" min="0" id="preco-' + i.id + '" value="' +
        ((i.priceCents || 0) / 100).toFixed(2) + '" style="width:110px;display:inline-block"> ' +
        '<button class="botao claro" data-salvar-preco="' + i.id + '">Salvar</button> ' +
        '<button class="botao claro" data-alternar-item="' + i.id + '">' +
        (i.active ? 'Pausar' : 'Ativar') + '</button></span></div>';
    }).join('');
    app.innerHTML = '<h2>📋 Cardápio e preços</h2>' +
      '<section class="cartao">' + linhas + '</section>' +
      '<section class="cartao"><h3>➕ Item novo</h3><div id="recadoItem"></div>' +
      '<label>Nome<input id="novoNome"></label>' +
      '<label>Categoria<select id="novoCategoria">' +
      window.ZB_DADOS.categorias.map(function (c) {
        return '<option value="' + c.key + '">' + esc(c.nome) + '</option>';
      }).join('') + '</select></label>' +
      '<label>Preço (R$)<input id="novoPreco" type="number" step="0.50" min="0"></label>' +
      '<label>Estoque inicial<input id="novoEstoque" type="number" min="0" value="20"></label>' +
      '<div class="linha-botoes"><button class="botao" id="adicionarItem">Adicionar ao cardápio</button></div></section>';

    app.querySelectorAll('[data-salvar-preco]').forEach(function (b) {
      b.onclick = function () {
        var id = Number(b.dataset.salvarPreco);
        var valor = document.getElementById('preco-' + id).value;
        if (valor === '') { alert('Preço em branco não salva.'); return; }
        api('updateingredient', { ingredientId: id, priceCents: Math.round(Number(valor) * 100) })
          .then(recarregar).catch(function (e) { alert(e.message); });
      };
    });
    app.querySelectorAll('[data-alternar-item]').forEach(function (b) {
      b.onclick = function () {
        var i = catalogo.find(function (x) { return x.id === Number(b.dataset.alternarItem); });
        api('updateingredient', { ingredientId: i.id, active: !i.active })
          .then(recarregar).catch(function (e) { alert(e.message); });
      };
    });
    document.getElementById('adicionarItem').onclick = function () {
      api('addingredient', {
        name: document.getElementById('novoNome').value,
        category: document.getElementById('novoCategoria').value,
        priceCents: Math.round(Number(document.getElementById('novoPreco').value || 0) * 100),
        stockQty: Number(document.getElementById('novoEstoque').value || 0)
      }).then(recarregar).catch(function (e) {
        document.getElementById('recadoItem').innerHTML =
          '<p class="erro">' + esc(e.message) + '</p>';
      });
    };
  }

  function vistaCasa() {
    app.innerHTML = '<h2>🏠 Informações da casa</h2><section class="cartao">' +
      '<div id="recadoCasa"></div>' +
      '<label>Sobre nós<textarea id="casaSobre" rows="4">' + esc(casa.about) + '</textarea></label>' +
      casa.addresses.map(function (a, i) {
        return '<label>Unidade ' + (i + 1) + ' — nome<input id="casaNome' + i + '" value="' + esc(a.name) + '"></label>' +
          '<label>Endereço<input id="casaEndereco' + i + '" value="' + esc(a.address) + '"></label>' +
          '<label>Horários<input id="casaHorario' + i + '" value="' + esc(a.hours) + '"></label>';
      }).join('') +
      '<label>Telefone<input id="casaTelefone" value="' + esc(casa.phone) + '"></label>' +
      '<label>WhatsApp<input id="casaWhatsapp" value="' + esc(casa.whatsapp) + '"></label>' +
      '<label>E-mail<input id="casaEmail" value="' + esc(casa.email) + '"></label>' +
      '<label>Instagram<input id="casaInstagram" value="' + esc(casa.instagram) + '"></label>' +
      '<div class="linha-botoes"><button class="botao" id="salvarCasa">Salvar informações</button></div></section>';
    document.getElementById('salvarCasa').onclick = function () {
      var settings = {
        about: document.getElementById('casaSobre').value,
        addresses: casa.addresses.map(function (_, i) {
          return {
            name: document.getElementById('casaNome' + i).value,
            address: document.getElementById('casaEndereco' + i).value,
            hours: document.getElementById('casaHorario' + i).value
          };
        }),
        phone: document.getElementById('casaTelefone').value,
        whatsapp: document.getElementById('casaWhatsapp').value,
        email: document.getElementById('casaEmail').value,
        instagram: document.getElementById('casaInstagram').value
      };
      api('updatesettings', { settings: settings }).then(function (r) {
        casa = r.settings;
        document.getElementById('recadoCasa').innerHTML =
          '<p class="aviso">Informações salvas e já valendo no site.</p>';
      }).catch(function (e) {
        document.getElementById('recadoCasa').innerHTML =
          '<p class="erro">' + esc(e.message) + '</p>';
      });
    };
  }

  /* ============================================================
     Financeiro, compras e estoque
     ============================================================ */
  function vistaCaixa() {
    app.innerHTML = '<h2>💵 Caixa</h2><div id="caixa"><p class="carregando">Contando…</p></div>';
    api('finance', {}).then(function (r) {
      document.getElementById('caixa').innerHTML =
        '<div class="numeros">' +
        '<div class="cartao numero"><b>' + dinheiro(r.resumo.entradasDiaCents) + '</b>entradas de hoje</div>' +
        '<div class="cartao numero"><b>' + dinheiro(r.resumo.saidasDiaCents) + '</b>saídas de hoje</div>' +
        '<div class="cartao numero"><b>' + dinheiro(r.resumo.saldoCents) + '</b>saldo geral</div></div>' +
        '<section class="cartao"><h3>Lançamento manual</h3><div id="recadoCaixa"></div>' +
        '<label>Tipo<select id="caixaTipo"><option value="entrada">Entrada</option>' +
        '<option value="saida">Saída</option></select></label>' +
        '<label>Descrição<input id="caixaDescricao" placeholder="Ex.: gás da chapa"></label>' +
        '<label>Valor (R$)<input id="caixaValor" type="number" step="0.50" min="0"></label>' +
        '<div class="linha-botoes"><button class="botao" id="lancarCaixa">Lançar</button></div></section>' +
        '<section class="cartao"><h3>Últimos lançamentos</h3>' +
        (r.lancamentos.length ? r.lancamentos.map(function (l) {
          return '<div class="comanda-linha"><span>' + (l.tipo === 'entrada' ? '⬆️' : '⬇️') + ' ' +
            esc(l.descricao) + ' <small>' + new Date(l.criadoEm).toLocaleString('pt-BR') + '</small></span>' +
            '<b>' + (l.tipo === 'entrada' ? '+' : '−') + dinheiro(l.valorCents) + '</b></div>';
        }).join('') : '<p class="mudo">Nada lançado ainda.</p>') + '</section>';
      document.getElementById('lancarCaixa').onclick = function () {
        api('financeadd', {
          tipo: document.getElementById('caixaTipo').value,
          descricao: document.getElementById('caixaDescricao').value,
          valorCents: Math.round(Number(document.getElementById('caixaValor').value || 0) * 100)
        }).then(vistaCaixa).catch(function (e) {
          document.getElementById('recadoCaixa').innerHTML =
            '<p class="erro">' + esc(e.message) + '</p>';
        });
      };
    }).catch(mostrarErro);
  }

  function vistaCompras() {
    app.innerHTML = '<h2>🛒 Compras e fornecedores</h2><div id="compras"><p class="carregando">Buscando…</p></div>';
    api('supplies', {}).then(function (r) {
      document.getElementById('compras').innerHTML =
        '<section class="cartao"><h3>Fornecedores</h3>' +
        r.fornecedores.map(function (f) {
          return '<div class="comanda-linha"><span><b>' + esc(f.name) + '</b><br><small>' +
            esc(f.contact) + ' · ' + esc(f.notes) + '</small></span></div>';
        }).join('') +
        '<h3>➕ Fornecedor novo</h3><div id="recadoFornecedor"></div>' +
        '<label>Nome<input id="fornNome"></label>' +
        '<label>Contato<input id="fornContato"></label>' +
        '<label>Observação<input id="fornObs"></label>' +
        '<div class="linha-botoes"><button class="botao secundario" id="adicionarFornecedor">Cadastrar</button></div></section>' +

        '<section class="cartao"><h3>📦 Pedido de compra novo</h3><div id="recadoCompra"></div>' +
        '<label>Fornecedor<select id="compraFornecedor">' +
        r.fornecedores.map(function (f) {
          return '<option value="' + f.id + '">' + esc(f.name) + '</option>';
        }).join('') + '</select></label>' +
        '<label>Ingrediente<select id="compraIngrediente">' +
        catalogo.map(function (i) {
          return '<option value="' + i.id + '">' + esc(i.name) + '</option>';
        }).join('') + '</select></label>' +
        '<label>Quantidade<input id="compraQuantidade" type="number" min="1" value="20"></label>' +
        '<label>Custo total (R$)<input id="compraCusto" type="number" step="0.50" min="0"></label>' +
        '<div class="linha-botoes"><button class="botao" id="criarCompra">Criar pedido</button></div></section>' +

        '<section class="cartao"><h3>Pedidos de compra</h3>' +
        (r.compras.length ? r.compras.map(function (c) {
          var botoes = c.status === 'pendente'
            ? '<button class="botao" data-receber="' + c.id + '">Receber</button> ' +
              '<button class="botao claro" data-cancelar-compra="' + c.id + '">Cancelar</button>'
            : '<span class="selo">' + esc(c.status) + '</span>';
          return '<div class="comanda-linha"><span>#' + c.id + ' · ' + c.quantidade + '× ' +
            esc(c.ingredienteNome) + '<br><small>' + esc(c.fornecedorNome) + ' · ' +
            dinheiro(c.custoCents) + '</small></span><span>' + botoes + '</span></div>';
        }).join('') : '<p class="mudo">Nenhum pedido de compra ainda.</p>') + '</section>';

      document.getElementById('adicionarFornecedor').onclick = function () {
        api('addsupplier', {
          name: document.getElementById('fornNome').value,
          contact: document.getElementById('fornContato').value,
          notes: document.getElementById('fornObs').value
        }).then(vistaCompras).catch(function (e) {
          document.getElementById('recadoFornecedor').innerHTML =
            '<p class="erro">' + esc(e.message) + '</p>';
        });
      };
      document.getElementById('criarCompra').onclick = function () {
        api('createpurchase', {
          fornecedorId: Number(document.getElementById('compraFornecedor').value),
          ingredienteId: Number(document.getElementById('compraIngrediente').value),
          quantidade: Number(document.getElementById('compraQuantidade').value),
          custoCents: Math.round(Number(document.getElementById('compraCusto').value || 0) * 100)
        }).then(vistaCompras).catch(function (e) {
          document.getElementById('recadoCompra').innerHTML =
            '<p class="erro">' + esc(e.message) + '</p>';
        });
      };
      app.querySelectorAll('[data-receber]').forEach(function (b) {
        b.onclick = function () {
          api('setpurchasestatus', { purchaseId: Number(b.dataset.receber), status: 'recebido' })
            .then(recarregar).catch(function (e) { alert(e.message); });
        };
      });
      app.querySelectorAll('[data-cancelar-compra]').forEach(function (b) {
        b.onclick = function () {
          api('setpurchasestatus', { purchaseId: Number(b.dataset.cancelarCompra), status: 'cancelado' })
            .then(vistaCompras).catch(function (e) { alert(e.message); });
        };
      });
    }).catch(mostrarErro);
  }

  function vistaEstoque() {
    var linhas = catalogo.map(function (i) {
      var alerta = i.stockQty != null && i.stockQty <= i.minStock;
      return '<div class="comanda-linha"><span><b>' + esc(i.name) + '</b>' +
        (alerta ? ' ⚠️ abaixo do mínimo' : '') + '</span>' +
        '<span>Qtd <input type="number" min="0" id="est-qtd-' + i.id + '" value="' + (i.stockQty || 0) +
        '" style="width:80px;display:inline-block"> Mín. ' +
        '<input type="number" min="0" id="est-min-' + i.id + '" value="' + (i.minStock || 0) +
        '" style="width:70px;display:inline-block"> ' +
        '<button class="botao claro" data-salvar-estoque="' + i.id + '">Salvar</button></span></div>';
    }).join('');
    app.innerHTML = '<h2>📦 Estoque</h2><p class="mudo">Contagem, perda e reposição manual. ' +
      'Pedido enviado dá baixa sozinho; compra recebida entra sozinha.</p>' +
      '<section class="cartao">' + linhas + '</section>';
    app.querySelectorAll('[data-salvar-estoque]').forEach(function (b) {
      b.onclick = function () {
        var id = Number(b.dataset.salvarEstoque);
        api('stockadjust', {
          ingredientId: id,
          stockQty: Number(document.getElementById('est-qtd-' + id).value),
          minStock: Number(document.getElementById('est-min-' + id).value)
        }).then(recarregar).catch(function (e) { alert(e.message); });
      };
    });
  }

  /* ============================================================
     Sobre, endereços e contato (menu lateral)
     ============================================================ */
  function vistaSobre() {
    app.innerHTML = '<section class="hero"><div class="mascote-grande">' +
      window.ZB_MASCOTE.desenhar(null) + '</div><div><h1>Sobre nós</h1></div></section>' +
      '<section class="cartao"><p>' + esc(casa.about) + '</p></section>';
  }
  function vistaEnderecos() {
    app.innerHTML = '<h2>📍 Endereços</h2><div class="grade">' +
      casa.addresses.map(function (a) {
        return '<section class="cartao"><h3>' + esc(a.name) + '</h3><p>' + esc(a.address) +
          '</p><p class="mudo">🕐 ' + esc(a.hours) + '</p></section>';
      }).join('') + '</div>';
  }
  function vistaContato() {
    app.innerHTML = '<h2>📞 Contato</h2><section class="cartao">' +
      '<div class="comanda-linha"><span>Telefone</span><b>' + esc(casa.phone) + '</b></div>' +
      '<div class="comanda-linha"><span>WhatsApp</span><b>' + esc(casa.whatsapp) + '</b></div>' +
      '<div class="comanda-linha"><span>E-mail</span><b>' + esc(casa.email) + '</b></div>' +
      '<div class="comanda-linha"><span>Instagram</span><b>' + esc(casa.instagram) + '</b></div>' +
      '</section>';
  }

  function vistaJogo() {
    app.innerHTML = '<div id="jogo"></div>';
    pararJogo = window.ZB_JOGO.iniciar(
      document.getElementById('jogo'), api, esc, catalogo, usuario);
  }

  function mostrarErro(e) {
    app.innerHTML = '<div class="cartao"><p class="erro">' + esc(e.message) + '</p></div>';
  }

  /* ---------- desenho geral ---------- */
  var VISTAS = {
    montar: vistaMontar, entrar: vistaEntrar, conta: vistaConta,
    pedidos: vistaPedidos, fila: vistaFila, painel: vistaPainel,
    cardapio: vistaCardapio, casa: vistaCasa, caixa: vistaCaixa,
    compras: vistaCompras, estoque: vistaEstoque, jogo: vistaJogo,
    sobre: vistaSobre, enderecos: vistaEnderecos, contato: vistaContato
  };

  function desenhar() {
    if (pararJogo) { pararJogo(); pararJogo = null; }
    if (vistasPermitidas().indexOf(vista) < 0) vista = telaInicial();
    desenharTopo();
    VISTAS[vista]();
    // Volta pra mesma altura de rolagem daquela tela (nada de topo forçado).
    var altura = rolagemPorVista[vista] || 0;
    requestAnimationFrame(function () { window.scrollTo(0, altura); });
  }

  window.addEventListener('scroll', function () {
    rolagemPorVista[vista] = window.scrollY;
  }, { passive: true });
  window.addEventListener('beforeunload', function () {
    rolagemPorVista[vista] = window.scrollY;
    localStorage.setItem('zb-v2-rolagem', JSON.stringify(rolagemPorVista));
    localStorage.setItem('zb-v2-vista', vista);
  });

  function recarregar() {
    api('bootstrap', {}).then(function (r) {
      catalogo = r.catalog;
      casa = r.settings;
      usuario = r.user;
      desenhar();
    }).catch(function () {
      // Sem servidor por perto, o site abre com os dados embutidos.
      desenhar();
    });
  }

  // Primeira pintura imediata com os dados embutidos; o bootstrap
  // atualiza por trás (preços, sessão, informações da casa).
  desenhar();
  recarregar();
})();
