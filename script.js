var COLS=[["idea","💡 Idea"],["grabado","🎬 Grabado"],["subido","🚀 Subido"]];
var PALCOL=["#d97706","#db2777","#059669","#2563eb","#7c3aed","#0891b2"],MAXP=6;
function colsDe(t){return t&&Array.isArray(t.cols)&&t.cols.length?t.cols:COLS.map(function(c){return {id:c[0],nombre:c[1]}})}
var ideas=[],boards=[],me="",bid="",visto="",editId=null,foto="",dragId=null,db=null,auth=null,subs=[],unsubC=null,registro=true;
var $=function(id){return document.getElementById(id)};
var lectura=false,pend=null,irA="",linkId="";
try{var _p=new URLSearchParams(location.search),_b=_p.get("unirse"),_k=_p.get("k"),_r=_p.get("r");if(_b&&_k&&(_r==="e"||_r==="v"))pend={b:_b,k:_k,r:_r}}catch(e){}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return "&#"+c.charCodeAt(0)+";"})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function toast(t){$("toast").textContent=t;$("toast").hidden=false;setTimeout(function(){$("toast").hidden=true},3500)}
function fallo(){toast("No se pudo guardar. Revisa tu conexión o tu permiso para editar.")}

var firebaseConfig = {
  apiKey: "AIzaSyAHLtuF_aXbBPro_PpSu3m5F5x5-a405F8",
  authDomain: "tablerodegrabaciones-af4ee.firebaseapp.com",
  projectId: "tablerodegrabaciones-af4ee",
  storageBucket: "tablerodegrabaciones-af4ee.firebasestorage.app",
  messagingSenderId: "173659225696",
  appId: "1:173659225696:web:a4e400cc038f72a7484d05"
};

var mem={},oyentes=[];try{mem=JSON.parse(ls("db-v2")||"{}")}catch(e){}
function filas(c,f,op,v){return Object.keys(mem[c]||{}).map(function(k){return Object.assign({},mem[c][k],{id:k})}).filter(function(d){return op==="=="?d[f]===v:(d[f]||[]).indexOf(v)>=0})}
function commit(){if(ls("db-v2",JSON.stringify(mem))===null)toast("No hay espacio en este navegador: el último cambio no se guardó.");oyentes.slice().forEach(function(f){f()})}
var store={
  get:async function(c,i){if(!db)return (mem[c]||{})[i]||null;var s=await Promise.race([db.collection(c).doc(i).get(),new Promise(function(_,rej){setTimeout(function(){rej({code:"firestore-timeout"})},10000)})]);return s.exists?s.data():null},
  set:async function(c,i,d){if(db)return db.collection(c).doc(i).set(d);(mem[c]=mem[c]||{})[i]=d;commit()},
  upd:async function(c,i,d){if(db)return db.collection(c).doc(i).update(d);Object.assign(mem[c][i],d);commit()},
  del:async function(c,i){if(db)return db.collection(c).doc(i).delete();delete mem[c][i];commit()},
  watch:function(c,f,op,v,cb){
    if(db)return db.collection(c).where(f,op,v).onSnapshot(function(q){cb(q.docs.map(function(d){return Object.assign({},d.data(),{id:d.id})}))},function(){toast("No se pudieron cargar los datos. Recarga la página.")});
    var fn=function(){cb(filas(c,f,op,v))};oyentes.push(fn);fn();return function(){oyentes.splice(oyentes.indexOf(fn),1)}
  }
};

function render(){
  var act=actual(),ro=soloVer();$("titulo").textContent=act?act.nombre+(ro?" (solo ver)":""):"Mis tableros";
  $("board").hidden=$("nueva").hidden=$("puntos").hidden=!act;$("nueva").hidden=!act||ro;$("vacio").hidden=!!act;
  var b=$("board");b.innerHTML="";var nc=colsDe(act).length;b.style.setProperty("--n",nc);b.style.setProperty("--w",nc>4?"230px":"0px");
  var cs0=colsDe(act),ids=cs0.map(function(x){return x.id});cs0.forEach(function(c0,ci){var c=[c0.id,c0.nombre];
    var list=ideas.filter(function(i){return (ids.indexOf(i.estado)>=0?i.estado:ids[0])===c[0]});
    var col=document.createElement("section");col.className="col";col.dataset.estado=c[0];col.style.setProperty("--c",PALCOL[ci%PALCOL.length]);
    col.innerHTML='<h2>'+esc(c[1])+' <span class="count">'+list.length+'</span></h2>';
    if(!list.length)col.insertAdjacentHTML("beforeend",'<div class="empty">'+(ro?'Todavía no hay ideas aquí.':ci===0?'Pulsa “Nueva idea” para empezar.':'Arrastra una idea aquí.')+'</div>');
    list.forEach(function(i){
      var k=document.createElement("article");k.className="card"+(ro?" ro":"");k.draggable=!ro;k.tabIndex=0;k.dataset.id=i.id;
      k.innerHTML=(String(i.foto).indexOf("data:image/")===0?'<img src="'+esc(i.foto)+'" alt="">':'')+'<div class="b"><h3>'+esc(i.nombre)+'</h3>'+(i.desc?'<p>'+esc(i.desc)+'</p>':'')+whoHtml(i)+'</div>';
      k.addEventListener("click",function(){abrir(i.id)});
      k.addEventListener("keydown",function(e){if(e.key==="Enter")abrir(i.id)});
      k.addEventListener("dragstart",function(e){dragId=i.id;k.classList.add("drag");e.dataTransfer.setData("text/plain",i.id);e.dataTransfer.effectAllowed="move"});
      k.addEventListener("dragend",function(){k.classList.remove("drag")});
      col.appendChild(k);
    });
    col.addEventListener("dragover",function(e){e.preventDefault();col.classList.add("over")});
    col.addEventListener("dragleave",function(){col.classList.remove("over")});
    col.addEventListener("drop",function(e){
      e.preventDefault();col.classList.remove("over");
      if(ro)return;var it=ideas.find(function(x){return x.id===dragId});
      if(it)store.upd("cards",it.id,{estado:c[0]}).catch(fallo);
    });
    b.appendChild(col);
  });
}

function abrir(id){
  editId=id||null;foto="";$("err").textContent="";$("foto").value="";
  var it=id?ideas.find(function(x){return x.id===id}):null;
  lectura=soloVer();
  $("dtitle").textContent=lectura?"Ver idea":it?"Editar idea":"Nueva idea";
  $("nombre").value=it?it.nombre:"";$("desc").value=it?it.desc:"";parts=it?listaPart(it).slice():[];$("part").value="";renderChips();
  foto=it?it.foto||"":"";mostrarFoto();
  ["nombre","desc","part"].forEach(function(k){$(k).disabled=lectura});
  ["part","addfoto","quitar","save"].forEach(function(k){$(k).hidden=lectura});
  $("cancel").textContent=lectura?"Cerrar":"Cancelar";
  $("del").hidden=!it||lectura;$("del").dataset.sure="";$("del").textContent="Eliminar";
  $("dlg").showModal();if(!lectura)$("nombre").focus();
}
function mostrarFoto(){$("prev").style.display=foto?"block":"none";if(foto)$("pimg").src=foto;$("aflabel").textContent=foto?"Cambiar foto":"Añadir foto"}
$("addfoto").onclick=function(){$("foto").click()};

var parts=[],PAL=["#7c3aed","#db2777","#0891b2","#16a34a","#ea580c","#2563eb","#c026d3","#0d9488"];
function pcol(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%997;return PAL[h%PAL.length]}
function chipHtml(n,x){return '<span class="chip" style="--cc:'+pcol(n)+'"><span class="av">'+esc(n.charAt(0).toUpperCase())+'</span>'+esc(n)+(x?'<button type="button" aria-label="Quitar participante">×</button>':'')+'</span>'}
function listaPart(i){return Array.isArray(i.parts)?i.parts:(i.part?i.part.split(",").map(function(s){return s.trim()}).filter(Boolean):[])}
function whoHtml(i){var p=listaPart(i);return p.length?'<div class="whos">'+p.map(function(n){return chipHtml(n,false)}).join("")+'</div>':''}
function renderChips(){
  var box=$("chips");box.querySelectorAll(".chip").forEach(function(c){c.remove()});
  parts.forEach(function(n,i){
    var s=document.createElement("span");s.innerHTML=chipHtml(n,!lectura);var c=s.firstChild;
    var bt=c.querySelector("button");if(bt)bt.onclick=function(){parts.splice(i,1);renderChips();$("part").focus()};
    box.insertBefore(c,$("part"));
  });
}
function addPart(){var v=$("part").value.replace(/,/g," ").trim();if(v&&parts.indexOf(v)<0)parts.push(v);$("part").value="";renderChips()}
$("part").addEventListener("keydown",function(e){
  if(e.key==="Enter"||e.key===","){e.preventDefault();addPart()}
  else if(e.key==="Backspace"&&!this.value&&parts.length){parts.pop();renderChips()}
});
$("nueva").onclick=function(){abrir()};
$("cancel").onclick=function(){$("dlg").close()};
$("quitar").onclick=function(){foto="";$("foto").value="";mostrarFoto()};
$("foto").onchange=function(e){
  var f=e.target.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    var img=new Image();
    img.onload=function(){
      var m=600,s=Math.min(1,m/Math.max(img.width,img.height));
      var cv=document.createElement("canvas");cv.width=img.width*s;cv.height=img.height*s;
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
      foto=cv.toDataURL("image/jpeg",.78);mostrarFoto();
    };
    img.src=r.result;
  };
  r.readAsDataURL(f);
};
$("save").onclick=async function(){
  if(soloVer())return;
  var n=$("nombre").value.trim();
  if(!n){$("err").textContent="Escribe un nombre para la idea.";$("nombre").focus();return}
  addPart();var d={nombre:n,desc:$("desc").value.trim(),parts:parts.slice(),foto:foto};
  try{
    if(editId)await store.upd("cards",editId,d);
    else await store.set("cards",uid("i"),Object.assign({board:bid,estado:colsDe(actual())[0].id},d));
    $("dlg").close();
  }catch(e){$("err").textContent="No se pudo guardar. Prueba con una foto más pequeña o revisa tu permiso."}
};
function dosToques(btn,texto,accion){
  btn.textContent=texto;btn.dataset.sure="";
  btn.onclick=function(){if(btn.dataset.sure){btn.dataset.sure="";btn.textContent=texto;accion();return}btn.dataset.sure="1";btn.textContent="Toca otra vez para confirmar"}
}
function esMiembro(x){return x.members.indexOf(me)>=0||(x.viewers||[]).indexOf(me)>=0}
function actual(){return boards.find(function(x){return x.id===bid&&esMiembro(x)})}
function soloVer(){var a=actual();return !!a&&a.members.indexOf(me)<0}
function abrirTablero(id){
  bid=id;ideas=[];ls("tablero-"+me,id);if(unsubC)unsubC();unsubC=null;
  if(id)unsubC=store.watch("cards","board","==",id,function(r){ideas=r.sort(function(a,b){return a.id<b.id?-1:1});render()});
  render();lista();
}
function fila(texto,clase,fn){var x=document.createElement("button");x.textContent=texto;x.className=clase;x.onclick=fn;return x}
function lista(){
  var box=$("lista");box.innerHTML="";
  var mias=boards.filter(esMiembro),inv=boards.filter(function(x){return (x.invited||[]).indexOf(me)>=0});
  mias.forEach(function(t){
    var f=document.createElement("div");f.className="fila";
    f.append(fila(t.nombre+(t.members.indexOf(me)<0?" (solo ver)":""),"nom"+(t.id===bid?" sel":""),function(){$("drawer").close();abrirTablero(t.id)}),fila("⋮","ico",function(){opciones(t)}));
    f.lastChild.setAttribute("aria-label","Opciones de "+t.nombre);box.appendChild(f);
  });
  inv.forEach(function(t){
    var p=document.createElement("p");p.textContent=t.owner+" te invitó a «"+t.nombre+"»";
    var f=document.createElement("div");f.className="fila";
    var sin=t.invited.filter(function(u){return u!==me});
    f.append(fila("Aceptar","primary",function(){store.upd("boards",t.id,{invited:sin,members:t.members.concat(me),viewers:(t.viewers||[]).filter(function(u){return u!==me})}).then(function(){$("drawer").close();abrirTablero(t.id)},fallo)}),
      fila("Rechazar","",function(){store.upd("boards",t.id,{invited:sin}).catch(fallo)}));
    box.append(p,f);
  });
  $("menu").textContent=inv.length?"☰ "+inv.length:"☰";
}
function opciones(t){
  var dueño=t.owner===me,ver=t.members.indexOf(me)<0;$("oinv").hidden=ver;$("oedit").hidden=!dueño;$("oedit").onclick=function(){$("opts").close();abrirNT(t)};$("otitle").textContent=t.nombre;
  $("oinv").onclick=function(){$("opts").close();$("inv").showModal();
  $("iporlink").onclick=function(){$("inv").close();compartirLink(t.id)};
  $("ipornombre").onclick=function(){$("inv").close();preguntar("Nombre de usuario a invitar","Enviar invitación",async function(v){
    var u=v.toLowerCase(),x=boards.find(function(b){return b.id===t.id});
    if(!x)return "Esa tabla ya no existe.";
    if(x.members.indexOf(u)>=0)return "Esa persona ya está en la tabla.";
    if(!/^[a-z0-9_.-]{3,20}$/.test(u)||!await store.get("users",u))return "No existe ningún usuario con ese nombre.";
    await store.upd("boards",t.id,{invited:(x.invited||[]).filter(function(i){return i!==u}).concat(u)});toast("Invitación enviada a "+u)});};};
  dosToques($("odel"),dueño?"Eliminar tabla":"Salir de la tabla",async function(){
    $("opts").close();
    try{
      if(dueño){
        if(bid===t.id)abrirTablero("");
        var cs=db?(await db.collection("cards").where("board","==",t.id).get()).docs:filas("cards","board","==",t.id);
        for(var c of cs)await store.del("cards",c.id);
        await store.del("boards",t.id);
      }else await store.upd("boards",t.id,{members:t.members.filter(function(u){return u!==me}),viewers:(t.viewers||[]).filter(function(u){return u!==me})});
    }catch(e){fallo()}
  });
  $("opts").showModal();
}
function token(){var a=new Uint8Array(12);crypto.getRandomValues(a);return Array.from(a,function(x){return x.toString(16).padStart(2,"0")}).join("")}
function urlLink(t,r){return location.origin+location.pathname+"?unirse="+encodeURIComponent(t.id)+"&r="+r+"&k="+(r==="e"?t.linkE:t.linkV)}
async function mostrarLink(nuevo){
  var t=boards.find(function(b){return b.id===linkId});if(!t)return;
  var r=document.querySelector("input[name=rol]:checked").value,campo=r==="e"?"linkE":"linkV";
  if(!t[campo]||nuevo){
    var d={};d[campo]=token();
    try{await store.upd("boards",t.id,d);t[campo]=d[campo]}
    catch(e){$("lurl").value="";$("lmsg").textContent="No se pudo crear el enlace. Inténtalo de nuevo.";return}
  }
  $("lurl").value=urlLink(t,r);
  $("lmsg").textContent=nuevo?"Enlace nuevo creado. El anterior de este tipo ya no funciona.":"";
}
function compartirLink(id){
  linkId=id;$("lmsg").textContent="";$("lurl").value="";
  document.querySelector("input[name=rol][value=e]").checked=true;
  $("lnuevo").dataset.sure="";$("lnuevo").textContent="Crear enlace nuevo";
  $("lnk").showModal();return mostrarLink();
}
$("icancel").onclick=function(){$("inv").close()};
$("lcerrar").onclick=function(){$("lnk").close()};
document.querySelectorAll("input[name=rol]").forEach(function(x){x.onchange=function(){mostrarLink()}});
dosToques($("lnuevo"),"Crear enlace nuevo",function(){mostrarLink(true)});
$("lcopiar").onclick=async function(){
  var u=$("lurl").value;if(!u)return;
  try{await navigator.clipboard.writeText(u);$("lmsg").textContent="¡Enlace copiado!"}
  catch(e){$("lurl").select();var ok=false;try{ok=document.execCommand("copy")}catch(e2){}$("lmsg").textContent=ok?"¡Enlace copiado!":"Selecciónalo y cópialo con Ctrl + C."}
};
function iraTabla(id){irA=id;if(boards.some(function(x){return x.id===id&&esMiembro(x)})){irA="";abrirTablero(id)}}
async function unirse(){
  if(!pend)return;var p=pend;pend=null;
  try{history.replaceState(null,"",location.pathname)}catch(e){}
  try{
    var t=await store.get("boards",p.b);
    if(!t||(p.r==="e"?t.linkE:t.linkV)!==p.k){toast("Este enlace ya no es válido. Pide uno nuevo.");return}
    var m=t.members||[],v=t.viewers||[],inv=(t.invited||[]).filter(function(u){return u!==me});
    if(m.indexOf(me)>=0){toast("Ya participas en «"+t.nombre+"».");iraTabla(p.b);return}
    if(p.r==="e"){
      await store.upd("boards",p.b,{members:m.concat(me),viewers:v.filter(function(u){return u!==me}),invited:inv});
      toast("Te uniste a «"+t.nombre+"» con permiso para editar.");
    }else if(v.indexOf(me)>=0){toast("Ya puedes ver «"+t.nombre+"».")}
    else{
      await store.upd("boards",p.b,{viewers:v.concat(me),invited:inv});
      toast("Te uniste a «"+t.nombre+"» en modo solo ver.");
    }
    iraTabla(p.b);
  }catch(e){toast("No se pudo abrir el enlace. Revisa tu conexión e inténtalo de nuevo.")}
}
var pasosTmp=[],ntBoard=null;
function pasosHtml(){
  var box=$("ntpasos");box.innerHTML="";
  pasosTmp.forEach(function(p,i){
    var f=document.createElement("div");f.className="paso";
    var inp=document.createElement("input");inp.type="text";inp.maxLength=24;inp.value=p.nombre;inp.setAttribute("aria-label","Nombre del paso "+(i+1));
    inp.oninput=function(){p.nombre=inp.value};
    var x=document.createElement("button");x.type="button";x.textContent="×";x.setAttribute("aria-label","Quitar paso "+(i+1));
    x.onclick=function(){if(pasosTmp.length<=1){$("nterr").textContent="Tiene que haber al menos un paso.";return}$("nterr").textContent="";pasosTmp.splice(i,1);pasosHtml()};
    f.append(inp,x);box.appendChild(f);
  });
  $("ntmas").hidden=pasosTmp.length>=MAXP;
}
function abrirNT(t){
  ntBoard=t||null;$("nterr").textContent="";
  pasosTmp=colsDe(t).map(function(c){return {id:c.id,nombre:c.nombre}});
  $("nttitle").textContent=t?"Editar tablero":"Nuevo tablero";$("ntok").textContent=t?"Guardar cambios":"Crear tablero";
  $("nthint").hidden=!t;$("ntnombre").value=t?t.nombre:"";
  pasosHtml();$("nt").showModal();$("ntnombre").focus();
}
$("ntmas").onclick=function(){if(pasosTmp.length>=MAXP)return;pasosTmp.push({id:uid("p"),nombre:""});pasosHtml();var i=$("ntpasos").querySelectorAll("input");i[i.length-1].focus()};
$("ntcancel").onclick=function(){$("nt").close()};
$("ntok").onclick=async function(){
  var err=function(m){$("nterr").textContent=m},n=$("ntnombre").value.trim();
  if(!n)return err("Escribe un nombre para el tablero.");
  var pasos=pasosTmp.map(function(p){return {id:p.id,nombre:p.nombre.trim()}});
  if(!pasos.length)return err("Tiene que haber al menos un paso.");
  if(pasos.some(function(p){return !p.nombre}))return err("Todos los pasos necesitan un nombre.");
  $("ntok").disabled=true;
  try{
    if(ntBoard){
      var id=ntBoard.id,ids=pasos.map(function(p){return p.id});
      await store.upd("boards",id,{nombre:n,cols:pasos});
      var cs=db?(await db.collection("cards").where("board","==",id).get()).docs:filas("cards","board","==",id);
      for(var c of cs){var d=typeof c.data==="function"?c.data():c;if(ids.indexOf(d.estado)<0)await store.upd("cards",c.id,{estado:ids[0]})}
      $("nt").close();
    }else{
      var nid=uid("b");
      await store.set("boards",nid,{nombre:n,owner:me,members:[me],invited:[],viewers:[],cols:pasos});
      $("nt").close();abrirTablero(nid);
    }
  }catch(e){err("No se pudo guardar. Inténtalo de nuevo.")}
  $("ntok").disabled=false;
};
function preguntar(etiqueta,boton,fn){
  $("alabel").textContent=etiqueta;$("aok").textContent=boton;$("ainput").value="";$("aerr").textContent="";
  $("aok").onclick=async function(){
    var v=$("ainput").value.trim();if(!v){$("aerr").textContent="Este campo está vacío.";return}
    $("aok").disabled=true;
    try{var m=await fn(v);if(m)$("aerr").textContent=m;else $("ask").close()}catch(e){$("aerr").textContent="No se pudo guardar. Inténtalo de nuevo."}
    $("aok").disabled=false;
  };
  $("ask").showModal();$("ainput").focus();
}
$("ainput").onkeydown=function(e){if(e.key==="Enter")$("aok").click()};
function nuevoTablero(){$("drawer").close();abrirNT()}
$("crear").onclick=$("crear1").onclick=nuevoTablero;
$("menu").onclick=function(){$("drawer").showModal()};
$("cerrarm").onclick=function(){$("drawer").close()};
$("puntos").onclick=function(){var t=actual();if(t)opciones(t)};
$("ocancel").onclick=function(){$("opts").close()};
$("acancel").onclick=function(){$("ask").close()};

function ver(o,si){
  $(o.dataset.de).type=si?"text":"password";o.setAttribute("aria-pressed",si);o.setAttribute("aria-label",si?"Ocultar contraseña":"Mostrar contraseña");
}
document.querySelectorAll(".ojo").forEach(function(o){o.onclick=function(){ver(o,o.getAttribute("aria-pressed")!=="true")}});
function modo(){
  $("lsub").textContent=(registro?"Crea tu cuenta para entrar.":"Entra a tu cuenta.")+(pend?" Así podrás unirte a la tabla que te compartieron.":"");
  $("lgo").textContent=registro?"Crear cuenta":"Entrar";$("lswap").textContent=registro?"Ya tengo una cuenta":"Crear una cuenta nueva";$("lerr").textContent="";
  $("rep").hidden=!registro;$("pass").autocomplete=registro?"new-password":"current-password";$("pass").value=$("pass2").value="";
  document.querySelectorAll(".ojo").forEach(function(o){ver(o,false)});
}
async function hash(p,salt){var h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+p));return Array.from(new Uint8Array(h),function(x){return x.toString(16).padStart(2,"0")}).join("")}
function emailDe(u){return u+"@tablerodegrabaciones.local"}

function entrar(u){
  me=u;ls("sesion",u);$("login").hidden=true;$("app").hidden=false;$("yo").textContent="👤 "+u;
  if(Array.isArray(subs)){subs.forEach(function(fn){if(typeof fn==="function")fn()})}
  var primera=true,todos={members:[],invited:[],viewers:[]};
  function junta(){
    var m={};todos.members.concat(todos.invited,todos.viewers).forEach(function(t){m[t.id]=t});
    boards=Object.values(m).sort(function(a,b){return a.id<b.id?-1:1});
    if(actual())visto=bid;else if(bid&&visto===bid){abrirTablero("");return}
    var g=ls("tablero-"+me),mias=boards.filter(esMiembro);
    if(irA&&mias.some(function(x){return x.id===irA})){var d=irA;irA="";primera=false;abrirTablero(d);return}
    if(primera&&mias.length){primera=false;abrirTablero(mias.some(function(x){return x.id===g})?g:mias[0].id);return}
    render();lista();
  }
  subs=["members","invited","viewers"].map(function(f){return store.watch("boards",f,"array-contains",u,function(r){todos[f]=r;junta()})});unirse();
  render();
}

async function migrar(u){
  var v=[];try{v=JSON.parse(ls("ideas-v1")||"[]")}catch(e){}
  if(!v.length)return;var id=uid("b");
  await store.set("boards",id,{nombre:"Mi primer tablero",owner:u,members:[u],invited:[],viewers:[]});
  for(var i of v){var d=Object.assign({},i,{board:id});delete d.id;await store.set("cards",i.id,d)}
  ls("ideas-v1","[]");
}

$("lgo").onclick=async function(){
  var u=$("user").value.trim().toLowerCase(),p=$("pass").value,err=function(t){$("lerr").textContent=t};
  if(!/^[a-z0-9_.-]{3,20}$/.test(u))return err("El usuario debe tener de 3 a 20 letras o números, sin espacios.");
  if(p.length<6)return err("La contraseña debe tener al menos 6 caracteres.");
  if(registro&&p!==$("pass2").value)return err("Las dos contraseñas no coinciden.");
  $("lgo").disabled=true;
  try{
    if(registro){
      if(auth)await auth.createUserWithEmailAndPassword(emailDe(u),p);
      var x=await store.get("users",u);
      if(!x){
        var salt=uid("s");
        await store.set("users",u,{salt:salt,hash:await hash(p,salt)});
      }
      await migrar(u);
      $("pass").value="";
      entrar(u);
    }else{
      if(auth)await auth.signInWithEmailAndPassword(emailDe(u),p);
      var x=await store.get("users",u);
      if(!x){
        var salt=uid("s");
        await store.set("users",u,{salt:salt,hash:await hash(p,salt)});
      }
      $("pass").value="";
      entrar(u);
    }
  }catch(e){
    if(e&&e.code==="firestore-timeout")err("Firestore no responde. Revisa que la base de datos esté creada y que las reglas estén publicadas.");
    else if(e&&e.code==="auth/email-already-in-use")err("Ese nombre de usuario ya existe.");
    else if(e&&e.code==="auth/weak-password")err("La contraseña debe tener al menos 6 caracteres.");
    else if(e&&(e.code==="auth/user-not-found"||e.code==="auth/wrong-password"||e.code==="auth/invalid-credential"))err("Usuario o contraseña incorrectos.");
    else err("No se pudo conectar ("+(e.code||e.message||"error")+").");
  }
  $("lgo").disabled=false;
};
$("pass").onkeydown=$("pass2").onkeydown=function(e){if(e.key==="Enter")$("lgo").click()};
$("lswap").onclick=function(){registro=!registro;modo()};
$("salir").onclick=async function(){
  ls("sesion","");
  if(auth){try{await auth.signOut()}catch(e){}}
  location.reload();
};
dosToques($("del"),"Eliminar",function(){store.del("cards",editId).then(function(){$("dlg").close()},fallo)});

(async function(){
  try{
    if(window.firebase&&window.firebase.initializeApp){
      var app=firebase.apps.length?firebase.app():firebase.initializeApp(firebaseConfig);
      db=firebase.firestore(app);
      auth=firebase.auth(app);
    }
  }catch(e){}
  var u=ls("sesion");
  if(auth){
    await new Promise(function(res){
      var off=auth.onAuthStateChanged(function(user){off();if(!user)u="";res()});
    });
  }
  try{if(u&&!await store.get("users",u)){ls("sesion","");u=""}}catch(e){u=""}
  registro=false;modo();
  if(u)entrar(u);else $("login").hidden=false;
})();