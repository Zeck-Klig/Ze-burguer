// Zé Burger — jogo Plantão do Zé (estações estilo Papa's: Pedido, Chapa, Montagem, Acompanhamento)
window.ZBGame=function(el,api,esc){
 var nomes=['Júlia','Rafa','Bia','Caio','Luna','Theo','Marina','Enzo'];
 var receitas=[
  {nome:'Smash clássico',camadas:['Pão brioche','Smash 90g','Cheddar','Alface crocante','Maionese da casa'],ponto:'ao ponto',bebida:'Refrigerante lata'},
  {nome:'X-Bacon da casa',camadas:['Pão com gergelim','Blend da casa 160g','Muçarela','Bacon crocante','Barbecue defumado'],ponto:'bem passado',bebida:'Milkshake de ovomaltine'},
  {nome:'Veggie da esquina',camadas:['Pão integral','Blend veggie','Queijo prato','Tomate','Picles'],ponto:'mal passado',bebida:'Suco de laranja'}];
 var todas=['Pão brioche','Pão com gergelim','Pão integral','Smash 90g','Blend da casa 160g','Blend veggie','Cheddar','Muçarela','Queijo prato','Alface crocante','Tomate','Picles','Bacon crocante','Maionese da casa','Barbecue defumado'];
 var bebidas=['Refrigerante lata','Suco de laranja','Milkshake de ovomaltine','Água mineral'];
 var st=JSON.parse(localStorage.getItem('zb-game')||'null')||{pontos:0,combo:0,cliente:0};
 var atual=null,estacao='pedido',montadas=[],grelha=null,bebidaPronta=false,paciencia=100,timer=null,deitado=false;
 function salvar(){localStorage.setItem('zb-game',JSON.stringify(st));}
 function novoCliente(){atual={nome:nomes[st.cliente%nomes.length],receita:receitas[st.cliente%receitas.length]};montadas=[];grelha=null;bebidaPronta=false;paciencia=100;estacao='pedido';render(true);}
 function render(chegou){
  if(!atual){el.innerHTML='<div class="palco"><h2>Plantão do Zé</h2><p>Tu é o chapeiro da casa: lê a comanda, grelha no ponto, monta na ordem e serve antes da paciência acabar. Precisão, rapidez e combo viram pontos e gorjeta.</p><p><b>Pontos:</b> '+st.pontos+' · <b>Combo:</b> x'+st.combo+'</p><button class="btn" id="gStart">Começar o plantão</button> <button class="btn azul" id="gDeitado">Jogar deitado</button><div id="gRanking"></div></div>';
   el.querySelector('#gStart').onclick=novoCliente; el.querySelector('#gDeitado').onclick=function(){deitado=true;novoCliente();};
   api('ranking',{}).then(function(r){var d=el.querySelector('#gRanking');if(d&&r.scores)d.innerHTML='<h3>Ranking</h3>'+r.scores.map(function(s){return '<p>'+esc(s.name)+' — '+s.points+' pts</p>';}).join('');}).catch(function(){});
   return;}
  var r=atual.receita;
  var corpo='';
  if(estacao==='pedido')corpo='<div class="cliente card"><h3>'+esc(atual.nome)+' chegou!</h3><p><b>'+esc(r.nome)+'</b> · carne '+esc(r.ponto)+'</p><ol>'+r.camadas.map(function(c){return '<li>'+esc(c)+'</li>';}).join('')+'</ol><p>Bebida: '+esc(r.bebida)+'</p><button class="btn" data-ir="chapa">Ir pra chapa</button></div>';
  if(estacao==='chapa')corpo='<div class="card"><h3>Chapa 🔥 ponto: '+esc(r.ponto)+'</h3><p>'+(grelha?('Grelhando… '+grelha.segundos+'s '+(grelha.virado?'· virado ✓':'· vira na metade!')):'Coloca o blend na chapa.')+'</p><button class="btn" id="gBlend">Colocar blend</button> <button class="btn azul" id="gVirar">Virar</button> <button class="btn" id="gTirar">Tirar da chapa</button></div>';
  if(estacao==='montagem')corpo='<div class="card"><h3>Montagem</h3><p>Próxima camada: <b>'+esc(r.camadas[montadas.length]||'pronto!')+'</b></p><div class="pilha">'+montadas.map(function(c){return '<div class="camada" style="background:#ffd166">'+esc(c)+'</div>';}).join('')+'</div><div>'+todas.map(function(c){return '<button class="chip" data-camada="'+esc(c)+'">'+esc(c)+'</button>';}).join('')+'</div></div>';
  if(estacao==='acompanhamento')corpo='<div class="card"><h3>Acompanhamento 🥤 '+esc(r.bebida)+'</h3><div class="copo"><div class="canudo"></div><div class="liquido" id="gLiquido" style="height:'+(bebidaPronta?82:0)+'%"></div></div><div>'+bebidas.map(function(b){return '<button class="chip" data-bebida="'+esc(b)+'">'+esc(b)+'</button>';}).join('')+'</div></div>';
  el.innerHTML='<div class="palco'+(deitado?' deitado':'')+'"><div class="giro"><p><b>Cliente:</b> '+esc(atual.nome)+' · <b>Paciência:</b> '+Math.max(0,Math.round(paciencia))+'% · <b>Pontos:</b> '+st.pontos+' · Combo x'+st.combo+'</p>'+corpo
   +'<div class="estacoes">'+['pedido','chapa','montagem','acompanhamento'].map(function(e){return '<button data-est="'+e+'" class="'+(estacao===e?'sel':'')+'">'+e[0].toUpperCase()+e.slice(1)+'</button>';}).join('')
   +'<button id="gServir" style="background:var(--azul);color:#fff">Servir 🛎️</button><button id="gGirar">↻ Girar</button><button id="gSair">Sair</button></div></div></div>';
  el.querySelectorAll('[data-est]').forEach(function(b){b.onclick=function(){estacao=b.dataset.est;render();};});
  el.querySelectorAll('[data-ir]').forEach(function(b){b.onclick=function(){estacao=b.dataset.ir;render();};});
  var bb=el.querySelector('#gBlend'); if(bb)bb.onclick=function(){grelha={segundos:0,virado:false};render();};
  var bv=el.querySelector('#gVirar'); if(bv)bv.onclick=function(){if(grelha)grelha.virado=true;render();};
  var bt=el.querySelector('#gTirar'); if(bt)bt.onclick=function(){estacao='montagem';render();};
  el.querySelectorAll('[data-camada]').forEach(function(b){b.onclick=function(){montadas.push(b.dataset.camada);render();};});
  el.querySelectorAll('[data-bebida]').forEach(function(b){b.onclick=function(){bebidaPronta=(b.dataset.bebida===r.bebida);var l=el.querySelector('#gLiquido');if(l){l.style.height='0%';requestAnimationFrame(function(){l.style.height='82%';});}setTimeout(render,900);};});
  el.querySelector('#gGirar').onclick=function(){deitado=!deitado;render();};
  el.querySelector('#gSair').onclick=function(){atual=null;deitado=false;clearInterval(timer);render();};
  el.querySelector('#gServir').onclick=servir;
  clearInterval(timer); timer=setInterval(function(){paciencia-=0.7;if(grelha&&estacao==='chapa')grelha.segundos++;if(paciencia<=0){st.combo=0;salvar();alert(atual.nome+' cansou de esperar!');st.cliente++;novoCliente();}},1000);
 }
 function servir(){
  var r=atual.receita,certas=montadas.filter(function(c,i){return c===r.camadas[i];}).length;
  var pontos=certas*20+(bebidaPronta?30:0)+(grelha&&grelha.virado?20:0)+Math.round(Math.max(0,paciencia)/2);
  var perfeito=certas===r.camadas.length&&bebidaPronta;
  st.combo=perfeito?st.combo+1:0; pontos+=st.combo*10; st.pontos+=pontos; st.cliente++; salvar();
  api('submitscore',{points:st.pontos}).catch(function(){});
  el.innerHTML='<div class="palco bandeja"><h2>🛎️ Servido!</h2><p>'+esc(atual.nome)+' avaliou: camadas '+certas+'/'+r.camadas.length+(bebidaPronta?' · bebida certa ✓':' · bebida errada')+'</p><p class="preco">+'+pontos+' pontos</p><button class="btn" id="gProximo">Chamar próximo cliente</button></div>';
  el.querySelector('#gProximo').onclick=novoCliente;
 }
 render();
};
