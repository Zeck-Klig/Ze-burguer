# Zé Burger no InfinityFree — passo a passo

1. Crie a conta e o site no InfinityFree e abra o painel (Control Panel).
2. Em **MySQL Databases**, crie um banco e anote host, nome do banco, usuário e senha.
3. Descompacte `ze-burger-infinityfree-mysql.zip` no seu computador.
4. Copie `config.exemplo.php` para `config.php` e preencha com os dados do banco.
5. Envie **todo o conteúdo** da pasta para `htdocs` pelo File Manager ou FTP.
   - Todos os arquivos HTML/PHP/JS/CSS deste pacote têm menos de 1 MB (limite do plano grátis).
6. Abra `https://SEU-SITE/instalar.php` uma vez. Ele cria tabelas, cardápio, fornecedores e contas da equipe.
7. **Apague o `instalar.php`** do servidor e troque os PINs das contas da equipe (demonstração: usuário `dono`, PIN `1234`; idem cozinha, bar, financeiro, compras, estoque).
8. Abra o site, entre como dono e ajuste preços e informações da casa (Sobre, endereços, telefone, WhatsApp, e-mail, Instagram).

## Atualizar depois
Reenvie os arquivos novos para `htdocs`, **sem sobrescrever o `config.php`**. O banco (pedidos, estoque, caixa, contas) continua intacto. Só rode o instalador de novo se uma versão pedir, e apague ele depois.

## Limites do plano grátis (referência)
5 GB de disco, arquivos HTML/PHP/JS até 1 MB, cerca de 50 mil hits/dia e pelo menos alguns acessos a cada 30 dias para não suspender por inatividade.
