/* ============================================================
   Zé Burger — backend local (navegador)
   Simula no localStorage o mesmo servidor da versão PHP/MySQL:
   mesmas ações, mesma matriz de acesso. Serve para abrir o site
   no VS Code / Live Server e para hospedagem só de arquivos.
   Na hospedagem com PHP, quem responde é o api.php.
   ============================================================ */
(function () {
  'use strict';

  var CHAVE = 'zb-v2-banco';

  // Contas da equipe que nascem com o site (PIN de demonstração).
  var CONTAS_EQUIPE = [
    { username: 'ze',         name: 'Zé, o dono',  role: 'dono' },
    { username: 'cozinha',    name: 'Rafa da Chapa', role: 'cozinha' },
    { username: 'bar',        name: 'Bia do Bar',  role: 'bar' },
    { username: 'financeiro', name: 'Fê do Caixa', role: 'financeiro' },
    { username: 'compras',    name: 'Caio Compras', role: 'compras' },
    { username: 'estoque',    name: 'Eva Estoque', role: 'estoque' },
    { username: 'maria',      name: 'Maria Cliente', role: 'cliente' }
  ];
  var PIN_DEMO = '1234';

  // Quais categorias vão para cada estação de preparo.
  var ESTACAO_DA_CATEGORIA = {
    pao: 'cozinha', blend: 'cozinha', queijo: 'cozinha',
    acompanhamento: 'cozinha', molho: 'cozinha', porcao: 'cozinha',
    bebida: 'bar', shake: 'bar'
  };

  function bancoInicial() {
    var dados = window.ZB_DADOS;
    return {
      catalogo: JSON.parse(JSON.stringify(dados.catalogo)),
      casa: JSON.parse(JSON.stringify(dados.casa)),
      fornecedores: JSON.parse(JSON.stringify(dados.fornecedores)),
      usuarios: CONTAS_EQUIPE.map(function (c, i) {
        return { id: i + 1, username: c.username, name: c.name, role: c.role, pin: PIN_DEMO, avatar: null };
      }),
      sessoes: {},          // token -> id do usuário
      pedidos: [],          // {id, clienteId, nome, itens:[], totalCents, status, criadoEm}
      compras: [],          // {id, fornecedorId, ingredienteId, quantidade, custoCents, status, criadoEm}
      caixa: [],            // {id, tipo, descricao, valorCents, criadoEm}
      ranking: [],          // {nome, pontos, avatar, criadoEm}
      proximoPedido: 101,
      proximaCompra: 1,
      proximoLancamento: 1,
      proximoUsuario: CONTAS_EQUIPE.length + 1,
      proximoIngrediente: dados.catalogo.length + 1,
      proximoFornecedor: dados.fornecedores.length + 1
    };
  }

  function carregar() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      if (bruto) return JSON.parse(bruto);
    } catch (e) { /* localStorage indisponível: começa do zero */ }
    return bancoInicial();
  }

  function salvar(banco) {
    try { localStorage.setItem(CHAVE, JSON.stringify(banco)); } catch (e) { /* segue sem salvar */ }
  }

  function erro(mensagem) { throw new Error(mensagem); }

  function usuarioDaSessao(banco, token) {
    var id = token && banco.sessoes[token];
    if (!id) return null;
    return banco.usuarios.find(function (u) { return u.id === id; }) || null;
  }

  function usuarioPublico(u) {
    if (!u) return null;
    return { id: u.id, username: u.username, name: u.name, role: u.role, avatar: u.avatar || null };
  }

  function exigirPapel(u, papeis, mensagem) {
    if (!u) erro('Entra na tua conta primeiro.');
    if (papeis.indexOf(u.role) < 0) erro(mensagem || 'Essa área não é do teu acesso.');
  }

  function itemDoCatalogo(banco, chaveOuId) {
    return banco.catalogo.find(function (i) {
      return i.key === chaveOuId || i.id === chaveOuId;
    });
  }

  // Catálogo como cada papel pode ver: chapa/bar/financeiro não veem
  // preço; estoque só aparece para dono, estoque e compras.
  function catalogoPara(banco, papel) {
    return banco.catalogo.filter(function (i) { return i.active; }).map(function (i) {
      var copia = { id: i.id, key: i.key, name: i.name, category: i.category, active: i.active };
      if (['visitante', 'cliente', 'dono'].indexOf(papel) >= 0) copia.priceCents = i.priceCents;
      if (['dono', 'estoque', 'compras'].indexOf(papel) >= 0) {
        copia.stockQty = i.stockQty;
        copia.minStock = i.minStock;
      }
      return copia;
    });
  }

  function lancarCaixa(banco, tipo, descricao, valorCents) {
    banco.caixa.push({
      id: banco.proximoLancamento++, tipo: tipo, descricao: descricao,
      valorCents: valorCents, criadoEm: new Date().toISOString()
    });
  }

  function statusDoPedido(pedido) {
    var itens = pedido.itens;
    if (pedido.status === 'entregue' || pedido.status === 'cancelado') return pedido.status;
    if (itens.every(function (i) { return i.status === 'pronto'; })) return 'pronto';
    if (itens.some(function (i) { return i.status !== 'aguardando'; })) return 'preparando';
    return 'aguardando';
  }

  function pedidoPublico(banco, pedido, comPreco) {
    var cliente = banco.usuarios.find(function (u) { return u.id === pedido.clienteId; });
    var copia = {
      id: pedido.id,
      nome: pedido.nome,
      clienteNome: cliente ? cliente.name : 'Cliente',
      clienteAvatar: cliente ? cliente.avatar : null,
      status: statusDoPedido(pedido),
      criadoEm: pedido.criadoEm,
      itens: pedido.itens.map(function (i, indice) {
        var item = { indice: indice, nome: i.nome, categoria: i.categoria, estacao: i.estacao, status: i.status };
        if (comPreco) item.precoCents = i.precoCents;
        return item;
      })
    };
    if (comPreco) copia.totalCents = pedido.totalCents;
    return copia;
  }

  /* ---------------- Ações (mesmos nomes do api.php) ---------------- */
  var acoes = {

    bootstrap: function (banco, dados, u) {
      return {
        ok: true,
        catalog: catalogoPara(banco, u ? u.role : 'visitante'),
        settings: banco.casa,
        user: usuarioPublico(u)
      };
    },

    register: function (banco, dados) {
      var username = String(dados.username || '').trim().toLowerCase();
      var name = String(dados.name || '').trim();
      var pin = String(dados.pin || '');
      if (username.length < 3) erro('Escolhe um usuário com pelo menos 3 letras.');
      if (!name) erro('Como a gente te chama? Coloca teu nome.');
      if (pin.length < 4) erro('O PIN precisa de pelo menos 4 números.');
      if (banco.usuarios.some(function (x) { return x.username === username; })) {
        erro('Esse usuário já existe. Tenta outro.');
      }
      var novo = {
        id: banco.proximoUsuario++, username: username, name: name,
        role: 'cliente', pin: pin, avatar: dados.avatar || null
      };
      banco.usuarios.push(novo);
      var token = 'zb-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      banco.sessoes[token] = novo.id;
      return { ok: true, token: token, user: usuarioPublico(novo) };
    },

    login: function (banco, dados) {
      var username = String(dados.username || '').trim().toLowerCase();
      var pin = String(dados.pin || '');
      var u = banco.usuarios.find(function (x) { return x.username === username; });
      if (!u || u.pin !== pin) erro('Usuário ou PIN não bate. Confere e tenta de novo.');
      var token = 'zb-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      banco.sessoes[token] = u.id;
      return { ok: true, token: token, user: usuarioPublico(u) };
    },

    logout: function (banco, dados) {
      if (dados.token) delete banco.sessoes[dados.token];
      return { ok: true };
    },

    updateavatar: function (banco, dados, u) {
      exigirPapel(u, ['cliente', 'dono', 'cozinha', 'bar', 'financeiro', 'compras', 'estoque']);
      u.avatar = dados.avatar || null;
      return { ok: true, user: usuarioPublico(u) };
    },

    // Cliente envia o pedido: separa chapa/bar, baixa estoque, lança no caixa.
    // Equipe não faz pedido, só recebe.
    placeorder: function (banco, dados, u) {
      exigirPapel(u, ['cliente'], 'Conta da equipe não faz pedido: quem pede é o cliente.');
      var camadas = Array.isArray(dados.camadas) ? dados.camadas : [];
      var extras = Array.isArray(dados.extras) ? dados.extras : [];
      var chaves = camadas.concat(extras);
      if (!chaves.length) erro('Monta um lanche ou escolhe algo da comanda primeiro.');
      if (chaves.length > 60) erro('Pedido grande demais de uma vez. Divide em dois.');
      var temPao = camadas.some(function (k) { var i = itemDoCatalogo(banco, k); return i && i.category === 'pao'; });
      var temBlend = camadas.some(function (k) { var i = itemDoCatalogo(banco, k); return i && i.category === 'blend'; });
      if (camadas.length && (!temPao || !temBlend)) erro('Lanche precisa de pão e blend pra sair da chapa.');

      var itens = chaves.map(function (chave) {
        var i = itemDoCatalogo(banco, chave);
        if (!i || !i.active) erro('Um item do pedido saiu do cardápio. Revisa a comanda.');
        return {
          key: i.key, nome: i.name, categoria: i.category,
          estacao: ESTACAO_DA_CATEGORIA[i.category] || 'cozinha',
          precoCents: i.priceCents, status: 'aguardando'
        };
      });

      itens.forEach(function (i) {
        var estoque = itemDoCatalogo(banco, i.key);
        estoque.stockQty = Math.max(0, estoque.stockQty - 1);
      });

      var total = itens.reduce(function (s, i) { return s + i.precoCents; }, 0);
      var pedido = {
        id: banco.proximoPedido++, clienteId: u.id,
        nome: String(dados.nome || 'Meu lanche').slice(0, 60),
        itens: itens, totalCents: total, status: 'aguardando',
        criadoEm: new Date().toISOString()
      };
      banco.pedidos.push(pedido);
      lancarCaixa(banco, 'entrada', 'Pedido #' + pedido.id + ' — ' + pedido.nome, total);
      return { ok: true, order: pedidoPublico(banco, pedido, true) };
    },

    myorders: function (banco, dados, u) {
      exigirPapel(u, ['cliente', 'dono']);
      var lista = banco.pedidos.filter(function (p) {
        return u.role === 'dono' || p.clienteId === u.id;
      });
      return {
        ok: true,
        orders: lista.slice(-30).reverse().map(function (p) { return pedidoPublico(banco, p, true); })
      };
    },

    stationqueue: function (banco, dados, u) {
      var estacao = dados.estacao === 'bar' ? 'bar' : 'cozinha';
      exigirPapel(u, [estacao, 'dono'], 'Essa fila não é da tua estação.');
      var fila = banco.pedidos
        .filter(function (p) {
          return ['aguardando', 'preparando', 'pronto'].indexOf(statusDoPedido(p)) >= 0 &&
            p.itens.some(function (i) { return i.estacao === estacao; });
        })
        .map(function (p) {
          var copia = pedidoPublico(banco, p, false);
          copia.itens = copia.itens.filter(function (i) { return i.estacao === estacao; });
          return copia;
        });
      return { ok: true, estacao: estacao, orders: fila };
    },

    setitemstatus: function (banco, dados, u) {
      exigirPapel(u, ['cozinha', 'bar', 'dono']);
      var pedido = banco.pedidos.find(function (p) { return p.id === dados.orderId; });
      if (!pedido) erro('Pedido não encontrado.');
      if (pedido.status === 'entregue' || pedido.status === 'cancelado') erro('Esse pedido já foi encerrado.');
      var item = pedido.itens[dados.itemIndex];
      if (!item) erro('Item não encontrado na comanda.');
      if (u.role !== 'dono' && item.estacao !== u.role) erro('Esse item é da outra estação.');
      if (['aguardando', 'preparando', 'pronto'].indexOf(dados.status) < 0) erro('Status inválido.');
      item.status = dados.status;
      return { ok: true, order: pedidoPublico(banco, pedido, false) };
    },

    setorderstatus: function (banco, dados, u) {
      exigirPapel(u, ['cliente', 'cozinha', 'bar', 'dono']);
      var pedido = banco.pedidos.find(function (p) { return p.id === dados.orderId; });
      if (!pedido) erro('Pedido não encontrado.');
      if (dados.status === 'entregue') {
        exigirPapel(u, ['cozinha', 'bar', 'dono'], 'Quem entrega é a equipe.');
        if (statusDoPedido(pedido) !== 'pronto') erro('Ainda tem item preparando.');
        pedido.status = 'entregue';
      } else if (dados.status === 'cancelado') {
        var podeCancelar = u.role === 'dono' ||
          (u.role === 'cliente' && pedido.clienteId === u.id && statusDoPedido(pedido) === 'aguardando');
        if (!podeCancelar) erro('Esse pedido já entrou no preparo e não cancela mais.');
        pedido.status = 'cancelado';
        pedido.itens.forEach(function (i) {
          var estoque = itemDoCatalogo(banco, i.key);
          if (estoque) estoque.stockQty += 1;
        });
        lancarCaixa(banco, 'saida', 'Estorno do pedido #' + pedido.id, pedido.totalCents);
      } else {
        erro('Status inválido.');
      }
      return { ok: true, order: pedidoPublico(banco, pedido, u.role !== 'cozinha' && u.role !== 'bar') };
    },

    ownerdashboard: function (banco, dados, u) {
      exigirPapel(u, ['dono'], 'O painel geral é do dono.');
      var hoje = new Date().toDateString();
      var pedidosHoje = banco.pedidos.filter(function (p) {
        return new Date(p.criadoEm).toDateString() === hoje && p.status !== 'cancelado';
      });
      var porStatus = {};
      banco.pedidos.forEach(function (p) {
        var s = statusDoPedido(p);
        porStatus[s] = (porStatus[s] || 0) + 1;
      });
      var contagem = {};
      banco.pedidos.forEach(function (p) {
        if (p.status === 'cancelado') return;
        p.itens.forEach(function (i) { contagem[i.nome] = (contagem[i.nome] || 0) + 1; });
      });
      var maisPedidos = Object.keys(contagem)
        .map(function (nome) { return { nome: nome, quantidade: contagem[nome] }; })
        .sort(function (a, b) { return b.quantidade - a.quantidade; }).slice(0, 5);
      var alertas = banco.catalogo
        .filter(function (i) { return i.active && i.stockQty <= i.minStock; })
        .map(function (i) { return { nome: i.name, stockQty: i.stockQty, minStock: i.minStock }; });
      var ultimos7 = [];
      for (var d = 6; d >= 0; d--) {
        var dia = new Date(Date.now() - d * 86400000);
        var totalDia = banco.caixa
          .filter(function (l) {
            return l.tipo === 'entrada' && new Date(l.criadoEm).toDateString() === dia.toDateString();
          })
          .reduce(function (s, l) { return s + l.valorCents; }, 0);
        ultimos7.push({ dia: dia.toLocaleDateString('pt-BR', { weekday: 'short' }), totalCents: totalDia });
      }
      return {
        ok: true,
        pedidosHoje: pedidosHoje.length,
        faturamentoHojeCents: pedidosHoje.reduce(function (s, p) { return s + p.totalCents; }, 0),
        porStatus: porStatus, maisPedidos: maisPedidos,
        alertasEstoque: alertas, ultimos7Dias: ultimos7
      };
    },

    finance: function (banco, dados, u) {
      exigirPapel(u, ['financeiro', 'dono'], 'O caixa é do financeiro.');
      var hoje = new Date().toDateString();
      function soma(tipo, filtro) {
        return banco.caixa
          .filter(function (l) { return l.tipo === tipo && filtro(l); })
          .reduce(function (s, l) { return s + l.valorCents; }, 0);
      }
      var doDia = function (l) { return new Date(l.criadoEm).toDateString() === hoje; };
      var daSemana = function (l) { return Date.now() - new Date(l.criadoEm) < 7 * 86400000; };
      return {
        ok: true,
        lancamentos: banco.caixa.slice(-40).reverse(),
        resumo: {
          entradasDiaCents: soma('entrada', doDia), saidasDiaCents: soma('saida', doDia),
          entradasSemanaCents: soma('entrada', daSemana), saidasSemanaCents: soma('saida', daSemana),
          saldoCents: soma('entrada', function () { return true; }) - soma('saida', function () { return true; })
        }
      };
    },

    financeadd: function (banco, dados, u) {
      exigirPapel(u, ['financeiro', 'dono'], 'O caixa é do financeiro.');
      var valor = Math.round(Number(dados.valorCents) || 0);
      if (valor <= 0) erro('Coloca um valor maior que zero.');
      if (['entrada', 'saida'].indexOf(dados.tipo) < 0) erro('Tipo inválido.');
      lancarCaixa(banco, dados.tipo, String(dados.descricao || 'Lançamento manual').slice(0, 80), valor);
      return { ok: true };
    },

    supplies: function (banco, dados, u) {
      exigirPapel(u, ['compras', 'estoque', 'dono'], 'Compras é da área de compras.');
      return {
        ok: true,
        fornecedores: banco.fornecedores,
        compras: banco.compras.slice(-30).reverse().map(function (c) {
          var f = banco.fornecedores.find(function (x) { return x.id === c.fornecedorId; });
          var i = itemDoCatalogo(banco, c.ingredienteId);
          return {
            id: c.id, fornecedorNome: f ? f.name : '—', ingredienteNome: i ? i.name : '—',
            quantidade: c.quantidade, custoCents: c.custoCents, status: c.status, criadoEm: c.criadoEm
          };
        })
      };
    },

    addsupplier: function (banco, dados, u) {
      exigirPapel(u, ['compras', 'dono'], 'Compras é da área de compras.');
      var name = String(dados.name || '').trim();
      if (!name) erro('Coloca o nome do fornecedor.');
      banco.fornecedores.push({
        id: banco.proximoFornecedor++, name: name,
        contact: String(dados.contact || '').slice(0, 80),
        notes: String(dados.notes || '').slice(0, 120)
      });
      return { ok: true };
    },

    createpurchase: function (banco, dados, u) {
      exigirPapel(u, ['compras', 'dono'], 'Compras é da área de compras.');
      var quantidade = Math.round(Number(dados.quantidade) || 0);
      var custo = Math.round(Number(dados.custoCents) || 0);
      if (quantidade <= 0) erro('Quantidade precisa ser maior que zero.');
      if (!itemDoCatalogo(banco, dados.ingredienteId)) erro('Ingrediente não encontrado.');
      banco.compras.push({
        id: banco.proximaCompra++, fornecedorId: dados.fornecedorId,
        ingredienteId: dados.ingredienteId, quantidade: quantidade,
        custoCents: custo, status: 'pendente', criadoEm: new Date().toISOString()
      });
      return { ok: true };
    },

    setpurchasestatus: function (banco, dados, u) {
      var compra = banco.compras.find(function (c) { return c.id === dados.purchaseId; });
      if (!compra) erro('Pedido de compra não encontrado.');
      if (compra.status !== 'pendente') erro('Esse pedido de compra já foi encerrado.');
      if (dados.status === 'recebido') {
        exigirPapel(u, ['compras', 'estoque', 'dono']);
        var item = itemDoCatalogo(banco, compra.ingredienteId);
        if (item) item.stockQty += compra.quantidade;
        if (compra.custoCents > 0) lancarCaixa(banco, 'saida', 'Compra #' + compra.id, compra.custoCents);
        compra.status = 'recebido';
      } else if (dados.status === 'cancelado') {
        exigirPapel(u, ['compras', 'dono']);
        compra.status = 'cancelado';
      } else {
        erro('Status inválido.');
      }
      return { ok: true };
    },

    stockadjust: function (banco, dados, u) {
      exigirPapel(u, ['estoque', 'dono'], 'A contagem é do estoque.');
      var item = itemDoCatalogo(banco, dados.ingredientId);
      if (!item) erro('Ingrediente não encontrado.');
      item.stockQty = Math.max(0, Math.round(Number(dados.stockQty) || 0));
      item.minStock = Math.max(0, Math.round(Number(dados.minStock) || 0));
      return { ok: true };
    },

    addingredient: function (banco, dados, u) {
      exigirPapel(u, ['dono'], 'O cardápio é do dono.');
      var name = String(dados.name || '').trim();
      if (!name) erro('Coloca o nome do item.');
      banco.catalogo.push({
        id: banco.proximoIngrediente++,
        key: 'item-' + Date.now().toString(36),
        name: name, category: dados.category || 'porcao',
        priceCents: Math.max(0, Math.round(Number(dados.priceCents) || 0)),
        stockQty: Math.max(0, Math.round(Number(dados.stockQty) || 0)),
        minStock: 10, active: true
      });
      return { ok: true };
    },

    updateingredient: function (banco, dados, u) {
      exigirPapel(u, ['dono'], 'O cardápio é do dono.');
      var item = itemDoCatalogo(banco, dados.ingredientId);
      if (!item) erro('Item não encontrado.');
      if (dados.name) item.name = String(dados.name).slice(0, 60);
      if (dados.priceCents != null && String(dados.priceCents) !== '') {
        item.priceCents = Math.max(0, Math.round(Number(dados.priceCents) || 0));
      }
      if (dados.active != null) item.active = !!dados.active;
      return { ok: true };
    },

    updatesettings: function (banco, dados, u) {
      exigirPapel(u, ['dono'], 'As informações da casa são do dono.');
      banco.casa = Object.assign({}, banco.casa, dados.settings || {});
      return { ok: true, settings: banco.casa };
    },

    ranking: function (banco) {
      return {
        ok: true,
        ranking: banco.ranking.slice()
          .sort(function (a, b) { return b.pontos - a.pontos; }).slice(0, 10)
      };
    },

    submitscore: function (banco, dados, u) {
      if (u && u.role !== 'cliente') erro('Conta da equipe não joga como cliente.');
      var pontos = Math.max(0, Math.round(Number(dados.pontos) || 0));
      banco.ranking.push({
        nome: u ? u.name : String(dados.nome || 'Visitante').slice(0, 30),
        pontos: pontos, avatar: u ? u.avatar : null,
        criadoEm: new Date().toISOString()
      });
      return { ok: true };
    }
  };

  // Porta de entrada única, igual ao api.php: api('acao', {...}) -> Promise
  window.ZB_API_LOCAL = function (acao, dados) {
    dados = dados || {};
    return new Promise(function (resolve, reject) {
      try {
        var banco = carregar();
        var u = usuarioDaSessao(banco, dados.token);
        if (!acoes[acao]) erro('Ação desconhecida.');
        var resultado = acoes[acao](banco, dados, u);
        salvar(banco);
        resolve(resultado);
      } catch (e) {
        reject(e);
      }
    });
  };
})();
