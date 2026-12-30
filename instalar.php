<?php
// Zé Burger — instalador: cria tabelas e dados iniciais no seu MySQL.
// Use uma vez, depois apague este arquivo do servidor.
header('Content-Type: text/html; charset=utf-8');
if(!file_exists(__DIR__.'/config.php')){ echo '<h1>Zé Burger</h1><p>Primeiro copie <b>config.exemplo.php</b> para <b>config.php</b> e preencha os dados do seu MySQL.</p>'; exit; }
$cfg=require __DIR__.'/config.php';
try{
 $pdo=new PDO('mysql:host='.$cfg['db_host'].';dbname='.$cfg['db_name'].';charset=utf8mb4',$cfg['db_user'],$cfg['db_pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $sql=file_get_contents(__DIR__.'/banco-de-dados.sql');
 foreach(array_filter(array_map('trim',explode(";\n",$sql))) as $stmt){ if($stmt!=='' && strpos($stmt,'--')!==0) $pdo->exec($stmt); }
 echo '<h1>Zé Burger instalado!</h1><p>Tabelas, cardápio, fornecedores e contas da equipe criados.</p><p><b>Apague o instalar.php agora</b> e troque os PINs das contas da equipe (demo: 1234).</p><p><a href="index.html">Abrir o site</a></p>';
}catch(Exception $e){ echo '<h1>Erro na instalação</h1><p>Confira os dados do config.php e se o banco foi criado no painel.</p>'; }
