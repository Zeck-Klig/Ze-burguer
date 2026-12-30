// Zé Burger — site: montar lanche, pedidos, login/avatar, painéis por área
(function(){
var app=document.getElementById('app'),catalogo=[],settings=null,user=null,token=localStorage.getItem('zb-token')||'';
var view=localStorage.getItem('zb-view')||'montar';
var rascunho=JSON.parse(localStorage.getItem('zb-draft')||'{"nome":"Meu lanche","camadas":[],"comanda":[]}');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function money(c){return 'R$ '+((+c||0)/100).toFixed(2).replace('.',',');}
function api(action,data){data=data||{};data.token=token;return fetch('api.php?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).then(function(r){return r.json();}).then(function(j){if(!j.ok)throw new Error(j.error||'Erro');return j;});}
function salvarRascunho(){localStorage.setItem('zb-draft',JSON.stringify(rascunho));}
function item(k){return catalogo.find(function(i){return i.key===k;});}
function precoCamadas(){return rascunho.camadas.reduce(function(t,k){var i=item(k);return t+(i?i.priceCents:0);},0);}
var cores={pao:'#f4a950',blend:'#7a3b12',queijo:'#ffb703',acompanhamento:'#7ac74f',molho:'#e63946',bebida:'#4cc9f0',shake:'#f7a8c4',porcao:'#ffd166'};
// Matriz de acesso: cada perfil tem tela inicial e menu próprios.
// Cliente monta/pede/acompanha/joga; chapa e bar só recebem comandas;
// dono supervisiona; financeiro, compras e estoque só a própria área.
var AREAS={cozinha:'Fila da chapa',bar:'Fila do bar',dono:'Painel do dono',financeiro:'Financeiro',compras:'Compras e Fornecedor',estoque:'Estoque'};
function ehEquipe(){return !!(user&&AREAS[user.role]);}
function telaInicial(){return ehEquipe()?'painel':'montar';}
function viewsPermitidas(){
 var pub=['sobre','enderecos','contato'];
 if(!user)return['montar','jogo','entrar'].concat(pub);
 if(user.role==='cliente')return['montar','jogo','pedidos','conta'].concat(pub);
 if(user.role==='dono')return['painel','pedidos','conta'].concat(pub);
 return['painel','conta'].concat(pub);
}
function menuDoPerfil(){
 if(!user)return[['montar','Montar lanche'],['jogo','Jogo']];
 if(user.role==='cliente')return[['montar','Montar lanche'],['jogo','Jogo'],['pedidos','Meus pedidos']];
 if(user.role==='dono')return[['painel','Painel do dono'],['pedidos','Pedidos da casa']];
 return[['painel',AREAS[user.role]]];
}
function topo(){
 document.getElementById('mascoteTopo').innerHTML=window.ZBAvatar(user?user.avatar:null);
 var botoes=menuDoPerfil().map(function(m){return '<button data-view="'+m[0]+'">'+m[1]+'</button>';}).join('');
 document.getElementById('navTopo').innerHTML=botoes
  +'<button id="btnTema" title="Tema claro, automático ou escuro">Tema</button>'
  +'<button id="btnEntrar">'+(user?esc(user.name.split(' ')[0]+' ('+user.role+')'):'Entrar')+'</button>';
 document.getElementById('menuViews').innerHTML=botoes
  +'<button data-view="sobre">Sobre nós</button><button data-view="enderecos">Endereços</button><button data-view="contato">Contato</button>'
  +(user?'<button data-view="conta">Minha conta</button>':'<button data-view="entrar">Entrar</button>');
   var bt=document.getElementById('btnTema'); if(bt){bt.onclick=function(){tema=temas[(temas.indexOf(tema)+1)%3];localStorage.setItem('zb-tema',tema);aplicarTema();}; aplicarTema();}
}
function ir(v){if(viewsPermitidas().indexOf(v)<0)v=telaInicial();view=v;localStorage.setItem('zb-view',v);document.getElementById('menuLateral').hidden=true;render();window.scrollTo(0,0);}
document.querySelectorAll('[data-view]').forEach(function(b){b.onclick=function(){ir(b.dataset.view);};});
document.getElementById('btnMenu').onclick=function(){document.getElementById('menuLateral').hidden=false;};
document.getElementById('fecharMenu').onclick=function(){document.getElementById('menuLateral').hidden=true;};
document.getElementById('btnEntrar').onclick=function(){ir(user?'conta':'entrar');};
var temas=['auto','light','dark'];var tema=localStorage.getItem('zb-tema')||'auto';
function aplicarTema(){document.documentElement.dataset.theme=tema;var bt=document.getElementById('btnTema');if(bt)bt.textContent='Tema: '+({auto:'Automático',light:'Claro',dark:'Escuro'})[tema];}
aplicarTema();document.getElementById('ano').textContent=new Date().getFullYear();
window.addEventListener('scroll',function(){localStorage.setItem('zb-scroll-'+view,String(window.scrollY));},{passive:true});
function restaurarScroll(){var y=+localStorage.getItem('zb-scroll-'+view)||0;if(y)requestAnimationFrame(function(){window.scrollTo(0,y);});}

function vMontar(){
 if(ehEquipe())return ir('painel');
 var cats=[['pao','Pão'],['blend','Blend'],['queijo','Queijo'],['acompanhamento','Acompanhamentos'],['molho','Molhos']];
 var classicos=[['X-Tudo do Zé',['pao-brioche','blend-classico','queijo-cheddar','bacon','ovo','alface','tomate','molho-casa']],['Smash da Esquina',['pao-gergelim','blend-smash','queijo-mucarela','picles','molho-ketchup']],['Veggie Neon',['pao-integral','blend-veggie','queijo-prato','alface','tomate','cebola-roxa']]];
 app.innerHTML='<section class="hero"><h1>Monta teu lanche, sem regra e sem julgamento</h1><p>Camada por camada, vendo a pilha se formar e o preço ao vivo. O Zé monta, tu manda.</p></section>'
 +'<div class="grid" style="margin-top:14px"><div class="card"><h2>Clássicos da casa</h2>'+classicos.map(function(c,i){return '<button class="chip" data-classico="'+i+'">'+esc(c[0])+'</button>';}).join('')
 +'<h2>Teu lanche</h2><label>Nome do lanche<input id="nomeLanche" value="'+esc(rascunho.nome)+'"></label><div class="pilha">'
 +(rascunho.camadas.length?rascunho.camadas.map(function(k){var i=item(k);return '<div class="camada" style="background:'+(cores[i?i.category:'pao'])+'">'+esc(i?i.name:k)+'</div>';}).join(''):'<p>Comanda em branco por enquanto.<br>Monta um lanche aqui em cima e adiciona ao pedido.</p>')
 +'</div><p class="preco">'+money(precoCamadas())+'</p><button class="btn" id="addLanche">Adicionar ao pedido</button> <button class="btn azul" id="limpar">Limpar</button></div>'
 +'<div class="card"><h2>Ingredientes</h2>'+cats.map(function(c){return '<h3>'+c[1]+'</h3>'+catalogo.filter(function(i){return i.category===c[0]&&i.active;}).map(function(i){return '<button class="chip" data-add="'+i.key+'">'+esc(i.name)+' · '+money(i.priceCents)+'</button>';}).join('');}).join('')
 +'<h3>Bebidas, shakes e porções</h3>'+catalogo.filter(function(i){return['bebida','shake','porcao'].indexOf(i.category)>=0&&i.active;}).map(function(i){return '<button class="chip" data-extra="'+i.key+'">'+esc(i.name)+' · '+money(i.priceCents)+'</button>';}).join('')+'</div>'
 +'<div class="card"><h2>Comanda</h2>'+(rascunho.comanda.length?rascunho.comanda.map(function(it,i){return '<p>'+esc(it.label)+' <button class="chip" data-remover="'+i+'">remover</button></p>';}).join(''):'<p>Nada por aqui ainda.</p>')
 +'<button class="btn" id="enviarPedido">Enviar pedido pra hamburgueria</button><p id="msgPedido"></p></div></div>';
 app.querySelectorAll('[data-add]').forEach(function(b){b.onclick=function(){rascunho.camadas.push(b.dataset.add);salvarRascunho();vMontar();};});
 app.querySelectorAll('[data-classico]').forEach(function(b){b.onclick=function(){var c=classicos[+b.dataset.classico];rascunho.nome=c[0];rascunho.camadas=c[1].slice();salvarRascunho();vMontar();};});
 app.querySelectorAll('[data-extra]').forEach(function(b){b.onclick=function(){var i=item(b.dataset.extra);rascunho.comanda.push({label:i.name,itemKey:i.key,category:i.category});salvarRascunho();vMontar();};});
 app.querySelectorAll('[data-remover]').forEach(function(b){b.onclick=function(){rascunho.comanda.splice(+b.dataset.remover,1);salvarRascunho();vMontar();};});
 document.getElementById('nomeLanche').oninput=function(e){rascunho.nome=e.target.value;salvarRascunho();};
 document.getElementById('limpar').onclick=function(){rascunho.camadas=[];salvarRascunho();vMontar();};
 document.getElementById('addLanche').onclick=function(){if(!rascunho.camadas.some(function(k){return item(k)&&item(k).category==='pao';})||!rascunho.camadas.some(function(k){return item(k)&&item(k).category==='blend';})){alert('Lanche precisa de pão e blend.');return;}
  rascunho.comanda.push({label:rascunho.nome,category:'lanche',layers:rascunho.camadas.slice()});rascunho.camadas=[];salvarRascunho();vMontar();};
 document.getElementById('enviarPedido').onclick=function(){if(!user){ir('entrar');return;}
  api('placeorder',{items:rascunho.comanda}).then(function(r){rascunho.comanda=[];salvarRascunho();document.getElementById('msgPedido').textContent='Pedido #'+r.orderId+' recebido! Total '+money(r.totalCents);})
  .catch(function(e){document.getElementById('msgPedido').textContent=e.message;});};
 restaurarScroll();
}
function avatarEditor(atual){
 var a=Object.assign({bone:'azul',roupa:'listrada',camadas:2,formato:'redondo',tamanho:1,expressao:'feliz',acessorio:'espatula'},atual||{});
 function grupo(campo,opcoes){return '<p><b>'+campo+'</b></p><div class="avatarOpcoes">'+opcoes.map(function(o){return '<button type="button" class="chip'+(String(a[campo])===String(o)?' sel':'')+'" data-av="'+campo+':'+o+'">'+o+'</button>';}).join('')+'</div>';}
 return {html:'<div id="avPrevia">'+window.ZBAvatar(a)+'</div>'+grupo('bone',['azul','laranja','preto','vermelho','verde'])+grupo('roupa',['listrada','avental','terno'])+grupo('camadas',[1,2,3,4,5])+grupo('formato',['redondo','largao'])+grupo('tamanho',[0.8,1,1.2])+grupo('expressao',['feliz','surpreso'])+grupo('acessorio',['espatula','oculos','coroa']),
  ligar:function(){app.querySelectorAll('[data-av]').forEach(function(b){b.onclick=function(){var p=b.dataset.av.split(':');a[p[0]]=isNaN(+p[1])?p[1]:+p[1];document.getElementById('avPrevia').innerHTML=window.ZBAvatar(a);
   app.querySelectorAll('[data-av^="'+p[0]+':"]').forEach(function(x){x.classList.toggle('sel',x===b);});};});},
  valor:function(){return a;}};
}
function vEntrar(){
 var ed=avatarEditor(null);
 app.innerHTML='<div class="grid"><div class="card"><h2>Entrar</h2><label>Usuário<input id="u"></label><label>PIN<input id="p" type="password" inputmode="numeric"></label><button class="btn" id="login">Entrar</button><p id="msg"></p></div>'
 +'<div class="card"><h2>Criar conta</h2><label>Nome<input id="rn"></label><label>Usuário<input id="ru"></label><label>PIN (4+ dígitos)<input id="rp" type="password" inputmode="numeric"></label><h3>Teu mascote</h3>'+ed.html+'<button class="btn" id="registrar">Criar conta</button></div></div>';
 ed.ligar();
 function entrar(r){token=r.token;user=r.user;localStorage.setItem('zb-token',token);topo();ir(telaInicial());}
 document.getElementById('login').onclick=function(){api('login',{username:document.getElementById('u').value,pin:document.getElementById('p').value}).then(entrar).catch(function(e){document.getElementById('msg').textContent=e.message;});};
 document.getElementById('registrar').onclick=function(){api('register',{name:document.getElementById('rn').value,username:document.getElementById('ru').value,pin:document.getElementById('rp').value,avatar:ed.valor()}).then(entrar).catch(function(e){alert(e.message);});};
}
function vConta(){
 if(!user)return ir('entrar'); var ed=avatarEditor(user.avatar);
 app.innerHTML='<div class="card"><h2>'+esc(user.name)+'</h2><p>Perfil: '+esc(user.role)+'</p>'+ed.html+'<button class="btn" id="salvarAv">Salvar mascote</button> <button class="btn azul" id="sair">Sair</button></div>';
 ed.ligar();
 document.getElementById('salvarAv').onclick=function(){api('updateavatar',{avatar:ed.valor()}).then(function(){user.avatar=ed.valor();topo();alert('Mascote salvo!');});};
 document.getElementById('sair').onclick=function(){api('logout',{}).finally(function(){token='';user=null;localStorage.removeItem('zb-token');topo();ir(telaInicial());});};
}
function vPedidos(){
 if(!user)return ir('entrar'); if(ehEquipe()&&user.role!=='dono')return ir('painel');
 app.innerHTML='<h2>Meus pedidos</h2><p>Carregando…</p>';
 api('myorders',{}).then(function(r){app.innerHTML='<h2>Meus pedidos</h2>'+(r.orders.length?r.orders.map(function(o){
  return '<div class="card"><h3>Pedido #'+o.id+' — '+esc(o.status)+'</h3><p>'+esc(o.customer_name)+' · '+money(+o.total_cents)+'</p><ul>'+o.items.map(function(i){return '<li>'+esc(i.label)+' ('+esc(i.station)+': '+esc(i.status)+')</li>';}).join('')+'</ul>'
  +(o.status==='pronto'?'<button class="btn" data-entregar="'+o.id+'">Marcar entregue</button>':'')
  +(['recebido'].indexOf(o.status)>=0?'<button class="btn azul" data-cancelar="'+o.id+'">Cancelar</button>':'')+'</div>';}).join(''):'<p>Nenhum pedido ainda.</p>');
  app.querySelectorAll('[data-entregar]').forEach(function(b){b.onclick=function(){api('setorderstatus',{orderId:+b.dataset.entregar,status:'entregue'}).then(vPedidos);};});
  app.querySelectorAll('[data-cancelar]').forEach(function(b){b.onclick=function(){api('setorderstatus',{orderId:+b.dataset.cancelar,status:'cancelado'}).then(vPedidos);};});
 }).catch(function(e){app.innerHTML='<p>'+esc(e.message)+'</p>';});
}
function vSobre(){app.innerHTML='<div class="card"><h2>Sobre nós</h2><p>'+esc(settings?settings.about:'')+'</p>'+window.ZBAvatar(null)+'</div>';}
function vEnderecos(){app.innerHTML='<h2>Endereços</h2><div class="grid">'+(settings?settings.addresses:[]).map(function(a){return '<div class="card"><h3>'+esc(a.name)+'</h3><p>'+esc(a.address)+'</p><p>'+esc(a.hours)+'</p></div>';}).join('')+'</div>';}
function vContato(){app.innerHTML='<div class="card"><h2>Contato</h2><p>Telefone: '+esc(settings.phone)+'</p><p>WhatsApp: '+esc(settings.whatsapp)+'</p><p>E-mail: '+esc(settings.email)+'</p><p>Instagram: '+esc(settings.instagram)+'</p></div>';}
function tabela(rows,cols){return '<table><tr>'+cols.map(function(c){return '<th>'+c[0]+'</th>';}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+cols.map(function(c){return '<td>'+esc(c[1](r))+'</td>';}).join('')+'</tr>';}).join('')+'</table>';}
function vPainel(){
 if(!user)return ir('entrar'); app.innerHTML='<p>Carregando painel…</p>';
 var papel=user.role;
 if(papel==='cozinha'||papel==='bar'){
  api('stationqueue',{station:papel}).then(function(r){app.innerHTML='<h2>'+AREAS[papel]+' — comandas recebidas</h2><p>Tu recebe os pedidos aqui: prepara e marca pronto.</p>'+(r.items.length?r.items.map(function(i){
   var cam=[];try{cam=JSON.parse(i.layers||'[]');}catch(e){} return '<div class="card"><h3>#'+i.order_id+' '+esc(i.label)+'</h3><p>'+esc(i.customer_name)+' · '+esc(i.status)+'</p>'+(cam.length?'<p>Montagem: '+cam.map(function(k){var g=item(k);return esc(g?g.name:k);}).join(' → ')+'</p>':'')+'<button class="btn azul" data-item="'+i.id+'" data-st="preparando">Preparando</button> <button class="btn" data-item="'+i.id+'" data-st="pronto">Pronto</button></div>';}).join(''):'<p>Fila vazia. Respira, chapeiro.</p>');
   app.querySelectorAll('[data-item]').forEach(function(b){b.onclick=function(){api('setitemstatus',{itemId:+b.dataset.item,status:b.dataset.st}).then(vPainel);};});});
 }else if(papel==='dono'){
  api('ownerdashboard',{}).then(function(r){app.innerHTML='<h2>Painel do dono</h2><div class="grid"><div class="card"><h3>Hoje</h3><p>'+r.today.c+' pedidos · '+money(+r.today.t)+'</p></div>'
   +'<div class="card"><h3>Últimos 7 dias</h3>'+r.week.map(function(d){return '<p>'+esc(d.d)+': '+money(+d.t)+'</p>';}).join('')+'</div>'
   +'<div class="card"><h3>Alertas de estoque</h3>'+(r.alerts.map(function(a){return '<p>'+esc(a.name)+': '+a.stockQty+' (mín. '+a.minStock+')</p>';}).join('')||'<p>Tudo abastecido.</p>')+'</div></div>'
   +'<div class="card"><h3>Supervisão das filas</h3><p>Chapa aguardando: '+(r.queues?r.queues.cozinha:0)+'</p><p>Bar aguardando: '+(r.queues?r.queues.bar:0)+'</p><h3>Pedidos recentes</h3>'+(r.recentOrders||[]).map(function(o){return '<p>#'+o.id+' '+esc(o.customer_name)+' · '+esc(o.status)+' · '+money(+o.total_cents)+'</p>';}).join('')+'</div>'
   +'<div class="card"><h3>Equipe</h3>'+(r.team||[]).map(function(t){return '<p>'+esc(t.name)+' — '+esc(t.role)+' ('+esc(t.username)+')</p>';}).join('')+'</div></div>'
   +'<div class="card"><h3>Cardápio e preços</h3>'+catalogo.map(function(i){return '<p>'+esc(i.name)+' <input type="number" step="0.01" value="'+(i.priceCents/100)+'" id="preco-'+i.id+'" style="width:110px;display:inline"> <button class="chip" data-preco="'+i.id+'">salvar</button></p>';}).join('')+'</div>'
   +'<div class="card"><h3>Informações da casa</h3><label>Sobre<textarea id="setAbout">'+esc(settings.about)+'</textarea></label><label>Telefone<input id="setPhone" value="'+esc(settings.phone)+'"></label><label>WhatsApp<input id="setWhats" value="'+esc(settings.whatsapp)+'"></label><label>E-mail<input id="setEmail" value="'+esc(settings.email)+'"></label><label>Instagram<input id="setInsta" value="'+esc(settings.instagram)+'"></label><button class="btn" id="salvarSettings">Salvar informações</button></div>';
   app.querySelectorAll('[data-preco]').forEach(function(b){b.onclick=function(){var i=catalogo.find(function(x){return x.id===+b.dataset.preco;});
    api('updateingredient',{ingredientId:i.id,name:i.name,priceCents:Math.round(parseFloat(document.getElementById('preco-'+i.id).value)*100),active:i.active}).then(function(){alert('Preço salvo');});};});
   document.getElementById('salvarSettings').onclick=function(){settings.about=document.getElementById('setAbout').value;settings.phone=document.getElementById('setPhone').value;settings.whatsapp=document.getElementById('setWhats').value;settings.email=document.getElementById('setEmail').value;settings.instagram=document.getElementById('setInsta').value;
    api('updatesettings',{settings:settings}).then(function(){alert('Informações salvas');});};});
 }else if(papel==='financeiro'){
  api('finance',{}).then(function(r){app.innerHTML='<h2>Financeiro</h2><p class="preco">Saldo '+money(+r.summary.balance)+' · hoje '+money(+r.summary.today)+'</p>'
   +'<div class="card"><h3>Lançamento manual</h3><label>Descrição<input id="finLabel"></label><label>Valor (negativo = saída)<input id="finValor" type="number" step="0.01"></label><button class="btn" id="finAdd">Lançar</button></div>'
   +tabela(r.transactions,[['#',function(x){return x.id;}],['Tipo',function(x){return x.kind;}],['Descrição',function(x){return x.label;}],['Valor',function(x){return money(+x.amount_cents);}],['Quando',function(x){return x.created_at;}]]);
   document.getElementById('finAdd').onclick=function(){api('financeadd',{label:document.getElementById('finLabel').value,amountCents:Math.round(parseFloat(document.getElementById('finValor').value)*100)}).then(vPainel);};});
 }else if(papel==='compras'){
  api('supplies',{}).then(function(r){app.innerHTML='<h2>Compras e Fornecedor</h2><div class="card"><h3>Novo fornecedor</h3><label>Nome<input id="supNome"></label><label>Contato<input id="supContato"></label><button class="btn" id="supAdd">Cadastrar</button></div>'
   +'<div class="card"><h3>Pedido de compra</h3><label>Fornecedor<select id="buySup">'+r.suppliers.map(function(s){return '<option value="'+s.id+'">'+esc(s.name)+'</option>';}).join('')+'</select></label>'
   +'<label>Ingrediente<select id="buyIng">'+catalogo.map(function(i){return '<option value="'+i.id+'">'+esc(i.name)+'</option>';}).join('')+'</select></label>'
   +'<label>Quantidade<input id="buyQty" type="number" value="20"></label><label>Custo total (R$)<input id="buyCost" type="number" step="0.01"></label><button class="btn" id="buyAdd">Pedir</button></div>'
   +'<h3>Pedidos</h3>'+r.purchases.map(function(p){return '<div class="card"><p>#'+p.id+' '+esc(p.ingredient_name)+' x'+p.qty+' — '+esc(p.supplier_name)+' · '+money(+p.cost_cents)+' · '+esc(p.status)+'</p>'
     +(p.status==='pedido'?'<button class="btn" data-compra="'+p.id+'" data-st="recebido">Receber (entra no estoque)</button> <button class="btn azul" data-compra="'+p.id+'" data-st="cancelado">Cancelar</button>':'')+'</div>';}).join('');
   document.getElementById('supAdd').onclick=function(){api('addsupplier',{name:document.getElementById('supNome').value,contact:document.getElementById('supContato').value}).then(vPainel);};
   document.getElementById('buyAdd').onclick=function(){api('createpurchase',{supplierId:+document.getElementById('buySup').value,ingredientId:+document.getElementById('buyIng').value,qty:+document.getElementById('buyQty').value,costCents:Math.round(parseFloat(document.getElementById('buyCost').value||0)*100)}).then(vPainel);};
   app.querySelectorAll('[data-compra]').forEach(function(b){b.onclick=function(){api('setpurchasestatus',{purchaseId:+b.dataset.compra,status:b.dataset.st}).then(vPainel);};});});
 }else if(papel==='estoque'){
  app.innerHTML='<h2>Estoque</h2>'+catalogo.map(function(i){return '<div class="card"><b>'+esc(i.name)+'</b> '+(i.stockQty<=i.minStock?'⚠️ abaixo do mínimo':'')
   +'<label>Quantidade<input type="number" id="est-'+i.id+'" value="'+i.stockQty+'"></label><label>Mínimo<input type="number" id="min-'+i.id+'" value="'+i.minStock+'"></label><button class="btn" data-estoque="'+i.id+'">Salvar contagem</button></div>';}).join('');
  app.querySelectorAll('[data-estoque]').forEach(function(b){b.onclick=function(){api('stockadjust',{ingredientId:+b.dataset.estoque,stockQty:+document.getElementById('est-'+b.dataset.estoque).value,minStock:+document.getElementById('min-'+b.dataset.estoque).value}).then(function(){alert('Estoque salvo');});};});
 }else return ir('montar');
}
function render(){
 if(viewsPermitidas().indexOf(view)<0)view=telaInicial();
 topo();
 if(view==='jogo'){app.innerHTML='<div id="jogo"></div>';window.ZBGame(document.getElementById('jogo'),api,esc);}
 else if(view==='entrar')vEntrar(); else if(view==='conta')vConta(); else if(view==='pedidos')vPedidos();
 else if(view==='sobre')vSobre(); else if(view==='enderecos')vEnderecos(); else if(view==='contato')vContato();
 else if(view==='painel')vPainel(); else vMontar();
}
api('bootstrap',{}).then(function(r){catalogo=r.catalog;settings=r.settings;user=r.user;render();})
 .catch(function(e){app.innerHTML='<div class="card"><h2>Quase lá</h2><p>'+esc(e.message)+'</p><p>Se acabou de subir os arquivos, crie o config.php e abra o instalar.php uma vez.</p></div>';});
})();
