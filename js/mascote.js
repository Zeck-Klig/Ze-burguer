/* ============================================================
   Zé Burger — mascote hambúrguer em SVG
   O mesmo desenho serve de logo e de foto de perfil: cada
   cliente monta a sua versão (boné, roupa, camadas, formato,
   tamanho e expressão) e ela aparece no topo, nos pedidos
   e no ranking do jogo.
   ============================================================ */
(function () {
  'use strict';

  var OPCOES = {
    bone: [
      { key: 'azul', nome: 'Boné azul', cor: '#0057d9' },
      { key: 'laranja', nome: 'Boné laranja', cor: '#ff7a00' },
      { key: 'vermelho', nome: 'Boné vermelho', cor: '#e63946' },
      { key: 'nenhum', nome: 'Sem boné', cor: null }
    ],
    roupa: [
      { key: 'azul', nome: 'Camiseta azul', cor: '#0057d9' },
      { key: 'laranja', nome: 'Camiseta laranja', cor: '#ff7a00' },
      { key: 'branca', nome: 'Camiseta branca', cor: '#ffffff' },
      { key: 'preta', nome: 'Camiseta preta', cor: '#222222' }
    ],
    expressao: [
      { key: 'feliz', nome: 'Feliz' },
      { key: 'piscando', nome: 'Piscando' },
      { key: 'animado', nome: 'Animado' }
    ],
    formato: [
      { key: 'redondo', nome: 'Redondo' },
      { key: 'alto', nome: 'Alto' },
      { key: 'largo', nome: 'Largo' }
    ],
    tamanho: [
      { key: 'normal', nome: 'Normal' },
      { key: 'grande', nome: 'Grandão' },
      { key: 'pequeno', nome: 'Pequenino' }
    ],
    camadas: [
      { key: 'queijo', nome: 'Queijo', cor: '#ffb703' },
      { key: 'alface', nome: 'Alface', cor: '#7ac74f' },
      { key: 'tomate', nome: 'Tomate', cor: '#e63946' },
      { key: 'bacon', nome: 'Bacon', cor: '#b54434' }
    ]
  };

  var PADRAO = {
    bone: 'azul', roupa: 'laranja', expressao: 'feliz',
    formato: 'redondo', tamanho: 'normal', camadas: ['queijo', 'alface']
  };

  function corDe(lista, key) {
    var achado = lista.find(function (o) { return o.key === key; });
    return achado ? achado.cor : null;
  }

  // Desenha o mascote. `config` é o objeto salvo no perfil.
  function desenhar(config) {
    var c = Object.assign({}, PADRAO, config || {});
    var corBone = corDe(OPCOES.bone, c.bone);
    var corRoupa = corDe(OPCOES.roupa, c.roupa) || '#ff7a00';
    var escala = c.tamanho === 'grande' ? 1.12 : c.tamanho === 'pequeno' ? 0.82 : 1;
    var largura = c.formato === 'largo' ? 1.14 : c.formato === 'alto' ? 0.86 : 1;
    var altura = c.formato === 'alto' ? 1.14 : 1;

    var camadasSvg = '';
    var y = 118;
    (c.camadas || []).forEach(function (key) {
      var cor = corDe(OPCOES.camadas, key);
      if (!cor) return;
      camadasSvg += '<rect x="22" y="' + y + '" width="116" height="13" rx="6" fill="' + cor + '" stroke="#14213d" stroke-width="3"/>';
      y += 13;
    });

    var olhos = '';
    if (c.expressao === 'piscando') {
      olhos = '<path d="M52 82 q8 -7 16 0" stroke="#14213d" stroke-width="5" fill="none" stroke-linecap="round"/>' +
              '<circle cx="104" cy="82" r="6" fill="#14213d"/>';
    } else if (c.expressao === 'animado') {
      olhos = '<path d="M50 86 q10 -12 20 0" stroke="#14213d" stroke-width="5" fill="none" stroke-linecap="round"/>' +
              '<path d="M90 86 q10 -12 20 0" stroke="#14213d" stroke-width="5" fill="none" stroke-linecap="round"/>';
    } else {
      olhos = '<circle cx="60" cy="82" r="6" fill="#14213d"/>' +
              '<circle cx="100" cy="82" r="6" fill="#14213d"/>';
    }

    var boca = c.expressao === 'animado'
      ? '<ellipse cx="80" cy="102" rx="13" ry="10" fill="#7a2d12" stroke="#14213d" stroke-width="3"/>'
      : '<path d="M64 98 q16 14 32 0" stroke="#14213d" stroke-width="5" fill="none" stroke-linecap="round"/>';

    var bone = corBone
      ? '<path d="M34 52 a46 34 0 0 1 92 0 z" fill="' + corBone + '" stroke="#14213d" stroke-width="3"/>' +
        '<rect x="96" y="44" width="52" height="12" rx="6" fill="' + corBone + '" stroke="#14213d" stroke-width="3" transform="rotate(8 96 44)"/>'
      : '';

    return '<svg viewBox="0 0 160 190" role="img" aria-label="Mascote Zé Burger" xmlns="http://www.w3.org/2000/svg">' +
      '<g transform="translate(80 95) scale(' + (escala * largura) + ' ' + (escala * altura) + ') translate(-80 -95)">' +
      // roupa (camiseta embaixo do lanche)
      '<path d="M38 168 q42 -18 84 0 l6 18 h-96 z" fill="' + corRoupa + '" stroke="#14213d" stroke-width="3"/>' +
      // pão de baixo
      '<path d="M24 ' + (y + 4) + ' h112 q-4 22 -56 22 q-52 0 -56 -22 z" fill="#f4a950" stroke="#14213d" stroke-width="3"/>' +
      camadasSvg +
      // blend
      '<rect x="24" y="104" width="112" height="16" rx="8" fill="#7a3b12" stroke="#14213d" stroke-width="3"/>' +
      // pão de cima com gergelim
      '<path d="M22 106 a58 52 0 0 1 116 0 z" fill="#f7b267" stroke="#14213d" stroke-width="3"/>' +
      '<g fill="#fff3d6"><ellipse cx="52" cy="66" rx="4" ry="2.4"/><ellipse cx="80" cy="56" rx="4" ry="2.4"/>' +
      '<ellipse cx="108" cy="66" rx="4" ry="2.4"/><ellipse cx="66" cy="76" rx="4" ry="2.4"/>' +
      '<ellipse cx="96" cy="76" rx="4" ry="2.4"/></g>' +
      olhos + boca +
      '<circle cx="44" cy="96" r="7" fill="#ff9d9d" opacity=".8"/>' +
      '<circle cx="116" cy="96" r="7" fill="#ff9d9d" opacity=".8"/>' +
      bone +
      '</g></svg>';
  }

  window.ZB_MASCOTE = { OPCOES: OPCOES, PADRAO: PADRAO, desenhar: desenhar };
})();
