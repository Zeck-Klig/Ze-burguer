# Painel do dono

Vendas do dia e dos últimos 7 dias, alertas de estoque, cardápio e preços, e edição das informações da casa (Sobre, endereços, telefone, WhatsApp, e-mail, Instagram).

**Onde está no código:** api.php (ownerdashboard, updateingredient, updatesettings).

Para reutilizar esta parte em outro projeto, copie o trecho indicado mantendo o cabeçalho de marca (ver `../MARCA.md`) e adapte nomes de tabelas/ações ao seu banco.

Além disso, o dono supervisiona as filas da chapa e do bar, os pedidos recentes e a lista da equipe, sem pedir como cliente.

**Onde está no código (v2):** `js/app.js` (painel do dono), `js/backend-local.js` e `servidor/api.php` (ownerdashboard/updateingredient/updatesettings).
