<?php
// Zé Burger — API PHP/MySQL (InfinityFree e hospedagem PHP genérica)
// Marca Zé Burger de Zeck Kliglinton Duarte.
header('Content-Type: application/json; charset=utf-8');
function out($d){ echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail($m,$c=400){ http_response_code($c); out(['ok'=>false,'error'=>$m]); }
if(!file_exists(__DIR__.'/config.php')) fail('config.php não encontrado. Copie config.exemplo.php para config.php e preencha.',500);
$cfg = require __DIR__.'/config.php';
try{
  $pdo = new PDO('mysql:host='.$cfg['db_host'].';dbname='.$cfg['db_name'].';charset=utf8mb4',$cfg['db_user'],$cfg['db_pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
}catch(Exception $e){ fail('Falha ao conectar no banco. Confira o config.php.',500); }
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$action = $_GET['action'] ?? ($in['action'] ?? '');
function user($pdo,$in){
  $t = $in['token'] ?? ($_SERVER['HTTP_X_ZB_TOKEN'] ?? '');
  if(!$t) return null;
  $s=$pdo->prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?');
  $s->execute([$t]); $u=$s->fetch(); if(!$u) return null;
  $u['avatar']=$u['avatar']?json_decode($u['avatar'],true):null; unset($u['pin_hash']); return $u;
}
function need($u,$roles){ if(!$u) fail('Entre na sua conta.',401); if($roles && !in_array($u['role'],$roles,true) && $u['role']!=='dono') fail('Seu perfil não acessa esta área.',403); }
// Matriz de acesso: cliente monta/pede/acompanha/joga; chapa e bar só
// recebem comandas; dono supervisiona; financeiro/compras/estoque só a área.
function needCliente($u){ if(!$u) fail('Entre na sua conta.',401); if($u['role']!=='cliente') fail('Conta da equipe não faz pedido: quem pede é o cliente.',403); }
$u = user($pdo,$in);
switch($action){
case 'bootstrap':
  $cat=$pdo->query('SELECT id,item_key AS `key`,name,category,price_cents AS priceCents,stock_qty AS stockQty,min_stock AS minStock,active FROM ingredients ORDER BY id')->fetchAll();
  $papel=$u['role']??'visitante';
  foreach($cat as &$g){ // chapa/bar/financeiro não veem preços; estoque só cliente/dono
    if(!in_array($papel,['visitante','cliente','dono'],true)) unset($g['priceCents']);
    if(!in_array($papel,['dono','estoque','compras'],true)) unset($g['stockQty'],$g['minStock']);
  } unset($g);
  $set=$pdo->query('SELECT data FROM settings WHERE id=1')->fetch();
  out(['ok'=>true,'catalog'=>$cat,'settings'=>$set?json_decode($set['data'],true):null,'user'=>$u]);
case 'register':
  $un=strtolower(trim($in['username']??'')); $nm=trim($in['name']??''); $pin=(string)($in['pin']??'');
  if(strlen($un)<3||!$nm||strlen($pin)<4) fail('Preencha usuário, nome e PIN de 4+ dígitos.');
  try{ $pdo->prepare('INSERT INTO users(username,name,pin_hash,role,avatar) VALUES(?,?,?,?,?)')->execute([$un,$nm,hash('sha256',$pin),'cliente',isset($in['avatar'])?json_encode($in['avatar']):null]); }
  catch(Exception $e){ fail('Este usuário já existe.'); }
  $in['username']=$un; $in['pin']=$pin; // cai no login
case 'login':
  $s=$pdo->prepare('SELECT * FROM users WHERE username=?'); $s->execute([strtolower(trim($in['username']??''))]); $row=$s->fetch();
  if(!$row || !hash_equals($row['pin_hash'],hash('sha256',(string)($in['pin']??'')))) fail('Usuário ou PIN incorretos.',401);
  $tok=bin2hex(random_bytes(32)); $pdo->prepare('INSERT INTO sessions(token,user_id) VALUES(?,?)')->execute([$tok,$row['id']]);
  unset($row['pin_hash']); $row['avatar']=$row['avatar']?json_decode($row['avatar'],true):null;
  out(['ok'=>true,'token'=>$tok,'user'=>$row]);
case 'logout':
  $pdo->prepare('DELETE FROM sessions WHERE token=?')->execute([$in['token']??'']); out(['ok'=>true]);
case 'updateavatar':
  need($u,null); $pdo->prepare('UPDATE users SET avatar=? WHERE id=?')->execute([json_encode($in['avatar']??null),$u['id']]); out(['ok'=>true]);
case 'placeorder':
  needCliente($u); $items=$in['items']??[]; if(!$items||count($items)>12) fail('Comanda vazia ou acima de 12 itens.');
  $pdo->beginTransaction(); $total=0; $rows=[];
  foreach($items as $it){
    $price=0; $layers=$it['layers']??[];
    foreach($layers as $k){ $s=$pdo->prepare('SELECT * FROM ingredients WHERE item_key=? AND active=1'); $s->execute([$k]); $g=$s->fetch(); if(!$g){$pdo->rollBack();fail('Item indisponível: '.$k);} $price+=(int)$g['price_cents'];
      $pdo->prepare('UPDATE ingredients SET stock_qty=GREATEST(stock_qty-1,0) WHERE id=?')->execute([$g['id']]); }
    if(isset($it['itemKey'])){ $s=$pdo->prepare('SELECT * FROM ingredients WHERE item_key=? AND active=1'); $s->execute([$it['itemKey']]); $g=$s->fetch(); if(!$g){$pdo->rollBack();fail('Item indisponível.');} $price=(int)$g['price_cents'];
      $pdo->prepare('UPDATE ingredients SET stock_qty=GREATEST(stock_qty-1,0) WHERE id=?')->execute([$g['id']]); }
    $station=in_array($it['category']??'',['bebida','shake'],true)?'bar':'cozinha';
    $total+=$price; $rows[]=[$it['label']??'Item',$station,$price,json_encode($layers)];
  }
  $pdo->prepare('INSERT INTO orders(user_id,customer_name,status,total_cents) VALUES(?,?,?,?)')->execute([$u['id'],$u['name'],'recebido',$total]);
  $oid=$pdo->lastInsertId();
  foreach($rows as $r) $pdo->prepare('INSERT INTO order_items(order_id,label,station,price_cents,layers) VALUES(?,?,?,?,?)')->execute([$oid,$r[0],$r[1],$r[2],$r[3]]);
  $pdo->prepare("INSERT INTO transactions(kind,label,amount_cents) VALUES('entrada',?,?)")->execute(['Pedido #'.$oid,$total]);
  $pdo->commit(); out(['ok'=>true,'orderId'=>(int)$oid,'totalCents'=>$total]);
case 'myorders':
  need($u,['cliente']); // dono entra pela supervisão
  $sql=$u['role']==='dono'?'SELECT * FROM orders ORDER BY id DESC LIMIT 50':'SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 50';
  $s=$pdo->prepare($sql); $s->execute($u['role']==='dono'?[]:[$u['id']]); $orders=$s->fetchAll();
  foreach($orders as &$o){ $s=$pdo->prepare('SELECT * FROM order_items WHERE order_id=?'); $s->execute([$o['id']]); $o['items']=$s->fetchAll(); }
  out(['ok'=>true,'orders'=>$orders]);
case 'stationqueue':
  $st=$in['station']??'cozinha'; if(!in_array($st,['cozinha','bar'],true)) fail('Estação inválida.');
  need($u,[$st]); // chapa só vê a chapa, bar só vê o bar; dono supervisiona
  $s=$pdo->prepare("SELECT i.*,o.customer_name,o.created_at FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.station=? AND i.status<>'pronto' AND o.status NOT IN('entregue','cancelado') ORDER BY i.id");
  $s->execute([$st]); $items=$s->fetchAll();
  foreach($items as &$i) unset($i['price_cents']); // fila não mostra preço
  out(['ok'=>true,'items'=>$items]);
case 'setitemstatus':
  need($u,['cozinha','bar']); $st=in_array($in['status']??'',['preparando','pronto'],true)?$in['status']:'preparando';
  $s=$pdo->prepare('SELECT station FROM order_items WHERE id=?'); $s->execute([(int)($in['itemId']??0)]); $est=$s->fetchColumn();
  if(!$est) fail('Item não encontrado.');
  if($u['role']!=='dono' && $est!==$u['role']) fail('Este item é de outra estação.',403);
  $pdo->prepare('UPDATE order_items SET status=? WHERE id=?')->execute([$st,(int)($in['itemId']??0)]);
  $s=$pdo->prepare('SELECT order_id FROM order_items WHERE id=?'); $s->execute([(int)($in['itemId']??0)]); $oid=$s->fetchColumn();
  if($oid){ $s=$pdo->prepare("SELECT COUNT(*) FROM order_items WHERE order_id=? AND status<>'pronto'"); $s->execute([$oid]);
    $pdo->prepare('UPDATE orders SET status=? WHERE id=?')->execute([$s->fetchColumn()==0?'pronto':'preparando',$oid]); }
  out(['ok'=>true]);
case 'setorderstatus':
  need($u,['cliente']); // só o cliente dono do pedido ou o dono da casa $st=$in['status']??''; if(!in_array($st,['entregue','cancelado'],true)) fail('Status inválido.');
  $s=$pdo->prepare('SELECT * FROM orders WHERE id=?'); $s->execute([(int)($in['orderId']??0)]); $o=$s->fetch();
  if(!$o) fail('Pedido não encontrado.'); if($u['role']==='cliente' && (int)$o['user_id']!==(int)$u['id']) fail('Pedido de outra conta.',403);
  if(in_array($o['status'],['entregue','cancelado'],true)) fail('Pedido já encerrado.');
  $pdo->prepare('UPDATE orders SET status=? WHERE id=?')->execute([$st,$o['id']]);
  if($st==='cancelado') $pdo->prepare("INSERT INTO transactions(kind,label,amount_cents) VALUES('saida',?,?)")->execute(['Estorno pedido #'.$o['id'],-(int)$o['total_cents']]);
  out(['ok'=>true]);
case 'ownerdashboard':
  need($u,['dono']);
  $today=$pdo->query("SELECT COUNT(*) c,COALESCE(SUM(total_cents),0) t FROM orders WHERE DATE(created_at)=CURDATE() AND status<>'cancelado'")->fetch();
  $week=$pdo->query("SELECT DATE(created_at) d,COALESCE(SUM(total_cents),0) t FROM orders WHERE created_at>=CURDATE()-INTERVAL 6 DAY AND status<>'cancelado' GROUP BY DATE(created_at) ORDER BY d")->fetchAll();
  $alerts=$pdo->query('SELECT name,stock_qty AS stockQty,min_stock AS minStock FROM ingredients WHERE stock_qty<=min_stock ORDER BY stock_qty')->fetchAll();
  $queues=['cozinha'=>0,'bar'=>0];
  foreach($pdo->query("SELECT station,COUNT(*) c FROM order_items WHERE status<>'pronto' GROUP BY station")->fetchAll() as $q) $queues[$q['station']]=(int)$q['c'];
  $recent=$pdo->query('SELECT id,customer_name,status,total_cents FROM orders ORDER BY id DESC LIMIT 10')->fetchAll();
  $team=$pdo->query("SELECT name,username,role FROM users WHERE role<>'cliente' ORDER BY role,name")->fetchAll();
  out(['ok'=>true,'today'=>$today,'week'=>$week,'alerts'=>$alerts,'queues'=>$queues,'recentOrders'=>$recent,'team'=>$team]);
case 'finance':
  need($u,['financeiro']);
  $rows=$pdo->query('SELECT * FROM transactions ORDER BY id DESC LIMIT 100')->fetchAll();
  $sum=$pdo->query("SELECT COALESCE(SUM(amount_cents),0) balance, COALESCE(SUM(CASE WHEN DATE(created_at)=CURDATE() THEN amount_cents ELSE 0 END),0) today FROM transactions")->fetch();
  out(['ok'=>true,'transactions'=>$rows,'summary'=>$sum]);
case 'financeadd':
  need($u,['financeiro']); $amt=(int)($in['amountCents']??0); if(!$amt||empty($in['label'])) fail('Preencha descrição e valor.');
  $pdo->prepare('INSERT INTO transactions(kind,label,amount_cents) VALUES(?,?,?)')->execute([$amt>=0?'entrada':'saida',$in['label'],$amt]); out(['ok'=>true]);
case 'supplies':
  need($u,['compras']);
  out(['ok'=>true,'suppliers'=>$pdo->query('SELECT * FROM suppliers ORDER BY name')->fetchAll(),
       'purchases'=>$pdo->query('SELECT p.*,s.name supplier_name,g.name ingredient_name FROM purchases p JOIN suppliers s ON s.id=p.supplier_id JOIN ingredients g ON g.id=p.ingredient_id ORDER BY p.id DESC LIMIT 50')->fetchAll()]);
case 'addsupplier':
  need($u,['compras']); if(empty($in['name'])) fail('Nome do fornecedor.');
  $pdo->prepare('INSERT INTO suppliers(name,contact,notes) VALUES(?,?,?)')->execute([$in['name'],$in['contact']??null,$in['notes']??null]); out(['ok'=>true]);
case 'createpurchase':
  need($u,['compras']);
  $pdo->prepare('INSERT INTO purchases(supplier_id,ingredient_id,qty,cost_cents) VALUES(?,?,?,?)')->execute([(int)$in['supplierId'],(int)$in['ingredientId'],max(1,(int)$in['qty']),(int)($in['costCents']??0)]); out(['ok'=>true]);
case 'setpurchasestatus':
  need($u,['compras']); $s=$pdo->prepare('SELECT * FROM purchases WHERE id=?'); $s->execute([(int)($in['purchaseId']??0)]); $p=$s->fetch();
  if(!$p||$p['status']!=='pedido') fail('Compra não está pendente.');
  if(($in['status']??'')==='recebido'){ $pdo->prepare('UPDATE ingredients SET stock_qty=stock_qty+? WHERE id=?')->execute([$p['qty'],$p['ingredient_id']]);
    $pdo->prepare("INSERT INTO transactions(kind,label,amount_cents) VALUES('saida',?,?)")->execute(['Compra #'.$p['id'],-(int)$p['cost_cents']]); }
  $pdo->prepare('UPDATE purchases SET status=? WHERE id=?')->execute([$in['status'],$p['id']]); out(['ok'=>true]);
case 'stockadjust':
  need($u,['estoque']);
  $pdo->prepare('UPDATE ingredients SET stock_qty=?,min_stock=? WHERE id=?')->execute([max(0,(int)$in['stockQty']),max(0,(int)$in['minStock']),(int)$in['ingredientId']]); out(['ok'=>true]);
case 'addingredient':
  need($u,['dono']); if(empty($in['name'])||empty($in['category'])) fail('Nome e categoria.');
  $key='item-'.time(); $pdo->prepare('INSERT INTO ingredients(item_key,name,category,price_cents,stock_qty,min_stock) VALUES(?,?,?,?,?,?)')
    ->execute([$key,$in['name'],$in['category'],(int)($in['priceCents']??0),(int)($in['stockQty']??0),(int)($in['minStock']??10)]); out(['ok'=>true]);
case 'updateingredient':
  need($u,['dono']);
  $pdo->prepare('UPDATE ingredients SET name=?,price_cents=?,active=? WHERE id=?')->execute([$in['name'],(int)$in['priceCents'],!empty($in['active'])?1:0,(int)$in['ingredientId']]); out(['ok'=>true]);
case 'updatesettings':
  need($u,['dono']); $pdo->prepare('UPDATE settings SET data=? WHERE id=1')->execute([json_encode($in['settings']??[])]); out(['ok'=>true]);
case 'ranking':
  out(['ok'=>true,'scores'=>$pdo->query('SELECT name,points,created_at FROM scores ORDER BY points DESC LIMIT 20')->fetchAll()]);
case 'submitscore':
  if($u && $u['role']!=='cliente') fail('O jogo é do cliente; conta da equipe trabalha na sua área.',403);
  $pdo->prepare('INSERT INTO scores(user_id,name,points) VALUES(?,?,?)')->execute([$u?$u['id']:null,$u?$u['name']:($in['name']??'Jogador'),max(0,(int)($in['points']??0))]); out(['ok'=>true]);
default: fail('Ação desconhecida.',404);
}
