"use strict";
/* مِشكاة — منصة إدارة الحلقات (بيانات تجريبية محلية) */
const LS_KEY = "mishkat-demo-v1";
const GRADES = [15,14.5,14,13.5,13,12.5,12,11.5,11];
const CRITERIA = [
  {id:"attendance", name:"انضباط الحضور والوقت"},
  {id:"memorize", name:"جودة الحفظ والتسميع"},
  {id:"review", name:"المراجعة والتثبيت"},
  {id:"teacher", name:"متابعة المعلم للطلاب"},
  {id:"records", name:"السجلات والتقارير"},
  {id:"env", name:"بيئة الحلقة وتنظيمها"}
];
const AVATAR_COLORS = ["#ff7a59","#14919b","#553a85","#e8a317","#2e9e5b","#d64545"];

function seed(){
  return {
    circles:[
      {id:"c1",name:"حلقة النور",teacher:"أ. خالد التجريبي",complex:"مجمع الأمل"},
      {id:"c2",name:"حلقة الهدى",teacher:"أ. سامي التجريبي",complex:"مجمع الأمل"},
      {id:"c3",name:"حلقة الفرقان",teacher:"أ. عمر التجريبي",complex:"مجمع البيان"},
      {id:"c4",name:"حلقة الإتقان",teacher:"أ. يوسف التجريبي",complex:"مجمع البيان"}
    ],
    students:[
      {id:"s1",name:"طالب تجريبي ١",circleId:"c1",present:true,records:[{date:"اليوم",surah:"الكهف",faces:2,grade:14.5,type:"حفظ"}]},
      {id:"s2",name:"طالب تجريبي ٢",circleId:"c1",present:true,records:[{date:"اليوم",surah:"الملك",faces:1,grade:13,type:"حفظ"}]},
      {id:"s3",name:"طالب تجريبي ٣",circleId:"c2",present:false,records:[{date:"أمس",surah:"يس",faces:2,grade:12.5,type:"مراجعة"}]},
      {id:"s4",name:"طالب تجريبي ٤",circleId:"c3",present:true,records:[{date:"اليوم",surah:"البقرة",faces:3,grade:15,type:"حفظ"}]},
      {id:"s5",name:"طالب تجريبي ٥",circleId:"c4",present:true,records:[]}
    ],
    visits:[
      {id:"v1",circleId:"c1",kind:"إدارة المجمع",date:"الأسبوع الماضي",scores:{attendance:5,memorize:4,review:4,teacher:5,records:4,env:5}},
      {id:"v2",circleId:"c3",kind:"الشؤون التعليمية",date:"قبل أسبوعين",scores:{attendance:4,memorize:4,review:3,teacher:4,records:3,env:4}}
    ],
    tasks:[
      {id:"t1",text:"متابعة غياب طالب تجريبي ٣ مع ولي أمره",done:false},
      {id:"t2",text:"زيارة حلقة الهدى هذا الأسبوع",done:false},
      {id:"t3",text:"إرسال تقرير الشهر للمشرفين",done:true}
    ],
    contest:{c1:[92,95,90],c2:[85,88,86],c3:[96,94,97],c4:[88,90,89]},
    template:"السلام عليكم ورحمة الله وبركاته،\nنفيدكم أن ابنكم {الطالب} سمّع اليوم {النوع} من سورة {السورة}، وحصل على درجة {الدرجة} من 15 في {الحلقة}.\nبارك الله فيه وفيكم."
  };
}
let db;
try{ db = JSON.parse(localStorage.getItem(LS_KEY)) || seed(); }
catch(e){ db = seed(); }
function save(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(db)); }catch(e){} }
save();

let view = "home";
let studentTab = "list";
let selectedGrade = null;
let visitScores = {};
let editingStudentId = null;

const app = document.getElementById("app");
const esc = s => String(s==null?"":s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const circleOf = id => db.circles.find(c=>c.id===id) || {name:"—",teacher:"—",complex:"—"};
const studentOf = id => db.students.find(s=>s.id===id);
function lastRecord(s){ return s.records.length ? s.records[s.records.length-1] : null; }
function toast(msg){
  const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("show"),2600);
}
function visitPercent(v){
  const vals = CRITERIA.map(c=>v.scores[c.id]||0);
  const sum = vals.reduce((a,b)=>a+b,0);
  return Math.round(sum/(CRITERIA.length*5)*100);
}
function levelOf(p){
  if(p>=90) return {text:"مستقرة",cls:"green"};
  if(p>=75) return {text:"متابعة",cls:"gold"};
  return {text:"تحتاج تدخلًا",cls:"red"};
}
function contestRows(){
  return db.circles.map(c=>{
    const weeks = db.contest[c.id]||[];
    const total = weeks.reduce((a,b)=>a+b,0);
    const avg = weeks.length ? Math.round(total/weeks.length) : 0;
    return {circle:c,weeks,total,avg};
  }).sort((a,b)=>b.total-a.total);
}

function render(){
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.nav===view));
  if(view==="home") renderHome();
  else if(view==="students") renderStudents();
  else if(view==="quality") renderQuality();
  else if(view==="contest") renderContest();
  window.scrollTo(0,0);
}

function renderHome(){
  const present = db.students.filter(s=>s.present).length;
  const avgVisit = db.visits.length ? Math.round(db.visits.reduce((a,v)=>a+visitPercent(v),0)/db.visits.length) : 0;
  const leader = contestRows()[0];
  app.innerHTML = `
    <section class="hero">
      <h2>أهلًا بك في مِشكاة</h2>
      <p>ثلاث وحدات في مكان واحد: متابعة الطلاب وأولياء الأمور، جودة الحلقات، ومسابقة الحلقة الأفضل في الشهر. كل البيانات هنا تجريبية للعرض.</p>
    </section>
    <div class="stats">
      <div class="stat"><b>${db.students.length}</b><span>طالب تجريبي</span></div>
      <div class="stat"><b>${present}</b><span>حاضر اليوم</span></div>
      <div class="stat"><b>${avgVisit}٪</b><span>متوسط الجودة</span></div>
    </div>
    <button class="unit-card" data-go="students">
      <span class="unit-ico" style="background:var(--teal-soft)">◉</span>
      <span><h3>متابعة الطلاب</h3><p>تسميع وحضور ودرجات، ورسالة جاهزة تصل ولي الأمر بدرجة ابنه.</p></span>
      <span class="unit-arrow">‹</span>
    </button>
    <button class="unit-card" data-go="quality">
      <span class="unit-ico" style="background:var(--coral-soft)">✓</span>
      <span><h3>جودة الحلقات</h3><p>زيارات تقييم ببنود واضحة ونسبة محسوبة، ومهام متابعة وتقارير.</p></span>
      <span class="unit-arrow">‹</span>
    </button>
    <button class="unit-card" data-go="contest">
      <span class="unit-ico" style="background:var(--gold-soft)">★</span>
      <span><h3>مسابقة الحلقات</h3><p>منافسة شهرية على لقب الحلقة الأفضل. المتصدرة الآن: ${esc(leader.circle.name)}.</p></span>
      <span class="unit-arrow">‹</span>
    </button>
    <div class="card">
      <h3>مهام المتابعة القادمة</h3>
      ${db.tasks.filter(t=>!t.done).map(t=>`<div class="task"><input type="checkbox" data-task="${t.id}"><span class="task-text">${esc(t.text)}</span></div>`).join("") || '<p class="empty">لا مهام مفتوحة، أحسنت.</p>'}
    </div>`;
  app.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{view=b.dataset.go;render();});
  bindTasks();
}
function bindTasks(){
  app.querySelectorAll("[data-task]").forEach(cb=>cb.onchange=()=>{
    const t=db.tasks.find(x=>x.id===cb.dataset.task);
    if(t){t.done=cb.checked;save();toast("حُدّثت المهمة");render();}
  });
}

function renderStudents(){
  const tabs = [["list","الطلاب"],["record","تسجيل تسميع"],["message","رسالة ولي الأمر"],["parent","صفحة ولي الأمر"]];
  let body = "";
  if(studentTab==="list") body = studentsListHtml();
  else if(studentTab==="record") body = recordHtml();
  else if(studentTab==="message") body = messageHtml();
  else body = parentHtml();
  app.innerHTML = `
    <h2 class="section-title">متابعة الطلاب</h2>
    <p class="section-sub">الحلقات والطلاب والتسميع والدرجات، ورسائل أولياء الأمور.</p>
    <div class="tabs">${tabs.map(([id,label])=>`<button data-tab="${id}" class="${studentTab===id?"active":""}">${label}</button>`).join("")}</div>
    ${body}`;
  app.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{studentTab=b.dataset.tab;render();});
  if(studentTab==="list") bindStudentsList();
  else if(studentTab==="record") bindRecord();
  else if(studentTab==="message") bindMessage();
  else bindParent();
}

function studentsListHtml(){
  const items = db.students.map((s,i)=>{
    const r = lastRecord(s);
    return `<div class="list-item">
      <span class="avatar" style="background:${AVATAR_COLORS[i%AVATAR_COLORS.length]}">${esc(s.name.replace("طالب تجريبي ",""))}</span>
      <div class="grow">
        <h4>${esc(s.name)}</h4>
        <span class="muted">${esc(circleOf(s.circleId).name)} · ${esc(circleOf(s.circleId).complex)}${r?` · آخر درجة ${r.grade}`:" · لا تسميع بعد"}</span>
      </div>
      <button class="att-btn ${s.present?"present":"absent"}" data-att="${s.id}">${s.present?"حاضر ✓":"غائب"}</button>
      <button class="btn small ghost" data-edit="${s.id}">تعديل</button>
    </div>`;
  }).join("");
  const editing = editingStudentId ? studentOf(editingStudentId) : null;
  return `
    <div class="card"><h3>طلاب الحلقات (${db.students.length})</h3>${items || '<p class="empty">لا طلاب بعد.</p>'}</div>
    <div class="card">
      <h3>${editing?"تعديل طالب":"إضافة طالب"}</h3>
      <label for="st-name">اسم الطالب</label>
      <input id="st-name" placeholder="مثال: طالب تجريبي جديد" value="${editing?esc(editing.name):""}">
      <label for="st-circle">الحلقة</label>
      <select id="st-circle">${db.circles.map(c=>`<option value="${c.id}" ${editing&&editing.circleId===c.id?"selected":""}>${esc(c.name)} — ${esc(c.complex)}</option>`).join("")}</select>
      <div style="height:14px"></div>
      <button class="btn coral" id="st-save">${editing?"حفظ التعديل":"إضافة الطالب"}</button>
      ${editing?'<div style="height:10px"></div><button class="btn ghost" id="st-cancel">إلغاء التعديل</button>':""}
    </div>`;
}
function bindStudentsList(){
  app.querySelectorAll("[data-att]").forEach(b=>b.onclick=()=>{
    const s=studentOf(b.dataset.att); s.present=!s.present; save();
    toast(s.present?"سُجّل حاضرًا":"سُجّل غائبًا"); render();
  });
  app.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editingStudentId=b.dataset.edit;render();});
  const cancel=document.getElementById("st-cancel");
  if(cancel) cancel.onclick=()=>{editingStudentId=null;render();};
  document.getElementById("st-save").onclick=()=>{
    const name=document.getElementById("st-name").value.trim();
    const circleId=document.getElementById("st-circle").value;
    if(!name){toast("اكتب اسم الطالب أولًا");return;}
    if(editingStudentId){
      const s=studentOf(editingStudentId); s.name=name; s.circleId=circleId; editingStudentId=null;
      toast("حُفظ تعديل الطالب");
    }else{
      db.students.push({id:"s"+Date.now(),name,circleId,present:true,records:[]});
      toast("أُضيف الطالب بنجاح");
    }
    save(); render();
  };
}

function recordHtml(){
  return `<div class="card">
    <h3>تسجيل تسميع ودرجة</h3>
    <label for="rc-student">الطالب</label>
    <select id="rc-student">${db.students.map(s=>`<option value="${s.id}">${esc(s.name)} — ${esc(circleOf(s.circleId).name)}</option>`).join("")}</select>
    <label for="rc-type">النوع</label>
    <select id="rc-type"><option>حفظ</option><option>مراجعة</option></select>
    <label for="rc-surah">السورة</label>
    <input id="rc-surah" placeholder="مثال: الكهف">
    <label for="rc-faces">عدد الوجوه</label>
    <input id="rc-faces" type="number" min="1" max="20" value="1">
    <label>اختر الدرجة</label>
    <div class="grade-grid">${GRADES.map(g=>`<button class="grade-btn ${selectedGrade===g?"selected":""}" data-grade="${g}">${g}</button>`).join("")}</div>
    <button class="btn" id="rc-save">حفظ التسميع والدرجة</button>
  </div>
  <div class="note">بعد الحفظ تظهر الدرجة في قائمة الطلاب، وتدخل تلقائيًا في رسالة ولي الأمر.</div>`;
}
function bindRecord(){
  app.querySelectorAll("[data-grade]").forEach(b=>b.onclick=()=>{
    selectedGrade=parseFloat(b.dataset.grade); render();
  });
  document.getElementById("rc-save").onclick=()=>{
    const s=studentOf(document.getElementById("rc-student").value);
    const surah=document.getElementById("rc-surah").value.trim();
    const faces=parseInt(document.getElementById("rc-faces").value,10)||1;
    const type=document.getElementById("rc-type").value;
    if(!s){toast("اختر طالبًا");return;}
    if(!surah){toast("اكتب اسم السورة");return;}
    if(selectedGrade==null){toast("اختر الدرجة أولًا");return;}
    s.records.push({date:"اليوم",surah,faces,grade:selectedGrade,type});
    s.present=true; save();
    toast(`سُجّل تسميع ${s.name} بدرجة ${selectedGrade}`);
    selectedGrade=null; studentTab="list"; render();
  };
}

function fillTemplate(tpl,s){
  const r=lastRecord(s)||{};
  return tpl
    .replaceAll("{الطالب}",s.name)
    .replaceAll("{الدرجة}",r.grade!=null?String(r.grade):"—")
    .replaceAll("{السورة}",r.surah||"—")
    .replaceAll("{النوع}",r.type||"—")
    .replaceAll("{الحلقة}",circleOf(s.circleId).name)
    .replaceAll("{المعلم}",circleOf(s.circleId).teacher)
    .replaceAll("{المجمع}",circleOf(s.circleId).complex);
}
function messageHtml(){
  const first=db.students[0];
  return `<div class="card">
    <h3>رسالة جاهزة لولي الأمر</h3>
    <p class="muted">اكتب الرسالة مرة واحدة، والمتغيرات تتبدل لكل طالب: {الطالب} {الدرجة} {السورة} {النوع} {الحلقة} {المعلم} {المجمع}</p>
    <label for="msg-student">معاينة لطالب</label>
    <select id="msg-student">${db.students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select>
    <label for="msg-template">نص الرسالة</label>
    <textarea id="msg-template">${esc(db.template)}</textarea>
    <label>المعاينة</label>
    <div class="msg-preview" id="msg-preview">${first?esc(fillTemplate(db.template,first)):""}</div>
    <div style="height:14px"></div>
    <button class="btn coral" id="msg-copy">نسخ الرسالة للإرسال</button>
  </div>`;
}
function bindMessage(){
  const sel=document.getElementById("msg-student");
  const tpl=document.getElementById("msg-template");
  const prev=document.getElementById("msg-preview");
  const update=()=>{
    db.template=tpl.value; save();
    const s=studentOf(sel.value);
    prev.textContent=s?fillTemplate(tpl.value,s):"";
  };
  sel.onchange=update; tpl.oninput=update;
  document.getElementById("msg-copy").onclick=async()=>{
    try{ await navigator.clipboard.writeText(prev.textContent); toast("نُسخت الرسالة، الصقها في واتساب"); }
    catch(e){ toast("انسخ نص المعاينة يدويًا"); }
  };
}

function parentHtml(){
  const first=db.students[0];
  return `<div class="card">
    <h3>معاينة صفحة ولي الأمر</h3>
    <label for="pa-student">الطالب</label>
    <select id="pa-student">${db.students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select>
  </div>
  <div id="pa-box">${first?parentCardHtml(first):""}</div>`;
}
function parentCardHtml(s){
  const r=lastRecord(s);
  return `<section class="parent-card">
    <p class="muted" style="margin:0">متابعة ابني</p>
    <h3 style="font-size:24px;margin:4px 0">${esc(s.name)}</h3>
    <p class="muted">${esc(circleOf(s.circleId).name)} · ${esc(circleOf(s.circleId).complex)} · المعلم ${esc(circleOf(s.circleId).teacher)}</p>
    <div class="row" style="margin-top:16px;gap:12px">
      <div class="grow" style="background:rgba(255,255,255,.14);border-radius:16px;padding:14px">
        <span class="muted">آخر درجة</span>
        <div class="big-score" style="color:#fff">${r?r.grade:"—"}</div>
        <span class="muted">${r?`${esc(r.type)} سورة ${esc(r.surah)} · ${r.faces} وجه`:"لا تسميع بعد"}</span>
      </div>
      <div class="grow" style="background:rgba(255,255,255,.14);border-radius:16px;padding:14px">
        <span class="muted">حضور اليوم</span>
        <div class="big-score" style="color:#fff;font-size:30px;padding-top:8px">${s.present?"حاضر ✓":"غائب"}</div>
        <span class="muted">عدد التسميعات: ${s.records.length}</span>
      </div>
    </div>
  </section>`;
}
function bindParent(){
  const sel=document.getElementById("pa-student");
  sel.onchange=()=>{
    const s=studentOf(sel.value);
    document.getElementById("pa-box").innerHTML=s?parentCardHtml(s):"";
  };
}

function renderQuality(){
  const avg = db.visits.length ? Math.round(db.visits.reduce((a,v)=>a+visitPercent(v),0)/db.visits.length) : 0;
  const visits = db.visits.slice().reverse().map(v=>{
    const p=visitPercent(v), lv=levelOf(p);
    return `<div class="list-item">
      <div class="grow">
        <h4>${esc(circleOf(v.circleId).name)}</h4>
        <span class="muted">${esc(v.kind)} · ${esc(v.date)} · ${esc(circleOf(v.circleId).complex)}</span>
        <div class="bar"><i style="width:${p}%"></i></div>
      </div>
      <div style="text-align:center">
        <div class="big-score" style="font-size:28px">${p}٪</div>
        <span class="pill ${lv.cls}">${lv.text}</span>
      </div>
    </div>`;
  }).join("");
  const crit = CRITERIA.map(c=>`
    <div class="criterion">
      <div class="row"><b>${c.name}</b><span class="muted">من 5</span></div>
      <div class="seg">${[1,2,3,4,5].map(n=>`<button data-crit="${c.id}" data-val="${n}" class="${visitScores[c.id]===n?"selected":""}">${n}</button>`).join("")}</div>
    </div>`).join("");
  const chosen = Object.keys(visitScores).length;
  const liveP = chosen===CRITERIA.length
    ? Math.round(CRITERIA.reduce((a,c)=>a+(visitScores[c.id]||0),0)/(CRITERIA.length*5)*100) : null;
  app.innerHTML = `
    <h2 class="section-title">جودة الحلقات</h2>
    <p class="section-sub">زيارات تقييم ببنود واضحة، والنسبة والمستوى يُحسبان تلقائيًا.</p>
    <div class="stats">
      <div class="stat"><b>${db.visits.length}</b><span>زيارة تقييم</span></div>
      <div class="stat"><b>${avg}٪</b><span>متوسط النتائج</span></div>
      <div class="stat"><b>${db.tasks.filter(t=>!t.done).length}</b><span>مهمة مفتوحة</span></div>
    </div>
    <div class="card"><h3>سجل الزيارات</h3>${visits || '<p class="empty">لا زيارات بعد.</p>'}</div>
    <div class="card">
      <h3>زيارة تقييم جديدة</h3>
      <label for="vs-circle">الحلقة</label>
      <select id="vs-circle">${db.circles.map(c=>`<option value="${c.id}">${esc(c.name)} — ${esc(c.complex)}</option>`).join("")}</select>
      <label for="vs-kind">جهة الزيارة</label>
      <select id="vs-kind"><option>إدارة المجمع</option><option>الشؤون التعليمية</option></select>
      ${crit}
      ${liveP!=null?`<p style="text-align:center">النتيجة: <span class="big-score" style="font-size:34px">${liveP}٪</span> <span class="pill ${levelOf(liveP).cls}">${levelOf(liveP).text}</span></p>`:`<p class="muted" style="text-align:center">قيّم البنود الستة لتظهر النتيجة (${chosen}/6)</p>`}
      <button class="btn coral" id="vs-save">حفظ الزيارة</button>
    </div>
    <div class="card">
      <h3>مهام المتابعة</h3>
      ${db.tasks.map(t=>`<div class="task ${t.done?"done":""}"><input type="checkbox" data-task="${t.id}" ${t.done?"checked":""}><span class="task-text">${esc(t.text)}</span></div>`).join("")}
      <label for="task-new">مهمة جديدة</label>
      <input id="task-new" placeholder="مثال: متابعة حلقة الفرقان الأسبوع القادم">
      <div style="height:12px"></div>
      <button class="btn ghost" id="task-add">إضافة المهمة</button>
    </div>
    <div class="card">
      <h3>تقرير سريع</h3>
      <p class="muted" style="line-height:1.9">عدد الزيارات ${db.visits.length}، ومتوسط النتائج ${avg}٪. أعلى حلقة تقييمًا: ${db.visits.length?esc(circleOf(db.visits.slice().sort((a,b)=>visitPercent(b)-visitPercent(a))[0].circleId).name):"—"}.</p>
      <button class="btn" id="report-copy">نسخ التقرير</button>
    </div>`;
  app.querySelectorAll("[data-crit]").forEach(b=>b.onclick=()=>{
    visitScores[b.dataset.crit]=parseInt(b.dataset.val,10); render();
  });
  document.getElementById("vs-save").onclick=()=>{
    if(Object.keys(visitScores).length<CRITERIA.length){toast("قيّم البنود الستة أولًا");return;}
    const v={id:"v"+Date.now(),circleId:document.getElementById("vs-circle").value,
      kind:document.getElementById("vs-kind").value,date:"اليوم",scores:{...visitScores}};
    db.visits.push(v); visitScores={}; save();
    toast(`حُفظت الزيارة بنتيجة ${visitPercent(v)}٪`); render();
  };
  bindTasks();
  document.getElementById("task-add").onclick=()=>{
    const inp=document.getElementById("task-new");
    const text=inp.value.trim();
    if(!text){toast("اكتب نص المهمة");return;}
    db.tasks.push({id:"t"+Date.now(),text,done:false}); save();
    toast("أُضيفت المهمة"); render();
  };
  document.getElementById("report-copy").onclick=async()=>{
    const text=`تقرير جودة الحلقات: ${db.visits.length} زيارة، متوسط النتائج ${avg}٪، مهام مفتوحة ${db.tasks.filter(t=>!t.done).length}.`;
    try{ await navigator.clipboard.writeText(text); toast("نُسخ التقرير"); }
    catch(e){ toast(text); }
  };
}

function renderContest(){
  const rows=contestRows();
  const winner=rows[0];
  const maxWeeks=Math.max(1,...rows.map(r=>r.weeks.length));
  app.innerHTML = `
    <h2 class="section-title">مسابقة الحلقات</h2>
    <p class="section-sub">منافسة شهرية بين الحلقات على لقب الحلقة الأفضل في الشهر، بتقييم أسبوعي يُجمع ويرتّب تلقائيًا.</p>
    <section class="hero" style="background:linear-gradient(135deg,var(--gold),#f5c65c)">
      <h2>★ المتصدرة الآن: ${esc(winner.circle.name)}</h2>
      <p>مجموعها ${winner.total} نقطة في ${winner.weeks.length} أسابيع، بمتوسط ${winner.avg}٪ أسبوعيًا.</p>
    </section>
    <div style="height:14px"></div>
    ${rows.map((r,i)=>`
      <div class="rank-row ${i===0?"winner":""}">
        <span class="rank-num">${i+1}</span>
        <div class="grow">
          <b>${esc(r.circle.name)}</b> ${i===0?'<span class="pill gold">الأفضل حتى الآن</span>':""}
          <div class="muted">${esc(r.circle.complex)} · أسابيع: ${r.weeks.join("، ")||"—"}</div>
          <div class="bar"><i style="width:${Math.round(r.avg)}%"></i></div>
        </div>
        <div style="text-align:center"><div class="big-score" style="font-size:26px">${r.total}</div><span class="muted">نقطة</span></div>
      </div>`).join("")}
    <div class="card">
      <h3>إضافة تقييم أسبوعي</h3>
      <label for="ct-circle">الحلقة</label>
      <select id="ct-circle">${db.circles.map(c=>`<option value="${c.id}">${esc(c.name)} — ${esc(c.complex)}</option>`).join("")}</select>
      <label for="ct-score">نتيجة الأسبوع (من 100)</label>
      <input id="ct-score" type="number" min="0" max="100" placeholder="مثال: 94">
      <div style="height:14px"></div>
      <button class="btn coral" id="ct-add">إضافة النتيجة وتحديث الترتيب</button>
      <p class="muted">عدد الأسابيع المسجلة حتى الآن: ${maxWeeks}. في نهاية الشهر تُعلن الحلقة الأعلى مجموعًا فائزة باللقب.</p>
    </div>`;
  document.getElementById("ct-add").onclick=()=>{
    const id=document.getElementById("ct-circle").value;
    const score=parseInt(document.getElementById("ct-score").value,10);
    if(isNaN(score)||score<0||score>100){toast("أدخل نتيجة بين 0 و100");return;}
    if(!db.contest[id]) db.contest[id]=[];
    db.contest[id].push(score); save();
    toast("أُضيفت النتيجة وحُدّث الترتيب"); render();
  };
}

document.querySelectorAll(".nav-btn").forEach(b=>b.onclick=()=>{view=b.dataset.nav;render();});
render();
