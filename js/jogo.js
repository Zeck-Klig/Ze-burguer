/* ============================================================
   Zé Burger — jogo Plantão do Zé (estilo Papa's Burgeria)
   Estações: Pedido -> Chapa -> Montagem -> Acompanhamento.
   Cliente chega com comanda, paciência cai, nota por estação,
   gorjeta, combo e ranking. Modo deitado gira o palco por
   dentro da página (o app barra tela cheia) e os controles
   da montagem ficam embaixo, no alcance do polegar.
   ============================================================ */
(function () {
  'use strict';

  var NOMES = ['Júlia', 'Pedro', 'Ana', 'Lucas', 'Maria', 'Rafa', 'Bia', 'Thiago', 'Lara', 'Enzo'];
  var RECEITAS = [
    ['pao-brioche', 'blend-classico', 'queijo-cheddar', 'alface', 'molho-casa'],
    ['pao-gergelim', 'blend-smash', 'queijo-cheddar', 'picles', 'molho-ketchup'],
    ['pao-australiano', 'blend-classico', 'queijo-prato', 'bacon', 'molho-barbecue'],
    ['pao-brioche', 'frango-crispy', 'alface', 'tomate', 'molho-casa'],
    ['pao-integral', 'blend-veggie', 'alface', 'tomate', 'cebola-roxa']
  ];
  var BEBIDAS = ['refri-lata', 'suco-laranja', 'shake-ovomaltine', 'shake-morango', 'cha-gelado'];

  function iniciar(container, api, esc, catalogo, usuario) {
    var itemPorChave = {};
    catalogo.forEach(function (i) { itemPorChave[i.key] = i; });
    function nomeDe(chave) { return itemPorChave[chave] ? itemPorChave[chave].name : chave; }

    var estado = null;
    var relogio = null;

    function novoCliente() {
      var receita = RECEITAS[Math.floor(Math.random() * RECEITAS.length)].slice();
      return {
        nome: NOMES[Math.floor(Math.random() * NOMES.length)],
        receita: receita,
        bebida: BEBIDAS[Math.floor(Math.random() * BEBIDAS.length)],
        paciencia: 100,
        pontoPedido: ['malpassado', 'ao ponto', 'bem passado'][Math.floor(Math.random() * 3)],
        chegou: true
      };
    }

    function comecar() {
      estado = {
        pontos: 0, gorjeta: 0, combo: 0, tempo: 180, pausado: false,
        estacao: 'pedido', clientes: [novoCliente(), novoCliente()],
        selecionado: 0, chapa: [], montagem: [], bebidaPronta: false,
        enchendo: false, servindo: false, mensagem: '', fim: false
      };
      clearInterval(relogio);
      relogio = setInterval(tique, 1000);
      desenhar();
    }

    function tique() {
      if (!estado || estado.pausado || estado.fim) return;
      estado.tempo -= 1;
      estado.clientes.forEach(function (c) { c.paciencia = Math.max(0, c.paciencia - 1.4); });
      estado.chapa.forEach(function (b) { b.segundos += 1; });
      var foramEmbora = estado.clientes.filter(function (c) { return c.paciencia <= 0; });
      if (foramEmbora.length) {
        estado.clientes = estado.clientes.filter(function (c) { return c.paciencia > 0; });
        estado.combo = 0;
        estado.mensagem = foramEmbora[0].nome + ' cansou de esperar e foi embora!';
        estado.selecionado = 0;
        estado.montagem = []; estado.bebidaPronta = false;
      }
      if (estado.clientes.length < 3 && Math.random() < 0.25) estado.clientes.push(novoCliente());
      if (estado.tempo <= 0) return encerrar();
      desenhar();
    }

    function clienteAtual() { return estado.clientes[estado.selecionado] || null; }

    function encerrar() {
      estado.fim = true;
      clearInterval(relogio);
      api('submitscore', { pontos: estado.pontos }).catch(function () { /* ranking é bônus */ });
      desenhar();
    }

    function servir() {
      var cliente = clienteAtual();
      if (!cliente || estado.servindo) return;
      // Nota da montagem: camadas certas na ordem certa.
      var certas = 0;
      cliente.receita.forEach(function (chave, i) {
        if (estado.montagem[i] === chave) certas += 1;
      });
      var notaMontagem = Math.round((certas / cliente.receita.length) * 100);
      // Nota da chapa: blend tirado perto do ponto pedido.
      var blend = estado.chapa.find(function (b) { return b.pronto; });
      var notaChapa = blend ? Math.max(30, 100 - Math.abs(blend.segundos - blend.alvo) * 6) : 40;
      var notaBebida = estado.bebidaPronta ? 100 : 0;
      var notaPaciencia = Math.round(cliente.paciencia);
      var notaFinal = Math.round((notaMontagem + notaChapa + notaBebida + notaPaciencia) / 4);

      estado.combo = notaFinal >= 80 ? estado.combo + 1 : 0;
      var ganho = notaFinal * 10 + estado.combo * 50;
      var gorjeta = notaFinal >= 90 ? 15 : notaFinal >= 75 ? 8 : notaFinal >= 60 ? 3 : 0;
      estado.pontos += ganho;
      estado.gorjeta += gorjeta;
      estado.mensagem = '🔔 ' + cliente.nome + ' servido! Nota ' + notaFinal +
        ' (montagem ' + notaMontagem + ', chapa ' + notaChapa + ', bebida ' + notaBebida +
        ', paciência ' + notaPaciencia + ') +' + ganho + ' pts' +
        (gorjeta ? ' e R$ ' + gorjeta + ' de gorjeta ⭐' : '');

      estado.servindo = true;
      desenhar();
      setTimeout(function () {
        estado.clientes.splice(estado.selecionado, 1);
        estado.selecionado = 0;
        estado.montagem = [];
        estado.bebidaPronta = false;
        estado.chapa = estado.chapa.filter(function (b) { return !b.pronto; });
        estado.servindo = false;
        if (!estado.clientes.length) estado.clientes.push(novoCliente());
        estado.estacao = 'pedido';
        desenhar();
      }, 750);
    }

    /* ---------------- desenho das estações ---------------- */
    function htmlFila() {
      return '<div class="fila-clientes">' + estado.clientes.map(function (c, i) {
        return '<button class="cliente-jogo' + (i === estado.selecionado ? ' selecionado' : '') +
          (c.chegou ? ' chegando' : '') + '" data-cliente="' + i + '">' +
          '🧾 <b>' + esc(c.nome) + '</b><br><small>' + c.receita.length + ' camadas + ' +
          esc(nomeDe(c.bebida)) + '</small>' +
          '<span class="paciencia"><i style="width:' + Math.round(c.paciencia) + '%"></i></span></button>';
      }).join('') + '</div>';
    }

    function htmlPedido() {
      var c = clienteAtual();
      if (!c) return '<p>Sem cliente no balcão. Respira!</p>';
      return '<h3>🧾 Comanda da ' + esc(c.nome) + '</h3>' +
        '<ol>' + c.receita.map(function (k) { return '<li>' + esc(nomeDe(k)) + '</li>'; }).join('') + '</ol>' +
        '<p>Blend: <b>' + esc(c.pontoPedido) + '</b> · Bebida: <b>' + esc(nomeDe(c.bebida)) + '</b></p>' +
        '<div class="bandeja-controles"><button data-ir="chapa">Ir pra chapa 🔥</button></div>';
    }

    function htmlChapa() {
      var c = clienteAtual();
      var alvo = c ? { 'malpassado': 6, 'ao ponto': 10, 'bem passado': 14 }[c.pontoPedido] : 10;
      var blends = estado.chapa.map(function (b, i) {
        var estadoBlend = b.pronto ? 'pronto!' : b.virado ? 'virado, ' + b.segundos + 's' : b.segundos + 's na chapa';
        return '<div><div class="blend-chapa' + (b.virando ? ' virando' : '') + '">' + esc(estadoBlend) + '</div>' +
          '<div class="bandeja-controles">' +
          (b.virado || b.pronto ? '' : '<button data-virar="' + i + '">Virar</button>') +
          (b.pronto ? '' : '<button data-tirar="' + i + '">Tirar da chapa</button>') +
          '</div></div>';
      }).join('');
      return '<h3>🔥 Chapa</h3><p>Ponto pedido: <b>' + esc(c ? c.pontoPedido : '—') +
        '</b> (mira uns ' + alvo + 's, virando na metade).</p>' +
        '<div class="chapa">' + (blends || '<p>Chapa vazia.</p>') + '</div>' +
        '<div class="bandeja-controles"><button data-novo-blend="1">Colocar blend</button>' +
        '<button data-ir="montagem">Ir pra montagem 🍔</button></div>';
    }

    function htmlMontagem() {
      var c = clienteAtual();
      if (!c) return '<p>Sem cliente selecionado.</p>';
      var pilha = estado.montagem.map(function (k, i) {
        var ok = c.receita[i] === k;
        return '<div class="camada" style="background:' + (ok ? '#b9f0b9' : '#ffd9ae') + '">' +
          esc(nomeDe(k)) + '</div>';
      }).join('');
      var proxima = c.receita[estado.montagem.length];
      // Bandeja de controles embaixo: ingredientes no polegar, próxima destacada.
      var opcoes = [];
      catalogo.forEach(function (i) {
        if (['pao', 'blend', 'queijo', 'acompanhamento', 'molho'].indexOf(i.category) >= 0 &&
            opcoes.indexOf(i.key) < 0) opcoes.push(i.key);
      });
      var botoes = opcoes.map(function (k) {
        return '<button data-camada="' + k + '"' + (k === proxima ? ' class="proxima"' : '') + '>' +
          esc(nomeDe(k)) + '</button>';
      }).join('');
      return '<h3>🍔 Montagem da ' + esc(c.nome) + '</h3>' +
        '<p>Comanda: ' + c.receita.map(nomeDe).map(esc).join(' → ') + '</p>' +
        '<div class="pilha">' + (pilha || '<p class="pilha-vazia">Toca nos ingredientes aqui embaixo, na ordem da comanda.</p>') + '</div>' +
        '<div class="bandeja-controles">' + botoes + '</div>' +
        '<div class="bandeja-controles"><button data-desfazer="1">Desfazer camada</button>' +
        '<button data-ir="acompanhamento">Acompanhamento 🥤</button></div>';
    }

    function htmlAcompanhamento() {
      var c = clienteAtual();
      if (!c) return '<p>Sem cliente selecionado.</p>';
      var nivel = estado.enchendo ? 85 : estado.bebidaPronta ? 85 : 0;
      return '<h3>🥤 Acompanhamento</h3><p>' + esc(c.nome) + ' pediu <b>' + esc(nomeDe(c.bebida)) + '</b>.</p>' +
        '<div class="copo"><div class="canudo"></div><div class="vidro">' +
        '<div class="liquido" style="height:' + nivel + '%"></div></div>' +
        esc(estado.bebidaPronta ? 'Pronto! 🧊' : estado.enchendo ? 'Enchendo…' : 'Copo vazio') + '</div>' +
        '<div class="bandeja-controles">' +
        (estado.bebidaPronta ? '' : '<button data-encher="1">Encher a bebida</button>') +
        '<button data-servir="1" class="proxima">Servir na bandeja 🔔</button></div>';
    }

    function desenhar() {
      if (!estado) return;
      estado.clientes.forEach(function (c) { c.chegou = false; });
      var minutos = Math.floor(Math.max(0, estado.tempo) / 60);
      var segundos = String(Math.max(0, estado.tempo) % 60).padStart(2, '0');

      if (estado.fim) {
        container.innerHTML = '<div class="jogo-palco"><h2>🏁 Fim do plantão!</h2>' +
          '<p>Você fez <b>' + estado.pontos + ' pontos</b> e juntou <b>R$ ' + estado.gorjeta +
          '</b> de gorjeta. ' + (usuario ? 'Pontuação salva no ranking.' : 'Entra numa conta pra salvar no ranking com teu nome.') + '</p>' +
          '<div id="rankingJogo"><p>Carregando ranking…</p></div>' +
          '<div class="linha-botoes"><button class="botao" data-comecar="1">Jogar de novo</button></div></div>';
        ligarBotoes();
        api('ranking', {}).then(function (r) {
          var alvo = container.querySelector('#rankingJogo');
          if (!alvo) return;
          alvo.innerHTML = '<h3>🏆 Ranking dos plantões</h3>' + (r.ranking.length
            ? '<ol>' + r.ranking.map(function (x) {
                return '<li><b>' + esc(x.nome) + '</b> — ' + x.pontos + ' pts</li>';
              }).join('') + '</ol>'
            : '<p>Ainda ninguém pontuou. Seja o primeiro!</p>');
        }).catch(function () { /* ranking é bônus */ });
        return;
      }

      var conteudoEstacao = {
        pedido: htmlPedido, chapa: htmlChapa,
        montagem: htmlMontagem, acompanhamento: htmlAcompanhamento
      }[estado.estacao]();

      container.innerHTML =
        '<div class="jogo-palco' + (estado.servindo ? ' servindo' : '') + '">' +
        '<div class="jogo-topo"><span class="placar">⭐ ' + estado.pontos + ' pts · 💵 R$ ' +
        estado.gorjeta + (estado.combo > 1 ? ' · 🔥 combo x' + estado.combo : '') + '</span>' +
        '<span>⏱️ ' + minutos + ':' + segundos + '</span>' +
        '<button class="botao claro" data-pausar="1">' + (estado.pausado ? '▶ Continuar' : '⏸ Pausar') + '</button>' +
        '<button class="botao claro" data-deitado="1">📱 Jogar deitado</button></div>' +
        (estado.mensagem ? '<p class="aviso">' + esc(estado.mensagem) + '</p>' : '') +
        htmlFila() +
        '<div class="estacoes">' +
        [['pedido', '🧾 Pedido'], ['chapa', '🔥 Chapa'], ['montagem', '🍔 Montagem'], ['acompanhamento', '🥤 Acompanhamento']]
          .map(function (e) {
            return '<button data-ir="' + e[0] + '"' + (estado.estacao === e[0] ? ' class="ativo"' : '') + '>' + e[1] + '</button>';
          }).join('') +
        '</div>' +
        '<div class="bancada">' + conteudoEstacao + '</div>' +
        '</div>';
      ligarBotoes();
    }

    function ligarBotoes() {
      container.querySelectorAll('[data-comecar]').forEach(function (b) { b.onclick = comecar; });
      container.querySelectorAll('[data-cliente]').forEach(function (b) {
        b.onclick = function () {
          estado.selecionado = Number(b.dataset.cliente);
          estado.montagem = []; estado.bebidaPronta = false;
          desenhar();
        };
      });
      container.querySelectorAll('[data-ir]').forEach(function (b) {
        b.onclick = function () { estado.estacao = b.dataset.ir; desenhar(); };
      });
      container.querySelectorAll('[data-pausar]').forEach(function (b) {
        b.onclick = function () { estado.pausado = !estado.pausado; desenhar(); };
      });
      container.querySelectorAll('[data-deitado]').forEach(function (b) {
        b.onclick = alternarDeitado;
      });
      container.querySelectorAll('[data-novo-blend]').forEach(function (b) {
        b.onclick = function () {
          var c = clienteAtual();
          var alvo = c ? { 'malpassado': 6, 'ao ponto': 10, 'bem passado': 14 }[c.pontoPedido] : 10;
          estado.chapa.push({ segundos: 0, virado: false, pronto: false, virando: false, alvo: alvo });
          desenhar();
        };
      });
      container.querySelectorAll('[data-virar]').forEach(function (b) {
        b.onclick = function () {
          var blend = estado.chapa[Number(b.dataset.virar)];
          blend.virando = true; desenhar();
          setTimeout(function () { blend.virado = true; blend.virando = false; desenhar(); }, 460);
        };
      });
      container.querySelectorAll('[data-tirar]').forEach(function (b) {
        b.onclick = function () {
          estado.chapa[Number(b.dataset.tirar)].pronto = true;
          desenhar();
        };
      });
      container.querySelectorAll('[data-camada]').forEach(function (b) {
        b.onclick = function () { estado.montagem.push(b.dataset.camada); desenhar(); };
      });
      container.querySelectorAll('[data-desfazer]').forEach(function (b) {
        b.onclick = function () { estado.montagem.pop(); desenhar(); };
      });
      container.querySelectorAll('[data-encher]').forEach(function (b) {
        b.onclick = function () {
          estado.enchendo = true; desenhar();
          setTimeout(function () {
            estado.enchendo = false; estado.bebidaPronta = true; desenhar();
          }, 1150);
        };
      });
      container.querySelectorAll('[data-servir]').forEach(function (b) { b.onclick = servir; });
    }

    // Modo deitado: gira o palco por CSS, sem pedir tela cheia ao aparelho.
    function alternarDeitado() {
      var existente = document.querySelector('.jogo-deitado');
      if (existente) { existente.remove(); desenhar(); return; }
      var camada = document.createElement('div');
      camada.className = 'jogo-deitado';
      camada.innerHTML = '<div class="palco-girado"><div id="jogoDeitado"></div>' +
        '<div class="linha-botoes"><button class="botao claro" id="girarLado">↻ Girar pro outro lado</button>' +
        '<button class="botao" id="sairDeitado">Sair do modo deitado</button></div></div>';
      document.body.appendChild(camada);
      var alvoOriginal = container;
      container = camada.querySelector('#jogoDeitado');
      desenhar();
      camada.querySelector('#girarLado').onclick = function () {
        camada.classList.toggle('invertido');
      };
      camada.querySelector('#sairDeitado').onclick = function () {
        camada.remove();
        container = alvoOriginal;
        desenhar();
      };
    }

    // Tela inicial do jogo, com ranking.
    container.innerHTML = '<div class="jogo-palco"><h2>🍔 Plantão do Zé</h2>' +
      '<p>Tu é o chapeiro da casa: lê a comanda, grelha o blend no ponto, monta o lanche ' +
      'na ordem pedida, enche a bebida e serve antes da paciência acabar. ' +
      'Precisão, rapidez e combo viram pontos e gorjeta.</p>' +
      '<div class="linha-botoes"><button class="botao" data-comecar="1">Começar o plantão</button></div>' +
      '<div id="rankingJogo"><p>Carregando ranking…</p></div></div>';
    ligarBotoes();
    api('ranking', {}).then(function (r) {
      var alvo = container.querySelector('#rankingJogo');
      if (!alvo) return;
      alvo.innerHTML = '<h3>🏆 Ranking dos plantões</h3>' + (r.ranking.length
        ? '<ol>' + r.ranking.map(function (x) {
            return '<li><b>' + esc(x.nome) + '</b> — ' + x.pontos + ' pts</li>';
          }).join('') + '</ol>'
        : '<p>Ainda ninguém pontuou. Seja o primeiro!</p>');
    }).catch(function () { /* ranking é bônus */ });

    return function parar() { clearInterval(relogio); };
  }

  window.ZB_JOGO = { iniciar: iniciar };
})();
