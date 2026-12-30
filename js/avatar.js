// Zé Burger — mascote hambúrguer e criador de avatar (boné, roupa, camadas, formato, tamanho)
window.ZBAvatar=function(a){
 a=Object.assign({bone:'azul',roupa:'listrada',camadas:2,formato:'redondo',tamanho:1,expressao:'feliz',acessorio:'espatula'},a||{});
 var cores={azul:'#0057ff',laranja:'#ff6a00',preto:'#17233b',vermelho:'#e63946',verde:'#1faa59'};
 var bone=cores[a.bone]||cores.azul, rx=a.formato==='largao'?18:42, w=120*a.tamanho;
 var camadas=''; for(var i=0;i<Math.min(5,a.camadas);i++){camadas+='<rect x="18" y="'+(78-i*9)+'" width="84" height="9" rx="5" fill="'+['#7a3b12','#ffb703','#1faa59','#e63946','#ffd166'][i]+'"/>';}
 var boca=a.expressao==='surpreso'?'<circle cx="60" cy="70" r="6" fill="#17233b"/>':'<path d="M45 66 Q60 80 75 66" stroke="#17233b" stroke-width="5" fill="none" stroke-linecap="round"/>';
 var acessorio=a.acessorio==='oculos'?'<circle cx="45" cy="52" r="11" fill="none" stroke="#17233b" stroke-width="4"/><circle cx="75" cy="52" r="11" fill="none" stroke="#17233b" stroke-width="4"/>':
   a.acessorio==='coroa'?'<path d="M38 18 L48 4 L60 16 L72 4 L82 18 Z" fill="#ffb703" stroke="#c24e00"/>':
   '<rect x="96" y="58" width="6" height="34" fill="#8a5a2b"/><rect x="86" y="42" width="26" height="18" rx="4" fill="#c7d2e4"/>';
 var roupa=a.roupa==='terno'?'<path d="M25 104 L60 88 L95 104 L95 118 L25 118Z" fill="#17233b"/><path d="M52 96 L60 108 L68 96Z" fill="#fff"/>':
   a.roupa==='avental'?'<path d="M30 92 h60 v26 h-60z" fill="#0057ff"/><rect x="30" y="92" width="60" height="7" fill="#ff6a00"/>':
   '<path d="M25 96 h70 v22 h-70z" fill="#fff"/><rect x="25" y="101" width="70" height="6" fill="#ff6a00"/><rect x="25" y="111" width="70" height="6" fill="#0057ff"/>';
 return '<svg viewBox="0 0 120 120" width="'+w+'" height="'+w+'" role="img" aria-label="Mascote Zé Burger">'
 +'<rect x="14" y="34" width="92" height="48" rx="'+rx+'" fill="#f4a950" stroke="#c97b2d" stroke-width="3"/>'
 +camadas+'<circle cx="45" cy="54" r="6" fill="#17233b"/><circle cx="75" cy="54" r="6" fill="#17233b"/>'+boca
 +'<path d="M28 36 Q60 6 92 36 L104 36 Q60 20 16 36Z" fill="'+bone+'"/><rect x="86" y="30" width="30" height="8" rx="4" fill="'+bone+'"/>'
 +roupa+acessorio+'</svg>';
};
