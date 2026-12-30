# Bar

Fila só de bebidas e shakes, separada da cozinha pelo servidor a partir da categoria do item.

**Onde está no código:** api.php (stationqueue, setitemstatus).

Para reutilizar esta parte em outro projeto, copie o trecho indicado mantendo o cabeçalho de marca (ver `../MARCA.md`) e adapte nomes de tabelas/ações ao seu banco.

Quem está no bar **recebe** as comandas de bebidas e shakes: não monta lanche, não faz pedido e não vê preços. Ao entrar, cai direto na fila do bar. O servidor bloqueia item de outra estação.

**Onde está no código (v2):** `js/app.js` (fila do bar), `js/backend-local.js` e `servidor/api.php` (stationqueue/setitemstatus).
