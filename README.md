# Zé Burger 🍔

**Site no ar: https://ze-burger.infinityfree.io/**

Código do site (v2, refeito do zero e conferido item a item)

Site completo da Zé Burger, refeito do zero com código organizado e
comentado em pt-BR. Identidade de hamburgueria norte-americana anos 90:
azul vivo, laranja vivo e branco, mascote hambúrguer de boné virado.

**Marca Zé Burger de Zeck Kliglinton Duarte.**

## O que tem no site

- **Montar lanche** camada por camada, com a pilha visual crescendo e o
  preço ao vivo; clássicos da casa; comanda com bebidas, shakes e porções.
- **Login e cadastro** com avatar do mascote personalizável (boné, roupa,
  camadas, formato, tamanho e expressão), visível no topo e nos pedidos.
- **Jogo Plantão do Zé** estilo Papa's Burgeria: estações Pedido, Chapa,
  Montagem e Acompanhamento; cliente chegando com a comanda, blend virando
  na chapa, bebida enchendo no copo, bandeja deslizando ao servir, nota por
  estação, gorjeta, combo, pausa, ranking e **modo deitado** com controles
  embaixo, no alcance do polegar.
- **Menu lateral** com Sobre nós, endereços e contato.
- **Temas** claro, automático e escuro, com a escolha salva.
- **Topo fixo** ao rolar; rascunho, tela e rolagem salvos no aparelho
  (recarregar não perde nada nem volta ao topo).
- **Telas separadas por acesso**, conectadas de verdade:
  - cliente monta, pede e acompanha;
  - chapa recebe lanches e porções; bar recebe bebidas e shakes
    (equipe não faz pedido, só recebe; fila não mostra preço);
  - dono vê painel, cardápio/preços e informações da casa;
  - financeiro vê só o caixa; compras, fornecedores e pedidos de compra;
    estoque, contagem e alertas.
  - Pedido baixa o estoque e lança no caixa; compra recebida entra no
    estoque e sai do caixa; cancelar devolve estoque e estorna.

## Como abrir local (VS Code)

1. Descompacte `ze-burger-v2-local.zip` e abra a pasta no VS Code.
2. Rode com a extensão **Live Server** no `index.html`
   (ou dê dois cliques no `index.html`).
3. Sem servidor e sem banco: o backend roda no navegador
   (`js/backend-local.js`, dados no `localStorage`).

Contas de demonstração (todas com PIN **1234**): `ze` (dono), `cozinha`,
`bar`, `financeiro`, `compras`, `estoque` e `maria` (cliente).

Para zerar os dados locais, no console do navegador:
`localStorage.removeItem('zb-v2-banco')` e recarregue.

## Como hospedar (InfinityFree / PHP + MySQL)

Use `ze-burger-v2-infinityfree.zip` e siga o `GUIA-INFINITYFREE.md`
que vai dentro dele. Nessa versão o `index.html` liga
`window.ZB_USAR_PHP = true` e quem responde é o `api.php` com MySQL,
então pedidos e contas são compartilhados entre aparelhos.

## Estrutura

```
index.html            página única do site
css/estilo.css        identidade visual, temas, jogo, modo deitado
js/dados.js           catálogo, clássicos, casa e fornecedores iniciais
js/backend-local.js   backend no navegador (localStorage), mesmas ações do PHP
js/mascote.js         mascote hambúrguer em SVG + editor de avatar
js/jogo.js            Plantão do Zé (estações, animações, ranking)
js/app.js             telas: montar, entrar, pedidos, filas, painéis…
servidor/api.php      API PHP/MySQL equivalente
servidor/instalar.php instalador (rodar uma vez e apagar)
servidor/config.exemplo.php  modelo de configuração do banco
servidor/banco-de-dados.sql  tabelas e dados iniciais de exemplo
servidor/GUIA-INFINITYFREE.md  passo a passo de hospedagem
```

## Matriz de acesso por perfil

Cada tipo de conta tem tela inicial e menu próprios, e o servidor
(ou o backend local) bloqueia ações fora do papel:

| Perfil | Vê e faz | Não faz |
|---|---|---|
| Cliente | Monta o lanche, pede, acompanha, joga, edita o mascote | Áreas da equipe |
| Chapa (cozinha) | Recebe lanches e porções, marca preparando/pronto | Fazer pedido, ver preços |
| Bar | Recebe bebidas e shakes, marca preparando/pronto | Fazer pedido, ver preços |
| Dono | Painel, vendas, cardápio/preços, informações da casa, supervisão | — |
| Financeiro | Só o caixa: entradas, saídas, saldo, lançamento manual | Pedidos e outras áreas |
| Compras | Fornecedores e pedidos de compra | Pedidos e caixa |
| Estoque | Contagem, mínimo e alertas | Pedidos e caixa |

## Pastas por área

`Montar-Lanche/`, `Jogo/`, `Login-Avatar/`, `Cozinha/`, `Bar/`,
`Dono/`, `Financeiro/`, `Compras-Fornecedor/`, `Estoque/`, `Banco/` e
`Acesso-Demo/` explicam cada parte do sistema e onde ela vive no código.

## Licença e marca

Código para estudo e reuso com o cabeçalho de marca mantido; o nome e o
mascote Zé Burger são marca de Zeck Kliglinton Duarte. Ver `MARCA.md`
e `LICENSE`.
