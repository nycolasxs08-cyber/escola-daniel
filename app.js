/* Diário escolar – Colégio Batista de Itaitinga */
{

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n==null||isNaN(n)?'–':n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dBR=s=>s?s.split('-').reverse().slice(0,2).join('/'):'';
const TIPOS={diaria:'Diária',parcial:'Parcial',bimestral:'Bimestral'};
const S={turmas:[],alunos:[],disciplinas:[],diarios:{},freq:{},cfg:{media:6,freq:75,pd:3,pp:3,pb:4,ano:new Date().getFullYear()}};
let loaded=false;
const sb=window.supabase&&window.SUPABASE_URL&&!/COLE_AQUI/.test(window.SUPABASE_URL)?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY):null;

const toast=(m,err)=>{const t=$('toast');t.textContent=m;t.className='on'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2600)};
const fail=e=>{console.warn(e);const m=String(e&&(e.message||e.code)||'');toast(/42501|permission|row-level/i.test(m)?'Você não tem permissão para alterar os dados.':/JWT|session/i.test(m)?'Sua sessão expirou. Entre de novo.':'Não foi possível salvar. Tente de novo.',1)};
/* chama o Supabase e lança o erro, se houver */
const q=async p=>{const {data,error}=await p;if(error)throw error;return data};
const banner=m=>{const b=$('banner');b.textContent=m||'';b.style.display=m?'block':'none'};

/* ---------- cálculos ---------- */
const num=v=>typeof v==='number'&&!isNaN(v)?v:null;
const avg=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
const key=(t,d,b)=>t+'_'+d+'_'+b;
function mTipo(dia,al,tipo){if(!dia)return null;const n=(dia.notas||{})[al]||{};return avg((dia.avals||[]).filter(a=>a.tipo===tipo).map(a=>num(n[a.id])))}
function mBim(dia,al){const c=S.cfg,p={diaria:+c.pd||0,parcial:+c.pp||0,bimestral:+c.pb||0};let s=0,w=0;for(const t in p){const v=mTipo(dia,al,t);if(v!=null&&p[t]>0){s+=v*p[t];w+=p[t]}}return w?s/w:null}
function faltas(fq,al){if(!fq)return{f:0,t:0};const m=(fq.faltas||{})[al]||{};let f=0,t=0;for(const a of fq.aulas||[]){const q=+a.qtd||1;t+=q;if(m[a.id])f+=q}return{f,t}}
const pct=x=>x.t?(1-x.f/x.t)*100:null;
function resumo(al,turma,disc){const bims=[1,2,3,4].map(b=>mBim(S.diarios[key(turma,disc,b)],al));let F=0,T=0;for(const b of [1,2,3,4]){const x=faltas(S.freq[key(turma,disc,b)],al);F+=x.f;T+=x.t}
 const fin=avg(bims),fr=T?(1-F/T)*100:null,all=bims.every(v=>v!=null);let sit='an',txt='Em andamento';
 if(fr!=null&&fr<S.cfg.freq&&all){sit='rc';txt='Reprovado por falta'}else if(all){if(fin>=S.cfg.media){sit='ap';txt='Aprovado'}else{sit='rc';txt='Recuperação'}}
 return{bims,fin,F,fr,sit,txt}}

/* ---------- selects ---------- */
const turnoNome=t=>t==='tarde'?'Tarde':'Manhã';
function fillSel(sel,items,lab,keep,extra){const el=$(sel),cur=keep??el.value;el.innerHTML=(extra||'')+items.map(i=>`<option value="${esc(i.id)}">${esc(lab(i))}</option>`).join('');if([...el.options].some(o=>o.value===cur))el.value=cur}
const tLab=t=>t.nome+' · '+turnoNome(t.turno);
function refreshSelects(){const ts=S.turmas,ds=S.disciplinas;
 for(const s of ['nTurma','fTurma','bTurma','alTurma'])fillSel(s,ts,tLab);
 fillSel('alFiltro',ts,tLab,null,'<option value="">Todas as turmas</option>');
 for(const s of ['nDisc','fDisc'])fillSel(s,ds,d=>d.nome);
 fillSel('bAluno',S.alunos.filter(a=>a.turma===$('bTurma').value),a=>a.nome)}

/* ---------- início ---------- */
function renderInicio(){
 $('sAl').textContent=S.alunos.length;$('sTu').textContent=S.turmas.length;$('sDi').textContent=S.disciplinas.length;
 const h=new Date().getHours();$('saud').textContent=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+', professor(a)!';
 for(const t of ['manha','tarde']){const ls=S.turmas.filter(x=>(x.turno||'manha')===t);
  $('tl-'+t).innerHTML=ls.length?ls.map(x=>`<li><strong>${esc(x.nome)}</strong><span class="n">${S.alunos.filter(a=>a.turma===x.id).length} alunos</span><button class="btn sm" data-go="notas" data-t="${esc(x.id)}">Notas</button><button class="btn sm ghost" data-go="frequencia" data-t="${esc(x.id)}">Chamada</button></li>`).join(''):'<li><span class="n">Nenhuma turma neste turno. Crie em Cadastros.</span></li>'}
 const at=[];
 for(const a of S.alunos){const tu=S.turmas.find(t=>t.id===a.turma);if(!tu)continue;
  for(const d of S.disciplinas){for(let b=4;b>=1;b--){const dia=S.diarios[key(a.turma,d.id,b)],fq=S.freq[key(a.turma,d.id,b)];const m=mBim(dia,a.id),fr=pct(faltas(fq,a.id));
   if(m==null&&fr==null)continue;
   if((m!=null&&m<S.cfg.media)||(fr!=null&&fr<S.cfg.freq))at.push({a,tu,d,b,m,fr});break}}}
 $('atencao').innerHTML=at.length?at.slice(0,8).map(x=>`<li><strong>${esc(x.a.nome)}</strong><span class="n">${esc(x.tu.nome)} · ${esc(x.d.nome)} · ${x.b}º bim</span>${x.m!=null&&x.m<S.cfg.media?`<span class="mb bad">${fmt(x.m)}</span>`:''}${x.fr!=null&&x.fr<S.cfg.freq?`<span class="sit rc">${Math.round(x.fr)}% freq.</span>`:''}</li>`).join('')+(at.length>8?`<li><span class="n">e mais ${at.length-8}…</span></li>`:''):'<li style="background:var(--soft)"><span class="n">Nenhum aluno abaixo da média por enquanto.</span></li>';
 document.querySelectorAll('.mMin').forEach(e=>e.textContent=fmt(+S.cfg.media));document.querySelectorAll('.fMin').forEach(e=>e.textContent=S.cfg.freq);
 $('anoTxt').textContent='· Ano letivo '+S.cfg.ano}

/* ---------- notas ---------- */
let notasSig='';
function curN(){return{t:$('nTurma').value,d:$('nDisc').value,b:$('nBim').value}}
function renderNotas(force){
 const {t,d,b}=curN(),box=$('notasBox');
 if(!t||!d){box.innerHTML='<div class="empty">Cadastre ao menos uma turma e uma disciplina em <b>Cadastros</b>.</div>';notasSig='';return}
 const dia=S.diarios[key(t,d,b)],avs=(dia&&dia.avals)||[],als=S.alunos.filter(a=>a.turma===t).sort((x,y)=>x.nome.localeCompare(y.nome));
 const sig=[t,d,b,avs.map(a=>a.id+a.titulo+a.tipo).join(),als.map(a=>a.id+a.nome).join()].join('|');
 if(!force&&sig===notasSig){patchNotas(dia,als,avs);return}
 notasSig=sig;
 if(!als.length){box.innerHTML='<div class="empty">Esta turma ainda não tem alunos. Cadastre em <b>Cadastros › Alunos</b>.</div>';return}
 const order=['diaria','parcial','bimestral'],sorted=[...avs].sort((x,y)=>order.indexOf(x.tipo)-order.indexOf(y.tipo)||(x.data||'').localeCompare(y.data||''));
 box.innerHTML=`<table><thead><tr><th class="nm">Aluno</th>${sorted.map(a=>`<th><div class="ah"><span class="tag t-${a.tipo}">${TIPOS[a.tipo]}</span><em title="${esc(a.titulo)}">${esc(a.titulo||'Sem título')}</em><i>${dBR(a.data)}</i><button class="x" data-delaval="${esc(a.id)}" aria-label="Excluir avaliação">×</button></div></th>`).join('')}<th>Méd.<br>diárias</th><th>Méd.<br>parciais</th><th>Prova<br>bimestral</th><th>Média do<br>${b}º bim.</th></tr></thead><tbody>${als.map(al=>`<tr data-al="${esc(al.id)}"><td class="nm">${esc(al.nome)}</td>${sorted.map(a=>`<td><input class="nota" inputmode="decimal" aria-label="Nota de ${esc(al.nome)} em ${esc(a.titulo)}" data-av="${esc(a.id)}"></td>`).join('')}<td class="calc" data-c="diaria"></td><td class="calc" data-c="parcial"></td><td class="calc" data-c="bimestral"></td><td data-c="mb"></td></tr>`).join('')}</tbody></table>${avs.length?'':'<p class="note" style="padding:8px 10px">Adicione a primeira avaliação acima para começar a lançar notas.</p>'}`;
 patchNotas(dia,als,avs)}
function patchNotas(dia,als,avs){
 const notas=(dia&&dia.notas)||{};
 for(const tr of $('notasBox').querySelectorAll('tr[data-al]')){const al=tr.dataset.al,n=notas[al]||{};
  for(const inp of tr.querySelectorAll('input.nota')){if(inp===document.activeElement)continue;const v=num(n[inp.dataset.av]);inp.value=v==null?'':fmt(v).replace(/,0$/,'');inp.classList.toggle('low',v!=null&&v<S.cfg.media)}
  for(const tp of ['diaria','parcial','bimestral'])tr.querySelector(`[data-c="${tp}"]`).textContent=fmt(mTipo(dia,al,tp));
  const m=mBim(dia,al);tr.querySelector('[data-c="mb"]').innerHTML=m==null?'–':`<span class="mb ${m>=S.cfg.media?'ok':'bad'}">${fmt(m)}</span>`}
 const c=S.cfg;$('pesoLeg').innerHTML=`<span><span class="tag t-diaria">Diária</span> peso ${esc(c.pd)}</span><span><span class="tag t-parcial">Parcial</span> peso ${esc(c.pp)}</span><span><span class="tag t-bimestral">Bimestral</span> peso ${esc(c.pb)}</span><span>Média para aprovação: <b>${fmt(+c.media)}</b></span>`}
async function saveNota(inp){
 const {t,d,b}=curN(),k=key(t,d,b),al=inp.closest('tr').dataset.al,raw=inp.value.trim().replace(',','.');
 let v=raw===''?null:Number(raw);
 if(v!=null&&(isNaN(v)||v<0||v>10)){toast('Use uma nota de 0 a 10.',1);inp.value='';return}
 const cur=num((((S.diarios[k]||{}).notas||{})[al]||{})[inp.dataset.av]);if(cur===v)return;
 try{await q(sb.rpc('set_nota',{p_id:k,p_aluno:al,p_aval:inp.dataset.av,p_valor:v}));toast('Nota salva');reload('diarios')}catch(e){fail(e)}}

/* ---------- frequência ---------- */
let freqSig='';
function curF(){return{t:$('fTurma').value,d:$('fDisc').value,b:$('fBim').value}}
function renderFreq(force){
 const {t,d,b}=curF(),box=$('freqBox');
 if(!t||!d){box.innerHTML='<div class="empty">Cadastre ao menos uma turma e uma disciplina em <b>Cadastros</b>.</div>';freqSig='';return}
 const fq=S.freq[key(t,d,b)],aulas=[...((fq&&fq.aulas)||[])].sort((x,y)=>(x.data||'').localeCompare(y.data||'')),als=S.alunos.filter(a=>a.turma===t).sort((x,y)=>x.nome.localeCompare(y.nome));
 const sig=[t,d,b,aulas.map(a=>a.id+a.qtd).join(),als.map(a=>a.id+a.nome).join()].join('|');
 if(force||sig!==freqSig){freqSig=sig;
  if(!als.length){box.innerHTML='<div class="empty">Esta turma ainda não tem alunos.</div>';return}
  box.innerHTML=`<table><thead><tr><th class="nm">Aluno</th>${aulas.map(a=>`<th><div class="ah"><em>${dBR(a.data)}</em><i>${a.qtd>1?esc(a.qtd)+' aulas':'1 aula'}</i><button class="x" data-delaula="${esc(a.id)}" aria-label="Excluir aula">×</button></div></th>`).join('')}<th>Faltas</th><th>Frequência</th></tr></thead><tbody>${als.map(al=>`<tr data-al="${esc(al.id)}"><td class="nm">${esc(al.nome)}</td>${aulas.map(a=>`<td><button class="f-btn" data-au="${esc(a.id)}" aria-pressed="false" aria-label="Falta de ${esc(al.nome)} em ${dBR(a.data)}">F</button></td>`).join('')}<td class="calc" data-c="f"></td><td data-c="p"></td></tr>`).join('')}</tbody></table>${aulas.length?'':'<p class="note" style="padding:8px 10px">Registre a primeira aula acima para fazer a chamada.</p>'}`}
 const fl=(fq&&fq.faltas)||{};
 for(const tr of box.querySelectorAll('tr[data-al]')){const al=tr.dataset.al,m=fl[al]||{};
  for(const bt of tr.querySelectorAll('.f-btn')){const on=!!m[bt.dataset.au];bt.classList.toggle('on',on);bt.setAttribute('aria-pressed',on)}
  const x=faltas(fq,al),p=pct(x);tr.querySelector('[data-c="f"]').textContent=x.f;tr.querySelector('[data-c="p"]').innerHTML=p==null?'–':`<span class="sit ${p>=S.cfg.freq?'ap':'rc'}">${Math.round(p)}%</span>`}}

/* ---------- boletim ---------- */
function renderBoletim(){
 const box=$('bolBox'),t=$('bTurma').value,al=S.alunos.find(a=>a.id===$('bAluno').value),tu=S.turmas.find(x=>x.id===t);
 if(!al||!tu){box.innerHTML='<div class="empty">Escolha a turma e o aluno.</div>';return}
 const rows=S.disciplinas.map(d=>({d,r:resumo(al.id,t,d.id)}));
 box.innerHTML=`<div class="bol-h"><h3>${esc(al.nome)}</h3><span class="note">${esc(tu.nome)} · ${turnoNome(tu.turno)} (${tu.turno==='tarde'?'13:00–17:00':'7:00–11:00'})${al.mat?' · Matrícula '+esc(al.mat):''} · Ano letivo ${esc(S.cfg.ano)}</span></div>
 <table class="stack"><thead><tr><th class="nm" style="position:static">Disciplina</th><th>1º bim</th><th>2º bim</th><th>3º bim</th><th>4º bim</th><th>Média final</th><th>Faltas</th><th>Frequência</th><th>Situação</th></tr></thead><tbody>${rows.map(({d,r})=>`<tr><td class="nm" style="position:static"><b>${esc(d.nome)}</b></td>${r.bims.map(v=>`<td>${v==null?'–':`<span class="${v<S.cfg.media?'mb bad':'calc'}">${fmt(v)}</span>`}</td>`).join('')}<td>${r.fin==null?'–':`<span class="mb ${r.fin>=S.cfg.media?'ok':'bad'}">${fmt(r.fin)}</span>`}</td><td>${r.F}</td><td>${r.fr==null?'–':Math.round(r.fr)+'%'}</td><td><span class="sit ${r.sit}">${r.txt}</span></td></tr>`).join('')}</tbody></table>`}
function boletimTexto(){const t=$('bTurma').value,al=S.alunos.find(a=>a.id===$('bAluno').value),tu=S.turmas.find(x=>x.id===t);if(!al||!tu)return'';
 return['Colégio Batista de Itaitinga — Boletim '+S.cfg.ano,al.nome+' · '+tu.nome+' ('+turnoNome(tu.turno)+')','',...S.disciplinas.map(d=>{const r=resumo(al.id,t,d.id);return d.nome+': '+r.bims.map((v,i)=>(i+1)+'ºB '+fmt(v)).join(' | ')+' | Final '+fmt(r.fin)+' | Faltas '+r.F+' | '+r.txt})].join('\n')}

/* ---------- cadastros ---------- */
function armDel(btn,fn){if(btn.classList.contains('arm')){fn();return}btn.classList.add('arm');btn.textContent='Confirmar?';setTimeout(()=>{btn.classList.remove('arm');btn.textContent='×'},3000)}
function renderCad(){
 const f=$('alFiltro').value,q=$('alBusca').value.trim().toLowerCase();
 const als=S.alunos.filter(a=>(!f||a.turma===f)&&(!q||a.nome.toLowerCase().includes(q))).sort((x,y)=>x.nome.localeCompare(y.nome));
 $('alList').innerHTML=als.length?als.map(a=>{const tu=S.turmas.find(t=>t.id===a.turma);return`<div class="row"><strong>${esc(a.nome)}</strong><span class="n">${tu?esc(tLab(tu)):'Sem turma'}${a.mat?' · Mat. '+esc(a.mat):''}</span><button class="x" data-del="alunos/${esc(a.id)}" aria-label="Excluir aluno">×</button></div>`}).join(''):'<div class="empty">Nenhum aluno encontrado.</div>';
 $('tuList').innerHTML=S.turmas.length?S.turmas.map(t=>`<div class="row"><strong>${esc(t.nome)}</strong><span class="n">${turnoNome(t.turno)} · ${t.turno==='tarde'?'13:00–17:00':'7:00–11:00'} · ${S.alunos.filter(a=>a.turma===t.id).length} alunos</span><button class="x" data-del="turmas/${esc(t.id)}" aria-label="Excluir turma">×</button></div>`).join(''):'<div class="empty">Nenhuma turma criada.</div>';
 $('diList').innerHTML=S.disciplinas.length?S.disciplinas.map(d=>`<div class="row"><strong>${esc(d.nome)}</strong><span class="n">${d.prof?'Prof. '+esc(d.prof):''}</span><button class="x" data-del="disciplinas/${esc(d.id)}" aria-label="Excluir disciplina">×</button></div>`).join(''):'<div class="empty">Nenhuma disciplina cadastrada.</div>';
 const c=S.cfg,act=document.activeElement;for(const [id,v] of [['cfAno',c.ano],['cfMedia',c.media],['cfFreq',c.freq],['cfPD',c.pd],['cfPP',c.pp],['cfPB',c.pb]])if($(id)!==act)$(id).value=v}

/* ---------- render geral ---------- */
function renderAll(){if(!loaded)return;refreshSelects();renderInicio();renderNotas();renderFreq();renderBoletim();renderCad()}

/* ---------- roteamento ---------- */
const VIEWS=['inicio','notas','frequencia','boletim','cadastros'];
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'inicio';
 for(const x of VIEWS)$('v-'+x).classList.toggle('on',x===v);
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v===v))}
addEventListener('hashchange',route);route();

/* ---------- eventos ---------- */
$('aData').value=today();$('auData').value=today();
document.addEventListener('click',e=>{
 const go=e.target.closest('[data-go]');if(go){const p=go.dataset.go==='notas'?'n':'f';$(p+'Turma').value=go.dataset.t;location.hash=go.dataset.go;go.dataset.go==='notas'?renderNotas(1):renderFreq(1);return}
 const del=e.target.closest('[data-del]');if(del){armDel(del,async()=>{const [tb,id]=del.dataset.del.split('/');try{await q(sb.from(tb).delete().eq('id',id));toast('Excluído');reload(tb)}catch(er){fail(er)}});return}
 const da=e.target.closest('[data-delaval]');if(da){armDel(da,async()=>{const {t,d,b}=curN();try{await q(sb.rpc('del_aval',{p_id:key(t,d,b),p_aval:da.dataset.delaval}));toast('Avaliação excluída');reload('diarios')}catch(er){fail(er)}});return}
 const du=e.target.closest('[data-delaula]');if(du){armDel(du,async()=>{const {t,d,b}=curF();try{await q(sb.rpc('del_aula',{p_id:key(t,d,b),p_aula:du.dataset.delaula}));toast('Aula excluída');reload('freq')}catch(er){fail(er)}});return}
 const fb=e.target.closest('.f-btn');if(fb){const {t,d,b}=curF(),al=fb.closest('tr').dataset.al,on=!fb.classList.contains('on');fb.classList.toggle('on',on);
  q(sb.rpc('set_falta',{p_id:key(t,d,b),p_aluno:al,p_aula:fb.dataset.au,p_on:on})).then(()=>reload('freq')).catch(er=>{fb.classList.toggle('on',!on);fail(er)});return}
 const ct=e.target.closest('#cTabs button');if(ct){document.querySelectorAll('#cTabs button').forEach(b=>b.classList.toggle('on',b===ct));document.querySelectorAll('.c-pane').forEach(p=>p.hidden=p.id!=='c-'+ct.dataset.c)}
});
$('notasBox').addEventListener('change',e=>{if(e.target.matches('input.nota'))saveNota(e.target)});
$('notasBox').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input.nota')){e.preventDefault();const ins=[...$('notasBox').querySelectorAll(`input.nota[data-av="${e.target.dataset.av}"]`)],i=ins.indexOf(e.target);(ins[i+1]||e.target).focus();if(!ins[i+1])e.target.blur()}});
for(const id of ['nTurma','nDisc','nBim'])$(id).addEventListener('change',()=>renderNotas(1));
for(const id of ['fTurma','fDisc','fBim'])$(id).addEventListener('change',()=>renderFreq(1));
$('bTurma').addEventListener('change',()=>{refreshSelects();renderBoletim()});$('bAluno').addEventListener('change',renderBoletim);
$('alFiltro').addEventListener('change',renderCad);$('alBusca').addEventListener('input',renderCad);
$('bCopy').addEventListener('click',async()=>{const t=boletimTexto();if(!t)return;try{await navigator.clipboard.writeText(t);toast('Boletim copiado')}catch{toast('Não foi possível copiar.',1)}});

$('addAval').addEventListener('submit',async e=>{e.preventDefault();const {t,d,b}=curN();if(!t||!d)return toast('Escolha turma e disciplina.',1);
 const av={id:uid(),tipo:$('aTipo').value,titulo:$('aTit').value.trim()||TIPOS[$('aTipo').value],data:$('aData').value};
 try{await q(sb.rpc('add_aval',{p_id:key(t,d,b),p_turma:t,p_disc:d,p_bim:+b,p_aval:av}));$('aTit').value='';toast('Avaliação adicionada');reload('diarios')}catch(er){fail(er)}});
$('addAula').addEventListener('submit',async e=>{e.preventDefault();const {t,d,b}=curF();if(!t||!d)return toast('Escolha turma e disciplina.',1);
 const au={id:uid(),data:$('auData').value||today(),qtd:Math.max(1,Math.min(6,+$('auQtd').value||1))};
 try{await q(sb.rpc('add_aula',{p_id:key(t,d,b),p_turma:t,p_disc:d,p_bim:+b,p_aula:au}));toast('Aula registrada');reload('freq')}catch(er){fail(er)}});
$('addAluno').addEventListener('submit',async e=>{e.preventDefault();const nome=$('alNome').value.trim();if(!nome)return;if(!$('alTurma').value)return toast('Crie uma turma primeiro.',1);
 try{await q(sb.from('alunos').insert({nome,turma:$('alTurma').value,mat:$('alMat').value.trim()}));$('alNome').value='';$('alMat').value='';$('alNome').focus();toast('Aluno cadastrado');reload('alunos')}catch(er){fail(er)}});
$('addTurma').addEventListener('submit',async e=>{e.preventDefault();const nome=$('tuNome').value.trim();if(!nome)return;
 try{await q(sb.from('turmas').insert({nome,turno:$('tuTurno').value}));$('tuNome').value='';toast('Turma criada');reload('turmas')}catch(er){fail(er)}});
$('addDisc').addEventListener('submit',async e=>{e.preventDefault();const nome=$('diNome').value.trim();if(!nome)return;
 try{await q(sb.from('disciplinas').insert({nome,prof:$('diProf').value.trim()}));$('diNome').value='';$('diProf').value='';toast('Disciplina adicionada');reload('disciplinas')}catch(er){fail(er)}});
$('cfgForm').addEventListener('submit',async e=>{e.preventDefault();
 const c={id:1,ano:+$('cfAno').value||new Date().getFullYear(),media:+$('cfMedia').value,freq:+$('cfFreq').value,pd:+$('cfPD').value,pp:+$('cfPP').value,pb:+$('cfPB').value};
 if(!(c.pd+c.pp+c.pb>0))return toast('Ao menos um peso precisa ser maior que zero.',1);
 try{await q(sb.from('config').upsert(c));toast('Regras salvas');reload('config')}catch(er){fail(er)}});

/* ---------- dados (Supabase) ---------- */
const byName=(a,b)=>a.nome.localeCompare(b.nome,'pt-BR',{numeric:true});
const LOAD={
 turmas:async()=>{S.turmas=(await q(sb.from('turmas').select('*'))).sort((a,b)=>(a.turno||'').localeCompare(b.turno||'')||byName(a,b))},
 alunos:async()=>{S.alunos=(await q(sb.from('alunos').select('*'))).sort(byName)},
 disciplinas:async()=>{S.disciplinas=(await q(sb.from('disciplinas').select('*'))).sort(byName)},
 diarios:async()=>{const o={};for(const r of await q(sb.from('diarios').select('*')))o[r.id]=r;S.diarios=o},
 freq:async()=>{const o={};for(const r of await q(sb.from('freq').select('*')))o[r.id]=r;S.freq=o},
 config:async()=>{const r=await q(sb.from('config').select('*').eq('id',1).maybeSingle());if(r)S.cfg={...S.cfg,...r}}
};
const timers={};
function reload(t){clearTimeout(timers[t]);timers[t]=setTimeout(async()=>{try{await LOAD[t]();renderAll()}catch(e){console.warn(e)}},150)}
let channel=null;
async function start(){
 banner('Carregando dados da escola…');
 try{await Promise.all(Object.values(LOAD).map(f=>f()));banner('');loaded=true;renderAll()}
 catch(e){console.warn(e);banner('Não foi possível carregar os dados. Verifique a internet e recarregue a página.');return}
 /* tempo real: quando outro professor altera algo, a tela atualiza */
 channel=sb.channel('escola');
 for(const t of Object.keys(LOAD))channel.on('postgres_changes',{event:'*',schema:'public',table:t},()=>reload(t));
 channel.subscribe();
}
function stop(){if(channel){sb.removeChannel(channel);channel=null}loaded=false}

/* ---------- login ---------- */
renderNotas(1);renderFreq(1);renderBoletim();
if(!sb){$('lgErr').textContent='Configure o arquivo config.js com a URL e a chave do Supabase.';$('lgBtn').disabled=true}
else{
 $('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('lgErr').textContent='';$('lgBtn').disabled=true;
  const {error}=await sb.auth.signInWithPassword({email:$('lgEmail').value.trim(),password:$('lgSenha').value});
  $('lgBtn').disabled=false;if(error)$('lgErr').textContent='E-mail ou senha incorretos.';else $('lgSenha').value=''});
 $('sair').addEventListener('click',()=>sb.auth.signOut());
 let cur=null;
 sb.auth.onAuthStateChange((ev,session)=>{const u=session&&session.user;
  if(u&&cur!==u.id){cur=u.id;$('login').hidden=true;$('whoMail').textContent=u.email||'';setTimeout(start,0)}
  else if(!u&&cur!==null||!u&&ev==='INITIAL_SESSION'){cur=null;stop();$('login').hidden=false;$('whoMail').textContent=''}});
}
}
