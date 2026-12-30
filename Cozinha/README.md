# Cozinha

Fila só de lanches e porções, marcar preparando/pronto; o pedido acompanha sozinho até ficar pronto.

**Onde está no código:** api.php (stationqueue, setitemstatus).

Para reutilizar esta parte em outro projeto, copie o trecho indicado mantendo o cabeçalho de marca (ver `../MARCA.md`) e adapte nomes de tabelas/ações ao seu banco.

O chapeiro **recebe** os pedidos: a conta da cozinha não monta lanche, não faz pedido e não vê preços. Ao entrar, cai direto na fila da chapa, com a montagem de cada lanche e os botões Preparando/Pronto. O servidor bloqueia item de outra estação.

**Onde está no código (v2):** `js/app.js` (fila da chapa), `js/backend-local.js` e `servidor/api.php` (stationqueue/setitemstatus).
