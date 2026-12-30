<?php
// ============================================================
// Zé Burger — API PHP/MySQL
// Mesmas ações e mesma matriz de acesso do backend local:
// cliente pede; chapa e bar recebem comandas; dono, financeiro,
// compras e estoque veem só a área deles.
// Marca Zé Burger de Zeck Kliglinton Duarte.
// ============================================================

$callback = $_GET['callback'] ?? '';
if ($callback !== '' && !preg_match('/^[A-Za-z_$][A-Za-z0-9_$]*$/', $callback)) {
    $callback = '';
}
header('Content-Type: ' . ($callback ? 'application/javascript' : 'application/json') . '; charset=utf-8');

function responder($dados) {
    global $callback;
    $json = json_encode($dados, JSON_UNESCAPED_UNICODE);
    echo $callback ? $callback . '(' . $json . ');' : $json;
    exit;
}
function falhar($mensagem, $codigo = 400) {
    http_response_code($codigo);
    responder(['ok' => false, 'error' => $mensagem]);
}

if (!file_exists(__DIR__ . '/config.php')) {
    falhar('config.php não encontrado. Copie config.exemplo.php para config.php e preencha.', 500);
}
$cfg = require __DIR__ . '/config.php';
try {
    $pdo = new PDO(
        'mysql:host=' . $cfg['db_host'] . ';dbname=' . $cfg['db_name'] . ';charset=utf8mb4',
        $cfg['db_user'],
        $cfg['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
} catch (Exception $e) {
    falhar('Falha ao conectar no banco. Confira o config.php.', 500);
}

// Entrada: JSON no corpo (POST) ou parâmetro data (GET, para
// hospedagens cuja proteção anti-bot segura o POST).
$entrada = json_decode(file_get_contents('php://input'), true) ?: [];
if (isset($_GET['data'])) {
    $viaGet = json_decode($_GET['data'], true);
    if (is_array($viaGet)) $entrada = array_merge($entrada, $viaGet);
}
$acao = $_GET['action'] ?? ($entrada['action'] ?? '');

function usuarioDaSessao($pdo, $entrada) {
    $token = $entrada['token'] ?? '';
    if (!$token) return null;
    $stmt = $pdo->prepare(
        'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
    );
    $stmt->execute([$token]);
    $u = $stmt->fetch();
    if (!$u) return null;
    $u['avatar'] = $u['avatar'] ? json_decode($u['avatar'], true) : null;
    unset($u['pin_hash']);
    return $u;
}
function usuarioPublico($u) {
    if (!$u) return null;
    return ['id' => (int)$u['id'], 'username' => $u['username'], 'name' => $u['name'],
            'role' => $u['role'], 'avatar' => $u['avatar'] ?? null];
}
function exigirPapel($u, $papeis, $mensagem = 'Essa área não é do teu acesso.') {
    if (!$u) falhar('Entra na tua conta primeiro.', 401);
    if (!in_array($u['role'], $papeis, true)) falhar($mensagem, 403);
}
function catalogoPara($pdo, $papel) {
    $linhas = $pdo->query(
        'SELECT id, item_key AS `key`, name, category, price_cents AS priceCents,
                stock_qty AS stockQty, min_stock AS minStock, active
         FROM ingredients WHERE active = 1 ORDER BY id'
    )->fetchAll();
    foreach ($linhas as &$i) {
        $i['id'] = (int)$i['id'];
        $i['active'] = (bool)$i['active'];
        if (in_array($papel, ['visitante', 'cliente', 'dono'], true)) {
            $i['priceCents'] = (int)$i['priceCents'];
        } else {
            unset($i['priceCents']);
        }
        if (in_array($papel, ['dono', 'estoque', 'compras'], true)) {
            $i['stockQty'] = (int)$i['stockQty'];
            $i['minStock'] = (int)$i['minStock'];
        } else {
            unset($i['stockQty'], $i['minStock']);
        }
    }
    unset($i);
    return $linhas;
}
function lancarCaixa($pdo, $tipo, $descricao, $valorCents) {
    $pdo->prepare('INSERT INTO caixa (tipo, descricao, valor_cents) VALUES (?, ?, ?)')
        ->execute([$tipo, $descricao, $valorCents]);
}
function statusDoPedido($pedido) {
    if (in_array($pedido['status'], ['entregue', 'cancelado'], true)) return $pedido['status'];
    $status = array_column($pedido['itens'], 'status');
    if (!in_array('aguardando', $status, true) && !in_array('preparando', $status, true)) return 'pronto';
    if (in_array('preparando', $status, true) || in_array('pronto', $status, true)) return 'preparando';
    return 'aguardando';
}
function pedidoPublico($pdo, $pedido, $comPreco) {
    $stmt = $pdo->prepare('SELECT name, avatar FROM users WHERE id = ?');
    $stmt->execute([$pedido['cliente_id']]);
    $cliente = $stmt->fetch() ?: ['name' => 'Cliente', 'avatar' => null];
    $itens = [];
    foreach ($pedido['itens'] as $indice => $i) {
        $item = ['indice' => $indice, 'nome' => $i['nome'], 'categoria' => $i['categoria'],
                 'estacao' => $i['estacao'], 'status' => $i['status']];
        if ($comPreco) $item['precoCents'] = $i['precoCents'];
        $itens[] = $item;
    }
    $copia = [
        'id' => (int)$pedido['id'], 'nome' => $pedido['nome'],
        'clienteNome' => $cliente['name'],
        'clienteAvatar' => $cliente['avatar'] ? json_decode($cliente['avatar'], true) : null,
        'status' => statusDoPedido($pedido), 'criadoEm' => $pedido['criado_em'],
        'itens' => $itens,
    ];
    if ($comPreco) $copia['totalCents'] = (int)$pedido['total_cents'];
    return $copia;
}
function buscarPedido($pdo, $id) {
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $pedido = $stmt->fetch();
    if (!$pedido) falhar('Pedido não encontrado.', 404);
    $pedido['itens'] = json_decode($pedido['itens'], true) ?: [];
    return $pedido;
}
function salvarItens($pdo, $pedido) {
    $pdo->prepare('UPDATE orders SET itens = ? WHERE id = ?')
        ->execute([json_encode($pedido['itens'], JSON_UNESCAPED_UNICODE), $pedido['id']]);
}

$u = usuarioDaSessao($pdo, $entrada);
$estacaoDaCategoria = [
    'pao' => 'cozinha', 'blend' => 'cozinha', 'queijo' => 'cozinha',
    'acompanhamento' => 'cozinha', 'molho' => 'cozinha', 'porcao' => 'cozinha',
    'bebida' => 'bar', 'shake' => 'bar',
];

switch ($acao) {

case 'bootstrap':
    $stmt = $pdo->query('SELECT data FROM settings WHERE id = 1');
    $casa = json_decode($stmt->fetchColumn() ?: '{}', true);
    responder(['ok' => true, 'catalog' => catalogoPara($pdo, $u ? $u['role'] : 'visitante'),
               'settings' => $casa, 'user' => usuarioPublico($u)]);

case 'register':
    $username = strtolower(trim($entrada['username'] ?? ''));
    $name = trim($entrada['name'] ?? '');
    $pin = (string)($entrada['pin'] ?? '');
    if (strlen($username) < 3) falhar('Escolhe um usuário com pelo menos 3 letras.');
    if (!$name) falhar('Como a gente te chama? Coloca teu nome.');
    if (strlen($pin) < 4) falhar('O PIN precisa de pelo menos 4 números.');
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = ?');
    $stmt->execute([$username]);
    if ($stmt->fetch()) falhar('Esse usuário já existe. Tenta outro.');
    $pdo->prepare('INSERT INTO users (username, name, pin_hash, role, avatar) VALUES (?, ?, ?, ?, ?)')
        ->execute([$username, $name, password_hash($pin, PASSWORD_DEFAULT), 'cliente',
                   isset($entrada['avatar']) ? json_encode($entrada['avatar']) : null]);
    $id = (int)$pdo->lastInsertId();
    $token = bin2hex(random_bytes(24));
    $pdo->prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)')->execute([$token, $id]);
    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([$id]);
    $novo = $stmt->fetch();
    $novo['avatar'] = $novo['avatar'] ? json_decode($novo['avatar'], true) : null;
    responder(['ok' => true, 'token' => $token, 'user' => usuarioPublico($novo)]);

case 'login':
    $username = strtolower(trim($entrada['username'] ?? ''));
    $pin = (string)($entrada['pin'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ?');
    $stmt->execute([$username]);
    $achado = $stmt->fetch();
    if (!$achado || !password_verify($pin, $achado['pin_hash'])) {
        falhar('Usuário ou PIN não bate. Confere e tenta de novo.', 401);
    }
    $token = bin2hex(random_bytes(24));
    $pdo->prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)')->execute([$token, $achado['id']]);
    $achado['avatar'] = $achado['avatar'] ? json_decode($achado['avatar'], true) : null;
    responder(['ok' => true, 'token' => $token, 'user' => usuarioPublico($achado)]);

case 'logout':
    $pdo->prepare('DELETE FROM sessions WHERE token = ?')->execute([$entrada['token'] ?? '']);
    responder(['ok' => true]);

case 'updateavatar':
    exigirPapel($u, ['cliente', 'dono', 'cozinha', 'bar', 'financeiro', 'compras', 'estoque']);
    $pdo->prepare('UPDATE users SET avatar = ? WHERE id = ?')
        ->execute([json_encode($entrada['avatar'] ?? null), $u['id']]);
    $u['avatar'] = $entrada['avatar'] ?? null;
    responder(['ok' => true, 'user' => usuarioPublico($u)]);

case 'placeorder':
    exigirPapel($u, ['cliente'], 'Conta da equipe não faz pedido: quem pede é o cliente.');
    $camadas = $entrada['camadas'] ?? [];
    $extras = $entrada['extras'] ?? [];
    $chaves = array_merge(is_array($camadas) ? $camadas : [], is_array($extras) ? $extras : []);
    if (!$chaves) falhar('Monta um lanche ou escolhe algo da comanda primeiro.');
    if (count($chaves) > 40) falhar('Pedido grande demais de uma vez. Divide em dois.');

    $stmt = $pdo->prepare('SELECT * FROM ingredients WHERE item_key = ? AND active = 1');
    $itens = [];
    $temPao = false; $temBlend = false;
    foreach ($chaves as $posicao => $chave) {
        $stmt->execute([$chave]);
        $i = $stmt->fetch();
        if (!$i) falhar('Um item do pedido saiu do cardápio. Revisa a comanda.');
        if ($posicao < count($camadas) && $i['category'] === 'pao') $temPao = true;
        if ($posicao < count($camadas) && $i['category'] === 'blend') $temBlend = true;
        $itens[] = ['key' => $i['item_key'], 'nome' => $i['name'], 'categoria' => $i['category'],
                    'estacao' => $estacaoDaCategoria[$i['category']] ?? 'cozinha',
                    'precoCents' => (int)$i['price_cents'], 'status' => 'aguardando'];
    }
    if ($camadas && (!$temPao || !$temBlend)) falhar('Lanche precisa de pão e blend pra sair da chapa.');

    $baixar = $pdo->prepare('UPDATE ingredients SET stock_qty = GREATEST(0, stock_qty - 1) WHERE item_key = ?');
    foreach ($itens as $i) $baixar->execute([$i['key']]);

    $total = array_sum(array_column($itens, 'precoCents'));
    $nome = substr($entrada['nome'] ?? 'Meu lanche', 0, 60);
    $pdo->prepare('INSERT INTO orders (cliente_id, nome, itens, total_cents) VALUES (?, ?, ?, ?)')
        ->execute([$u['id'], $nome, json_encode($itens, JSON_UNESCAPED_UNICODE), $total]);
    $id = (int)$pdo->lastInsertId();
    lancarCaixa($pdo, 'entrada', 'Pedido #' . $id . ' — ' . $nome, $total);
    responder(['ok' => true, 'order' => pedidoPublico($pdo, buscarPedido($pdo, $id), true)]);

case 'myorders':
    exigirPapel($u, ['cliente', 'dono']);
    if ($u['role'] === 'dono') {
        $linhas = $pdo->query('SELECT * FROM orders ORDER BY id DESC LIMIT 30')->fetchAll();
    } else {
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE cliente_id = ? ORDER BY id DESC LIMIT 30');
        $stmt->execute([$u['id']]);
        $linhas = $stmt->fetchAll();
    }
    $pedidos = [];
    foreach ($linhas as $linha) {
        $linha['itens'] = json_decode($linha['itens'], true) ?: [];
        $pedidos[] = pedidoPublico($pdo, $linha, true);
    }
    responder(['ok' => true, 'orders' => $pedidos]);

case 'stationqueue':
    $estacao = ($entrada['estacao'] ?? '') === 'bar' ? 'bar' : 'cozinha';
    exigirPapel($u, [$estacao, 'dono'], 'Essa fila não é da tua estação.');
    $linhas = $pdo->query(
        "SELECT * FROM orders WHERE status NOT IN ('entregue', 'cancelado') ORDER BY id"
    )->fetchAll();
    $fila = [];
    foreach ($linhas as $linha) {
        $linha['itens'] = json_decode($linha['itens'], true) ?: [];
        $daEstacao = array_filter($linha['itens'], function ($i) use ($estacao) {
            return $i['estacao'] === $estacao;
        });
        if (!$daEstacao) continue;
        $copia = pedidoPublico($pdo, $linha, false);
        $copia['itens'] = array_values(array_filter($copia['itens'], function ($i) use ($estacao) {
            return $i['estacao'] === $estacao;
        }));
        $fila[] = $copia;
    }
    responder(['ok' => true, 'estacao' => $estacao, 'orders' => $fila]);

case 'setitemstatus':
    exigirPapel($u, ['cozinha', 'bar', 'dono']);
    $pedido = buscarPedido($pdo, $entrada['orderId'] ?? 0);
    if (in_array($pedido['status'], ['entregue', 'cancelado'], true)) falhar('Esse pedido já foi encerrado.');
    $indice = $entrada['itemIndex'] ?? -1;
    if (!isset($pedido['itens'][$indice])) falhar('Item não encontrado na comanda.');
    if ($u['role'] !== 'dono' && $pedido['itens'][$indice]['estacao'] !== $u['role']) {
        falhar('Esse item é da outra estação.', 403);
    }
    if (!in_array($entrada['status'] ?? '', ['aguardando', 'preparando', 'pronto'], true)) {
        falhar('Status inválido.');
    }
    $pedido['itens'][$indice]['status'] = $entrada['status'];
    salvarItens($pdo, $pedido);
    responder(['ok' => true, 'order' => pedidoPublico($pdo, $pedido, false)]);

case 'setorderstatus':
    exigirPapel($u, ['cliente', 'cozinha', 'bar', 'dono']);
    $pedido = buscarPedido($pdo, $entrada['orderId'] ?? 0);
    if (($entrada['status'] ?? '') === 'entregue') {
        exigirPapel($u, ['cozinha', 'bar', 'dono'], 'Quem entrega é a equipe.');
        if (statusDoPedido($pedido) !== 'pronto') falhar('Ainda tem item preparando.');
        $pdo->prepare("UPDATE orders SET status = 'entregue' WHERE id = ?")->execute([$pedido['id']]);
        $pedido['status'] = 'entregue';
    } elseif (($entrada['status'] ?? '') === 'cancelado') {
        $pode = $u['role'] === 'dono' ||
            ($u['role'] === 'cliente' && (int)$pedido['cliente_id'] === (int)$u['id']
             && statusDoPedido($pedido) === 'aguardando');
        if (!$pode) falhar('Esse pedido já entrou no preparo e não cancela mais.', 403);
        $pdo->prepare("UPDATE orders SET status = 'cancelado' WHERE id = ?")->execute([$pedido['id']]);
        $pedido['status'] = 'cancelado';
        $devolver = $pdo->prepare('UPDATE ingredients SET stock_qty = stock_qty + 1 WHERE item_key = ?');
        foreach ($pedido['itens'] as $i) $devolver->execute([$i['key']]);
        lancarCaixa($pdo, 'saida', 'Estorno do pedido #' . $pedido['id'], (int)$pedido['total_cents']);
    } else {
        falhar('Status inválido.');
    }
    responder(['ok' => true, 'order' => pedidoPublico(
        $pdo, $pedido, !in_array($u['role'], ['cozinha', 'bar'], true))]);

case 'ownerdashboard':
    exigirPapel($u, ['dono'], 'O painel geral é do dono.');
    $hoje = $pdo->query(
        "SELECT COUNT(*) AS qtd, COALESCE(SUM(total_cents), 0) AS total
         FROM orders WHERE DATE(criado_em) = CURDATE() AND status != 'cancelado'"
    )->fetch();
    $porStatus = [];
    foreach ($pdo->query('SELECT * FROM orders')->fetchAll() as $linha) {
        $linha['itens'] = json_decode($linha['itens'], true) ?: [];
        $s = statusDoPedido($linha);
        $porStatus[$s] = ($porStatus[$s] ?? 0) + 1;
    }
    $contagem = [];
    foreach ($pdo->query("SELECT itens FROM orders WHERE status != 'cancelado'")->fetchAll() as $linha) {
        foreach (json_decode($linha['itens'], true) ?: [] as $i) {
            $contagem[$i['nome']] = ($contagem[$i['nome']] ?? 0) + 1;
        }
    }
    arsort($contagem);
    $maisPedidos = [];
    foreach (array_slice($contagem, 0, 5, true) as $nome => $qtd) {
        $maisPedidos[] = ['nome' => $nome, 'quantidade' => $qtd];
    }
    $alertas = $pdo->query(
        'SELECT name AS nome, stock_qty AS stockQty, min_stock AS minStock
         FROM ingredients WHERE active = 1 AND stock_qty <= min_stock ORDER BY stock_qty'
    )->fetchAll();
    $ultimos7 = [];
    for ($d = 6; $d >= 0; $d--) {
        $stmt = $pdo->prepare(
            "SELECT COALESCE(SUM(valor_cents), 0) FROM caixa
             WHERE tipo = 'entrada' AND DATE(criado_em) = DATE_SUB(CURDATE(), INTERVAL ? DAY)"
        );
        $stmt->execute([$d]);
        $ultimos7[] = ['dia' => date('d/m', strtotime("-$d days")),
                       'totalCents' => (int)$stmt->fetchColumn()];
    }
    responder(['ok' => true, 'pedidosHoje' => (int)$hoje['qtd'],
               'faturamentoHojeCents' => (int)$hoje['total'], 'porStatus' => $porStatus,
               'maisPedidos' => $maisPedidos, 'alertasEstoque' => $alertas,
               'ultimos7Dias' => $ultimos7]);

case 'finance':
    exigirPapel($u, ['financeiro', 'dono'], 'O caixa é do financeiro.');
    $soma = function ($tipo, $condicao) use ($pdo) {
        $stmt = $pdo->prepare(
            "SELECT COALESCE(SUM(valor_cents), 0) FROM caixa WHERE tipo = ? AND $condicao"
        );
        $stmt->execute([$tipo]);
        return (int)$stmt->fetchColumn();
    };
    $lancamentos = $pdo->query(
        'SELECT id, tipo, descricao, valor_cents AS valorCents, criado_em AS criadoEm
         FROM caixa ORDER BY id DESC LIMIT 40'
    )->fetchAll();
    responder(['ok' => true, 'lancamentos' => $lancamentos, 'resumo' => [
        'entradasDiaCents' => $soma('entrada', 'DATE(criado_em) = CURDATE()'),
        'saidasDiaCents' => $soma('saida', 'DATE(criado_em) = CURDATE()'),
        'entradasSemanaCents' => $soma('entrada', 'criado_em >= DATE_SUB(NOW(), INTERVAL 7 DAY)'),
        'saidasSemanaCents' => $soma('saida', 'criado_em >= DATE_SUB(NOW(), INTERVAL 7 DAY)'),
        'saldoCents' => $soma('entrada', '1=1') - $soma('saida', '1=1'),
    ]]);

case 'financeadd':
    exigirPapel($u, ['financeiro', 'dono'], 'O caixa é do financeiro.');
    $valor = (int)round($entrada['valorCents'] ?? 0);
    if ($valor <= 0) falhar('Coloca um valor maior que zero.');
    if (!in_array($entrada['tipo'] ?? '', ['entrada', 'saida'], true)) falhar('Tipo inválido.');
    lancarCaixa($pdo, $entrada['tipo'], substr($entrada['descricao'] ?? 'Lançamento manual', 0, 80), $valor);
    responder(['ok' => true]);

case 'supplies':
    exigirPapel($u, ['compras', 'estoque', 'dono'], 'Compras é da área de compras.');
    $fornecedores = $pdo->query('SELECT * FROM suppliers ORDER BY id')->fetchAll();
    $compras = $pdo->query(
        'SELECT p.id, s.name AS fornecedorNome, i.name AS ingredienteNome,
                p.quantidade, p.custo_cents AS custoCents, p.status, p.criado_em AS criadoEm
         FROM purchases p
         LEFT JOIN suppliers s ON s.id = p.fornecedor_id
         LEFT JOIN ingredients i ON i.id = p.ingrediente_id
         ORDER BY p.id DESC LIMIT 30'
    )->fetchAll();
    responder(['ok' => true, 'fornecedores' => $fornecedores, 'compras' => $compras]);

case 'addsupplier':
    exigirPapel($u, ['compras', 'dono'], 'Compras é da área de compras.');
    $name = trim($entrada['name'] ?? '');
    if (!$name) falhar('Coloca o nome do fornecedor.');
    $pdo->prepare('INSERT INTO suppliers (name, contact, notes) VALUES (?, ?, ?)')
        ->execute([$name, substr($entrada['contact'] ?? '', 0, 80), substr($entrada['notes'] ?? '', 0, 120)]);
    responder(['ok' => true]);

case 'createpurchase':
    exigirPapel($u, ['compras', 'dono'], 'Compras é da área de compras.');
    $quantidade = (int)round($entrada['quantidade'] ?? 0);
    if ($quantidade <= 0) falhar('Quantidade precisa ser maior que zero.');
    $pdo->prepare(
        'INSERT INTO purchases (fornecedor_id, ingrediente_id, quantidade, custo_cents) VALUES (?, ?, ?, ?)'
    )->execute([$entrada['fornecedorId'] ?? 0, $entrada['ingredienteId'] ?? 0, $quantidade,
                (int)round($entrada['custoCents'] ?? 0)]);
    responder(['ok' => true]);

case 'setpurchasestatus':
    $stmt = $pdo->prepare('SELECT * FROM purchases WHERE id = ?');
    $stmt->execute([$entrada['purchaseId'] ?? 0]);
    $compra = $stmt->fetch();
    if (!$compra) falhar('Pedido de compra não encontrado.', 404);
    if ($compra['status'] !== 'pendente') falhar('Esse pedido de compra já foi encerrado.');
    if (($entrada['status'] ?? '') === 'recebido') {
        exigirPapel($u, ['compras', 'estoque', 'dono']);
        $pdo->prepare('UPDATE ingredients SET stock_qty = stock_qty + ? WHERE id = ?')
            ->execute([$compra['quantidade'], $compra['ingrediente_id']]);
        if ((int)$compra['custo_cents'] > 0) {
            lancarCaixa($pdo, 'saida', 'Compra #' . $compra['id'], (int)$compra['custo_cents']);
        }
        $pdo->prepare("UPDATE purchases SET status = 'recebido' WHERE id = ?")->execute([$compra['id']]);
    } elseif (($entrada['status'] ?? '') === 'cancelado') {
        exigirPapel($u, ['compras', 'dono']);
        $pdo->prepare("UPDATE purchases SET status = 'cancelado' WHERE id = ?")->execute([$compra['id']]);
    } else {
        falhar('Status inválido.');
    }
    responder(['ok' => true]);

case 'stockadjust':
    exigirPapel($u, ['estoque', 'dono'], 'A contagem é do estoque.');
    $pdo->prepare('UPDATE ingredients SET stock_qty = ?, min_stock = ? WHERE id = ?')
        ->execute([max(0, (int)round($entrada['stockQty'] ?? 0)),
                   max(0, (int)round($entrada['minStock'] ?? 0)),
                   $entrada['ingredientId'] ?? 0]);
    responder(['ok' => true]);

case 'addingredient':
    exigirPapel($u, ['dono'], 'O cardápio é do dono.');
    $name = trim($entrada['name'] ?? '');
    if (!$name) falhar('Coloca o nome do item.');
    $pdo->prepare(
        'INSERT INTO ingredients (item_key, name, category, price_cents, stock_qty, min_stock)
         VALUES (?, ?, ?, ?, ?, 10)'
    )->execute(['item-' . bin2hex(random_bytes(4)), $name, $entrada['category'] ?? 'porcao',
                max(0, (int)round($entrada['priceCents'] ?? 0)),
                max(0, (int)round($entrada['stockQty'] ?? 0))]);
    responder(['ok' => true]);

case 'updateingredient':
    exigirPapel($u, ['dono'], 'O cardápio é do dono.');
    $id = $entrada['ingredientId'] ?? 0;
    if (!empty($entrada['name'])) {
        $pdo->prepare('UPDATE ingredients SET name = ? WHERE id = ?')
            ->execute([substr($entrada['name'], 0, 60), $id]);
    }
    if (isset($entrada['priceCents']) && $entrada['priceCents'] !== '') {
        $pdo->prepare('UPDATE ingredients SET price_cents = ? WHERE id = ?')
            ->execute([max(0, (int)round($entrada['priceCents'])), $id]);
    }
    if (isset($entrada['active'])) {
        $pdo->prepare('UPDATE ingredients SET active = ? WHERE id = ?')
            ->execute([$entrada['active'] ? 1 : 0, $id]);
    }
    responder(['ok' => true]);

case 'updatesettings':
    exigirPapel($u, ['dono'], 'As informações da casa são do dono.');
    $stmt = $pdo->query('SELECT data FROM settings WHERE id = 1');
    $atual = json_decode($stmt->fetchColumn() ?: '{}', true);
    $novo = array_merge($atual, $entrada['settings'] ?? []);
    $pdo->prepare('INSERT INTO settings (id, data) VALUES (1, ?)
                   ON DUPLICATE KEY UPDATE data = VALUES(data)')
        ->execute([json_encode($novo, JSON_UNESCAPED_UNICODE)]);
    responder(['ok' => true, 'settings' => $novo]);

case 'ranking':
    $ranking = $pdo->query(
        'SELECT nome, pontos, avatar, criado_em AS criadoEm
         FROM ranking ORDER BY pontos DESC LIMIT 10'
    )->fetchAll();
    foreach ($ranking as &$r) {
        $r['pontos'] = (int)$r['pontos'];
        $r['avatar'] = $r['avatar'] ? json_decode($r['avatar'], true) : null;
    }
    unset($r);
    responder(['ok' => true, 'ranking' => $ranking]);

case 'submitscore':
    if ($u && $u['role'] !== 'cliente') falhar('Conta da equipe não joga como cliente.', 403);
    $pdo->prepare('INSERT INTO ranking (nome, pontos, avatar) VALUES (?, ?, ?)')
        ->execute([$u ? $u['name'] : substr($entrada['nome'] ?? 'Visitante', 0, 30),
                   max(0, (int)round($entrada['pontos'] ?? 0)),
                   $u && $u['avatar'] ? json_encode($u['avatar']) : null]);
    responder(['ok' => true]);

default:
    falhar('Ação desconhecida.', 404);
}
