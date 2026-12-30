# Acesso de demonstração

Na sua instalação, contas da equipe nascem com PIN 1234: dono, cozinha, bar, financeiro, compras, estoque e demo (cliente). Cada perfil só acessa a própria área. Troque os PINs ou apague as contas antes de abrir ao público; o demo não controla nenhum sistema real de terceiros.

**Onde está no código:** banco-de-dados.sql (seed) e api.php (need).

Para reutilizar esta parte em outro projeto, copie o trecho indicado mantendo o cabeçalho de marca (ver `../MARCA.md`) e adapte nomes de tabelas/ações ao seu banco.

Cada perfil cai na própria tela ao entrar e só acessa a própria área (cliente monta/pede/joga; chapa e bar recebem comandas; dono supervisiona; financeiro, compras e estoque só a área deles). Conta da equipe não consegue fazer pedido nem jogar, e o servidor reforça a regra mesmo fora da tela.
