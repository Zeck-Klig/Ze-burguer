<?php
// Zé Burger — instalador: cria tabelas, cardápio, fornecedores e
// contas da equipe no seu MySQL. Use uma vez e apague depois.
header('Content-Type: text/html; charset=utf-8');

if (!file_exists(__DIR__ . '/config.php')) {
    echo '<h1>Zé Burger</h1><p>Primeiro copie <b>config.exemplo.php</b> para '
       . '<b>config.php</b> e preencha os dados do seu MySQL.</p>';
    exit;
}
$cfg = require __DIR__ . '/config.php';
try {
    $pdo = new PDO(
        'mysql:host=' . $cfg['db_host'] . ';dbname=' . $cfg['db_name'] . ';charset=utf8mb4',
        $cfg['db_user'],
        $cfg['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    // Tabelas e dados iniciais do banco-de-dados.sql.
    $sql = file_get_contents(__DIR__ . '/banco-de-dados.sql');
    foreach (array_filter(array_map('trim', explode(";\n", $sql))) as $comando) {
        if ($comando !== '' && strpos($comando, '--') !== 0) {
            $pdo->exec($comando);
        }
    }

    // Contas da equipe com PIN de demonstração (troque depois!).
    $equipe = [
        ['dono', 'Zé (dono)', 'dono'],
        ['cozinha', 'Chapa', 'cozinha'],
        ['bar', 'Bar', 'bar'],
        ['financeiro', 'Financeiro', 'financeiro'],
        ['compras', 'Compras', 'compras'],
        ['estoque', 'Estoque', 'estoque'],
        ['demo', 'Cliente demo', 'cliente'],
    ];
    $inserir = $pdo->prepare(
        'INSERT IGNORE INTO users (username, name, pin_hash, role) VALUES (?, ?, ?, ?)'
    );
    foreach ($equipe as [$username, $name, $role]) {
        $inserir->execute([$username, $name, password_hash('1234', PASSWORD_DEFAULT), $role]);
    }

    echo '<h1>🍔 Zé Burger instalado!</h1>'
       . '<p>Tabelas, cardápio, fornecedores e contas da equipe criados.</p>'
       . '<p><b>Apague o instalar.php agora</b> e troque os PINs das contas da equipe '
       . '(demonstração: usuário <b>dono</b>, PIN <b>1234</b>; idem cozinha, bar, '
       . 'financeiro, compras, estoque e demo).</p>'
       . '<p><a href="index.html">Abrir o site</a></p>';
} catch (Exception $e) {
    echo '<h1>Erro na instalação</h1>'
       . '<p>Confira os dados do config.php e se o banco foi criado no painel.</p>';
}
