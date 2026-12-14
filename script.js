var COLS=[["idea","💡 Idea"],["grabado","🎬 Grabado"],["subido","🚀 Subido"]];
var ideas=[],boards=[],me="",bid="",visto="",editId=null,foto="",dragId=null,db=null,auth=null,subs=[],unsubC=null,registro=true;
var $=function(id){return document.getElementById(id)};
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
  var act=actual();$("titulo").textContent=act?act.nombre:"Mis tableros";
  $("board").hidden=$("nueva").hidden=$("puntos").hidden=!act;$("vacio").hidden=!!act;
  var b=$("board");b.innerHTML="";
  COLS.forEach(function(c){
    var list=ideas.filter(function(i){return i.estado===c[0]});
    var col=document.createElement("section");col.className="col";col.dataset.estado=c[0];
    col.innerHTML='<h2>'+c[1]+' <span class="count">'+list.length+'</span></h2>';
    if(!list.length)col.insertAdjacentHTML("beforeend",'<div class="empty">'+(c[0]==="idea"?'Pulsa “Nueva idea” para empezar.':'Arrastra una idea aquí.')+'</div>');
    list.forEach(function(i){
      var k=document.createElement("article");k.className="card";k.draggable=true;k.tabIndex=0;k.dataset.id=i.id;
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
      var it=ideas.find(function(x){return x.id===dragId});
      if(it)store.upd("cards",it.id,{estado:c[0]}).catch(fallo);
    });
    b.appendChild(col);
  });
}

function abrir(id){
  editId=id||null;foto="";$("err").textContent="";$("foto").value="";
  var it=id?ideas.find(function(x){return x.id===id}):null;
  $("dtitle").textContent=it?"Editar idea":"Nueva idea";
  $("nombre").value=it?it.nombre:"";$("desc").value=it?it.desc:"";parts=it?listaPart(it).slice():[];$("part").value="";renderChips();
  foto=it?it.foto||"":"";mostrarFoto();
  $("del").hidden=!it;$("del").dataset.sure="";$("del").textContent="Eliminar";
  $("dlg").showModal();$("nombre").focus();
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
    var s=document.createElement("span");s.innerHTML=chipHtml(n,true);var c=s.firstChild;
    c.querySelector("button").onclick=function(){parts.splice(i,1);renderChips();$("part").focus()};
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
  var n=$("nombre").value.trim();
  if(!n){$("err").textContent="Escribe un nombre para la idea.";$("nombre").focus();return}
  addPart();var d={nombre:n,desc:$("desc").value.trim(),parts:parts.slice(),foto:foto};
  try{
    if(editId)await store.upd("cards",editId,d);
    else await store.set("cards",uid("i"),Object.assign({board:bid,estado:"idea"},d));
    $("dlg").close();
  }catch(e){$("err").textContent="No se pudo guardar. Prueba con una foto más pequeña o revisa tu permiso."}
};
function dosToques(btn,texto,accion){
  btn.textContent=texto;btn.dataset.sure="";
  btn.onclick=function(){if(btn.dataset.sure){btn.dataset.sure="";btn.textContent=texto;accion();return}btn.dataset.sure="1";btn.textContent="Toca otra vez para confirmar"}
}
function actual(){return boards.find(function(x){return x.id===bid&&x.members.indexOf(me)>=0})}
function abrirTablero(id){
  bid=id;ideas=[];ls("tablero-"+me,id);if(unsubC)unsubC();unsubC=null;
  if(id)unsubC=store.watch("cards","board","==",id,function(r){ideas=r.sort(function(a,b){return a.id<b.id?-1:1});render()});
  render();lista();
}
function fila(texto,clase,fn){var x=document.createElement("button");x.textContent=texto;x.className=clase;x.onclick=fn;return x}
function lista(){
  var box=$("lista");box.innerHTML="";
  var mias=boards.filter(function(x){return x.members.indexOf(me)>=0}),inv=boards.filter(function(x){return (x.invited||[]).indexOf(me)>=0});
  mias.forEach(function(t){
    var f=document.createElement("div");f.className="fila";
    f.append(fila(t.nombre,"nom"+(t.id===bid?" sel":""),function(){$("drawer").close();abrirTablero(t.id)}),fila("⋮","ico",function(){opciones(t)}));
    f.lastChild.setAttribute("aria-label","Opciones de "+t.nombre);box.appendChild(f);
  });
  inv.forEach(function(t){
    var p=document.createElement("p");p.textContent=t.owner+" te invitó a «"+t.nombre+"»";
    var f=document.createElement("div");f.className="fila";
    var sin=t.invited.filter(function(u){return u!==me});
    f.append(fila("Aceptar","primary",function(){store.upd("boards",t.id,{invited:sin,members:t.members.concat(me)}).then(function(){$("drawer").close();abrirTablero(t.id)},fallo)}),
      fila("Rechazar","",function(){store.upd("boards",t.id,{invited:sin}).catch(fallo)}));
    box.append(p,f);
  });
  $("menu").textContent=inv.length?"☰ "+inv.length:"☰";
}
function opciones(t){
  var dueño=t.owner===me;$("otitle").textContent=t.nombre;
  $("oinv").onclick=function(){$("opts").close();preguntar("Nombre de usuario a invitar","Enviar invitación",async function(v){
    var u=v.toLowerCase(),x=boards.find(function(b){return b.id===t.id});
    if(!x)return "Esa tabla ya no existe.";
    if(x.members.indexOf(u)>=0)return "Esa persona ya está en la tabla.";
    if(!/^[a-z0-9_.-]{3,20}$/.test(u)||!await store.get("users",u))return "No existe ningún usuario con ese nombre.";
    await store.upd("boards",t.id,{invited:(x.invited||[]).filter(function(i){return i!==u}).concat(u)});toast("Invitación enviada a "+u)})};
  dosToques($("odel"),dueño?"Eliminar tabla":"Salir de la tabla",async function(){
    $("opts").close();
    try{
      if(dueño){
        if(bid===t.id)abrirTablero("");
        var cs=db?(await db.collection("cards").where("board","==",t.id).get()).docs:filas("cards","board","==",t.id);
        for(var c of cs)await store.del("cards",c.id);
        await store.del("boards",t.id);
      }else await store.upd("boards",t.id,{members:t.members.filter(function(u){return u!==me})});
    }catch(e){fallo()}
  });
  $("opts").showModal();
}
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
function nuevoTablero(){$("drawer").close();preguntar("Nombre del tablero","Crear tablero",async function(v){
  var id=uid("b");await store.set("boards",id,{nombre:v,owner:me,members:[me],invited:[]});abrirTablero(id)})}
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
  $("lsub").textContent=registro?"Crea tu cuenta para entrar.":"Entra a tu cuenta.";
  $("lgo").textContent=registro?"Crear cuenta":"Entrar";$("lswap").textContent=registro?"Ya tengo una cuenta":"Crear una cuenta nueva";$("lerr").textContent="";
  $("rep").hidden=!registro;$("pass").autocomplete=registro?"new-password":"current-password";$("pass").value=$("pass2").value="";
  document.querySelectorAll(".ojo").forEach(function(o){ver(o,false)});
}
async function hash(p,salt){var h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+p));return Array.from(new Uint8Array(h),function(x){return x.toString(16).padStart(2,"0")}).join("")}
function emailDe(u){return u+"@tablerodegrabaciones.local"}

function entrar(u){
  me=u;ls("sesion",u);$("login").hidden=true;$("app").hidden=false;$("yo").textContent="👤 "+u;
  if(Array.isArray(subs)){subs.forEach(function(fn){if(typeof fn==="function")fn()})}
  var primera=true,todos={members:[],invited:[]};
  function junta(){
    var m={};todos.members.concat(todos.invited).forEach(function(t){m[t.id]=t});
    boards=Object.values(m).sort(function(a,b){return a.id<b.id?-1:1});
    if(actual())visto=bid;else if(bid&&visto===bid){abrirTablero("");return}
    var g=ls("tablero-"+me),mias=boards.filter(function(x){return x.members.indexOf(me)>=0});
    if(primera&&mias.length){primera=false;abrirTablero(mias.some(function(x){return x.id===g})?g:mias[0].id);return}
    render();lista();
  }
  subs=["members","invited"].map(function(f){return store.watch("boards",f,"array-contains",u,function(r){todos[f]=r;junta()})});
  render();
}

async function migrar(u){
  var v=[];try{v=JSON.parse(ls("ideas-v1")||"[]")}catch(e){}
  if(!v.length)return;var id=uid("b");
  await store.set("boards",id,{nombre:"Mi primer tablero",owner:u,members:[u],invited:[]});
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