# Zé Burger 🍔

Site completo de hamburgueria em estética diner norte-americana dos anos 90, em azul vivo, laranja vivo e branco, com o Zé — hambúrguer de boné virado e espátula — de mascote. Marca de **Zeck Kliglinton Duarte** (ver `MARCA.md`).

**O cliente monta o lanche camada por camada** vendo a pilha se formar e o preço ao vivo, cria conta com a própria versão do mascote como foto de perfil, envia o pedido e acompanha pelo número. Junto vai o jogo **Plantão do Zé**, estilo Papa's Burgeria, em estações (Pedido, Chapa, Montagem, Acompanhamento), com modo deitado para jogar com o celular de lado, animações de cliente chegando, bebida enchendo no copo e bandeja ao servir, pontos, gorjeta, combo e ranking.

Cada área da casa tem perfil e função própria, tudo conectado: pedido entra, cozinha e bar preparam nas suas filas, o estoque dá baixa automática, o financeiro registra no caixa, compras recebe do fornecedor e repõe o estoque, e o dono vê vendas, alertas, cardápio/preços e informações da casa.

## Partes do sistema
- **Montar lanche** — clássicos da casa, ingredientes por categoria, bebidas/shakes/porções, comanda, rascunho salvo no aparelho.
- **Jogo Plantão do Zé** — estações, ponto da carne, montagem na ordem, bebida, paciência, pontos e ranking; modo paisagem.
- **Login e avatar** — conta de cliente com mascote personalizado (boné, roupa, camadas, formato, tamanho, expressão, acessório).
- **Cozinha / Bar** — filas separadas por estação, preparando/pronto, pedido acompanha sozinho.
- **Dono** — vendas do dia e da semana, alertas de estoque, cardápio/preços, Sobre/endereços/contato editáveis.
- **Financeiro** — caixa com entradas/saídas, saldo, lançamento manual, estorno de cancelamento.
- **Compras e Fornecedor** — fornecedores, pedidos de compra, recebimento que entra no estoque e sai do caixa.
- **Estoque** — contagem, estoque mínimo e alertas, baixa automática por pedido.
- **Menu lateral e temas** — Sobre nós, endereços, contato; tema claro/automático/escuro salvo; topo fixo ao rolar.

## Instalação (InfinityFree ou hospedagem PHP/MySQL)
Veja `GUIA-INFINITYFREE.md`. Resumo: crie o MySQL, copie `config.exemplo.php` para `config.php` com os dados do **seu** banco, envie os arquivos para `htdocs`, abra `instalar.php` uma vez, apague o instalador e troque os PINs da equipe. O `banco-de-dados.sql` também pode ser importado manualmente no phpMyAdmin — ele cria o banco de exemplo no seu servidor, sem nenhum dado real.

## Estrutura
```
index.html  css/  js/ (app.js, game.js, avatar.js)
api.php            API JSON (todas as ações do sistema)
instalar.php       instalador de uso único
config.exemplo.php modelo de configuração (sem credenciais)
banco-de-dados.sql tabelas + cardápio + contas de demonstração
Montar-Lanche/ Jogo/ Login-Avatar/ Cozinha/ Bar/ Dono/ Financeiro/
Compras-Fornecedor/ Estoque/ Banco/ Acesso-Demo/
```
As pastas por área explicam cada parte e trazem o trecho reutilizável correspondente.

## Acesso de demonstração
Na sua própria instalação, as contas da equipe nascem com PIN `1234` (usuários `dono`, `cozinha`, `bar`, `financeiro`, `compras`, `estoque`, `demo`). Troque os PINs ou apague as contas antes de abrir ao público. Detalhes em `Acesso-Demo/`.

## Licença e marca
Código para estudo e reuso com o cabeçalho de marca mantido; o nome e o mascote Zé Burger são marca de Zeck Kliglinton Duarte. Ver `MARCA.md` e `LICENSE`.
