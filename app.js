
(() => {
const D=window.SITE_DATA,PACKS=window.KNOWLEDGE_PACKS||[],DEF=window.SUBJECT_DEFAULTS||{},EX=window.EXAM_ROUTES||{};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{return[]}};
const state={grade:8,subject:'',query:'',difficulty:'',favOnly:false,visible:24,exam:'vpr',examGrade:null,examSubject:'',
favorites:new Set(load('z360_favorites').map(Number)),done:new Set(load('z360_done').map(Number)),solved:+localStorage.getItem('z360_solved')||0};
const meta=s=>D.meta[s]||['•','#7257ff'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=()=>{localStorage.setItem('z360_favorites',JSON.stringify([...state.favorites]));localStorage.setItem('z360_done',JSON.stringify([...state.done]));localStorage.setItem('z360_solved',state.solved)};

function packFor(x){
 const text=(x.module+' '+x.title).toLowerCase();let best=null,score=0;
 PACKS.forEach(p=>{if(!p.subjects.includes(x.subject))return;let s=0;p.keys.forEach(k=>{if(text.includes(k.toLowerCase()))s+=k.length});if(s>score){score=s;best=p}});
 if(best)return best;
 const d=DEF[x.subject]||{intro:`Тема «${x.module}» раскрывается через понятия, признаки, применение и проверку.`,terms:[['Ключевое понятие',x.module]],summary:['Выдели признаки.','Приведи пример.','Проверь вывод.'],examples:['Дай определение.','Приведи пример.','Объясни применение.']};
 return {title:x.module,intro:d.intro,terms:d.terms||[],formulas:d.formulas||[],summary:d.summary||[],examples:d.examples||[],mistakes:d.mistakes||['Подмена объяснения пересказом.','Ответ без примера.','Нет проверки.'],facts:d.facts||[`Тема «${x.module}» связана с другими школьными знаниями и жизненными ситуациями.`]};
}
function renderGrades(){
 $('#grades').innerHTML=Array.from({length:11},(_,i)=>i+1).map(g=>`<button class="grade ${g===state.grade?'active':''}" data-grade="${g}">${g} класс</button>`).join('');
 $$('.grade').forEach(b=>b.onclick=()=>{state.grade=+b.dataset.grade;state.subject='';state.visible=24;renderGrades();renderSubjects();renderLessons()});
}
function renderSubjects(){
 const a=D.gradeSubjects[String(state.grade)]||[];$('#subjectCount').textContent=a.length;
 $('#subjects').innerHTML=`<button class="subject ${!state.subject?'active':''}" data-subject=""><span class="subjectIcon" style="background:#17243e">∞</span><span>Все предметы</span></button>`+
 a.map(s=>{const [i,c]=meta(s);return `<button class="subject ${state.subject===s?'active':''}" data-subject="${esc(s)}"><span class="subjectIcon" style="background:${c}">${i}</span><span>${esc(s)}</span></button>`}).join('');
 $$('.subject').forEach(b=>b.onclick=()=>{state.subject=b.dataset.subject;state.visible=24;renderSubjects();renderLessons()});
}
function lessons(){
 return D.lessons.filter(x=>x.grade===state.grade&&(!state.subject||x.subject===state.subject)&&(!state.difficulty||x.difficulty===state.difficulty)&&(!state.favOnly||state.favorites.has(x.id))&&(!state.query||(`${x.subject} ${x.module} ${x.title}`).toLowerCase().includes(state.query)));
}
function card(x){
 const [i,c]=meta(x.subject),p=packFor(x);
 return `<article class="lessonCard" style="--c:${c}"><button class="favorite ${state.favorites.has(x.id)?'active':''}" data-fav="${x.id}">${state.favorites.has(x.id)?'★':'☆'}</button>
 <div class="cover"><span class="ico">${i}</span><span class="num">${x.grade} класс · урок ${x.order}</span></div><div class="cardBody">
 <div class="tags"><span class="tag">${esc(x.subject)}</span><span class="tag">${x.difficulty}</span>${state.done.has(x.id)?'<span class="tag">✓ пройден</span>':''}</div>
 <h4>${esc(x.title)}</h4><p>${esc(p.intro.slice(0,150))}${p.intro.length>150?'…':''}</p><div class="cardFeatures"><span>${p.formulas.length?'ƒ формулы':'✦ правила'}</span><span>${x.tasks} заданий</span></div>
 <div class="cardFoot"><span>${p.terms.length} понятий</span><button class="open" data-open="${x.id}">Открыть →</button></div></div></article>`;
}
function renderLessons(){
 const a=lessons();$('#path').textContent=`${state.grade} класс · ${state.subject||'Все предметы'}`;$('#title').textContent=state.query?`Найдено: ${a.length}`:`Каталог уроков · ${a.length}`;
 $('#grid').innerHTML=a.length?a.slice(0,state.visible).map(card).join(''):`<article class="examCard" style="grid-column:1/-1"><h3>Ничего не найдено</h3></article>`;$('#more').style.display=a.length>state.visible?'block':'none';
 $$('[data-fav]').forEach(b=>b.onclick=e=>{e.stopPropagation();const id=+b.dataset.fav;state.favorites.has(id)?state.favorites.delete(id):state.favorites.add(id);save();renderLessons();renderProgress()});
 $$('[data-open]').forEach(b=>b.onclick=()=>openLesson(+b.dataset.open));
}
function makeTasks(x,p){
 const t=p.terms||[],f=p.formulas||[],e=p.examples||[],a=t[0]?.[0]||x.module,b=t[1]?.[0]||'связанное понятие';
 let z=[
 [`Дай точное определение понятия «${a}».`,t[0]?.[1]||p.intro],
 [`Объясни тему «${x.module}» своими словами.`,p.intro],
 [`Назови три главных положения темы.`,p.summary.slice(0,3).join(' ')],
 [`Сравни «${a}» и «${b}».`,t[1]?`${a}: ${t[0][1]}; ${b}: ${t[1][1]}.`:'Выдели сходство и различие.'],
 [`Составь схему темы.`,`Используй: ${t.slice(0,4).map(v=>v[0]).join(', ')}.`],
 [`Разбери пример: ${e[0]||'приведи базовый пример.'}`,e[0]||'Нужны условие, действие и вывод.'],
 [`Разбери практический пример: ${e[1]||'найди применение.'}`,e[1]||'Свяжи пример с правилом.'],
 [`Найди типичную ошибку и исправь её.`,p.mistakes[0]||'Проверь условия применения.'],
 [`Запиши алгоритм работы по теме.`,p.summary.join(' ')],
 [`Где тема встречается в жизни?`,p.facts[0]||'Приведи конкретный пример.'],
 [`Сформулируй вопрос формата ВПР/ОГЭ/ЕГЭ.`,`Он должен проверять применение знания.`],
 [`Составь собственное задание и реши его.`,`Покажи все шаги и проверку.`],
 [`Свяжи тему с другим предметом.`,`Назови конкретную связь.`],
 [`Объясни, как избежать ошибки.`,p.mistakes.slice(0,2).join(' ')],
 [`Итог 3–2–1: три факта, два применения, один вопрос.`,`Используй конспект урока.`]
 ];
 if(f.length){z[5]=[`Расшифруй формулу: ${f[0]}.`,`Назови величины, единицы и условия.`];z[6]=[`Реши собственный числовой пример по формуле ${f[0].split(' — ')[0]}.`,`Дано → формула → подстановка → вычисление → ответ.`];z[11]=[`Преобразуй основную формулу и вырази другую величину.`,`Выполни равносильные преобразования.`]}
 if(x.tasks>15)z.push([`Предложи два способа решения.`,`Сравни их.`],[`Создай задание с ловушкой.`,`Используй типичную ошибку.`],[`Объясни границы применимости.`,`Когда правило работает, а когда нет.`]);
 return z.slice(0,x.tasks);
}

function examBridgeFor(x){
 const links=[];
 Object.values(EX).forEach(e=>e.tracks.forEach(tr=>{
   const suitable=(tr.subject===x.subject)&&(
     (e.label==='ВПР'&&tr.grade===x.grade)||
     (e.label==='ОГЭ'&&x.grade===9)||
     (e.label==='ЕГЭ'&&x.grade>=10)
   );
   if(!suitable)return;
   const words=x.module.toLowerCase().split(/\s+/).filter(w=>w.length>4);
   const th=tr.themes.find(t=>words.some(w=>t.toLowerCase().includes(w)))||tr.themes[0];
   links.push(`<a href="${e.official}" target="_blank" rel="noreferrer"><b>${e.label}</b><span>${esc(th)}</span></a>`);
 }));
 return links.length?links.join(''):`<div class="examEmpty">Эта тема формирует базу. Точная экзаменационная связь зависит от класса и выбранного предмета.</div>`;
}
function lessonPageButton(n,label,active=false){
 return `<button class="lessonPageTab ${active?'active':''}" data-lesson-page="${n}"><span>${n}</span>${label}</button>`;
}
function bindLessonPages(){
 const pages=$$('.lessonPage',$('#lessonInner')),tabs=$$('[data-lesson-page]',$('#lessonInner'));
 const show=n=>{
   pages.forEach(p=>p.classList.toggle('active',+p.dataset.page===n));
   tabs.forEach(t=>t.classList.toggle('active',+t.dataset.lessonPage===n));
   const current=$(`.lessonPage[data-page="${n}"]`,$('#lessonInner'));
   if(current)current.scrollIntoView({behavior:'smooth',block:'start'});
 };
 tabs.forEach(t=>t.onclick=()=>show(+t.dataset.lessonPage));
 $$('[data-page-next]',$('#lessonInner')).forEach(b=>b.onclick=()=>show(+b.dataset.pageNext));
 $$('[data-page-prev]',$('#lessonInner')).forEach(b=>b.onclick=()=>show(+b.dataset.pagePrev));
}
function openLesson(id){
 const x=D.lessons.find(v=>v.id===id);if(!x)return;
 const [i,c]=meta(x.subject),p=packFor(x),tasks=makeTasks(x,p);
 const terms=p.terms||[], formulas=p.formulas||[], examples=p.examples||[], summaries=p.summary||[], mistakes=p.mistakes||[], facts=p.facts||[];
 const conceptChain=terms.length?terms.map((t,n)=>`<div class="conceptStep"><span>${n+1}</span><div><b>${esc(t[0])}</b><p>${esc(t[1])}</p></div></div>`).join(''):
   `<div class="conceptStep"><span>1</span><div><b>${esc(x.module)}</b><p>${esc(p.intro)}</p></div></div>`;
 const selfCheck=[
   `Смогу ли я объяснить тему «${x.module}» без подсказки?`,
   `Понимаю ли я, когда применять правило или формулу?`,
   `Могу ли я привести собственный пример?`,
   `Сумею ли я найти и исправить типичную ошибку?`
 ];
 $('#lessonInner').innerHTML=`
 <header class="lessonHead" style="--lc:${c}">
   <small>${i} ${esc(x.subject)} · ${x.grade} класс · ${x.difficulty}</small>
   <h2>${esc(p.title||x.module)}</h2>
   <p>${esc(p.intro)}</p>
   <div class="lessonLength"><b>3 полноценные страницы</b><span>теория · углубление · практика</span></div>
 </header>
 <div class="lessonMain" style="--lc:${c}">
   <nav class="lessonPageTabs">
     ${lessonPageButton(1,'Теория и конспект',true)}
     ${lessonPageButton(2,'Формулы и углубление')}
     ${lessonPageButton(3,'Практика и экзамены')}
   </nav>

   <section class="lessonPage active" data-page="1">
     <div class="pageLabel">Страница 1 из 3</div>
     <h3>Теория и полный конспект</h3>
     <div class="lessonLead">
       <h4>Что изучаем</h4>
       <p>${esc(p.intro)}</p>
     </div>
     <div class="deepGrid">
       <article>
         <h4>Зачем нужна эта тема</h4>
         <p>Тема «${esc(x.module)}» помогает увидеть устойчивую связь между понятиями. Эти знания используются в следующих темах курса, практических задачах и проверочных работах.</p>
       </article>
       <article>
         <h4>Как правильно изучать</h4>
         <p>Сначала разберись в смысле терминов, затем установи связь между ними. После этого переходи к правилу, формуле или алгоритму и проверяй понимание собственным примером.</p>
       </article>
     </div>
     <h4>Логика темы по шагам</h4>
     <div class="conceptChain">${conceptChain}</div>
     <h4>Главные положения</h4>
     <ol class="theoryList">${summaries.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
     <div class="memoryCard"><b>Короткий конспект для повторения</b><p>${esc(summaries.join(' '))}</p></div>
     <h4>Ключевые понятия</h4>
     <div class="tiles">${terms.map(t=>`<div class="tile"><b>${esc(t[0])}</b><p>${esc(t[1])}</p></div>`).join('')}</div>
     <div class="selfCheck">
       <h4>Самопроверка после первой страницы</h4>
       ${selfCheck.map(q=>`<label><input type="checkbox"> <span>${esc(q)}</span></label>`).join('')}
     </div>
     <div class="pageControls"><span></span><button class="primary" data-page-next="2">Перейти к странице 2 →</button></div>
   </section>

   <section class="lessonPage" data-page="2">
     <div class="pageLabel">Страница 2 из 3</div>
     <h3>Формулы, правила и углублённый разбор</h3>
     <div class="formulaGrid">${formulas.length?formulas.map((f,n)=>`<div class="formulaCard"><small>Формула ${n+1}</small><div class="formula">${esc(f)}</div><p>Разбери обозначения, единицы, условия применения и попробуй выразить другую величину.</p></div>`).join(''):`<div class="noFormula"><b>Числовых формул в теме нет</b><p>Здесь роль формулы выполняют правило, структура текста, система признаков или последовательность анализа.</p></div>`}</div>
     <div class="algorithmBox">
       <h4>Универсальный алгоритм</h4>
       <ol>
         <li>Определи, что дано и что требуется установить.</li>
         <li>Назови понятие, правило, закон или способ анализа.</li>
         <li>Проверь условия его применения.</li>
         <li>Выполни действие по шагам, поясняя каждый переход.</li>
         <li>Проверь смысл, единицы, грамотность и полноту ответа.</li>
       </ol>
     </div>
     <h4>Разобранные примеры</h4>
     <div class="workedExamples">${examples.map((v,n)=>`<article class="workedExample">
       <span>${n+1}</span><div><b>${['Базовый уровень','Практическое применение','Повышенный уровень'][n]||'Дополнительный пример'}</b>
       <p>${esc(v)}</p><ol><li>Выделяем данные и вопрос.</li><li>Выбираем нужное правило.</li><li>Выполняем решение.</li><li>Формулируем и проверяем ответ.</li></ol></div></article>`).join('')}</div>
     <h4>Типичные ошибки</h4>
     <div class="errorGrid">${mistakes.map((m,n)=>`<article><span>Ошибка ${n+1}</span><b>${esc(m)}</b><p>Перед ответом проверь условие, применимость правила и итоговый вывод.</p></article>`).join('')}</div>
     <details class="extra" open>
       <summary>✨ Хочу знать больше</summary>
       <div class="facts">${facts.map((f,n)=>`<div class="fact"><b>${['Интересный факт','История знания','Связь с жизнью','Олимпиадный взгляд'][n]||'Дополнение'}</b><p>${esc(f)}</p></div>`).join('')}
       <div class="fact"><b>Мини-исследование</b><p>Найди пример темы «${esc(x.module)}» в жизни, другом предмете или технологии. Опиши наблюдение и объясни его понятиями урока.</p></div></div>
     </details>
     <div class="pageControls"><button class="secondary" data-page-prev="1">← Страница 1</button><button class="primary" data-page-next="3">Перейти к практике →</button></div>
   </section>

   <section class="lessonPage" data-page="3">
     <div class="pageLabel">Страница 3 из 3</div>
     <h3>Практика, ВПР, ОГЭ и ЕГЭ</h3>
     <div class="examLessonBridge"><h4>Где пригодится на проверочных работах</h4><div>${examBridgeFor(x)}</div></div>
     <div class="practiceIntro">
       <b>${x.tasks} заданий на отработку</b>
       <p>Задания идут от определения к применению, анализу ошибки, собственному примеру и повышенному уровню.</p>
     </div>
     <div class="tasks">${tasks.map((v,n)=>`<article class="task"><small>Задание ${n+1} из ${x.tasks}</small><p>${esc(v[0])}</p>
       <div class="answer"><textarea placeholder="Запиши полный ответ"></textarea><button class="save" data-save>Сохранить</button><button class="show" data-answer>Показать ориентир</button></div>
       <div class="model"><b>Ориентир:</b> ${esc(v[1])}</div></article>`).join('')}</div>
     <div class="finalChecklist">
       <h4>Что проверить перед завершением</h4>
       <label><input type="checkbox"> Я понимаю основные понятия.</label>
       <label><input type="checkbox"> Я умею применять правило или формулу.</label>
       <label><input type="checkbox"> Я разобрал типичные ошибки.</label>
       <label><input type="checkbox"> Я выполнил задания и проверил ответы.</label>
     </div>
     <div class="finish"><span>${state.done.has(x.id)?'Урок завершён':'Отметь урок после прохождения трёх страниц'}</span>
       <button class="complete ${state.done.has(x.id)?'done':''}" data-complete>${state.done.has(x.id)?'✓ Завершено':'Завершить урок'}</button></div>
     <div class="pageControls"><button class="secondary" data-page-prev="2">← Страница 2</button><span></span></div>
   </section>
 </div>`;
 $('#lesson').showModal();
 bindLessonPages();
 $$('[data-answer]',$('#lessonInner')).forEach(b=>b.onclick=()=>{const m=b.closest('.task').querySelector('.model');m.classList.toggle('open');b.textContent=m.classList.contains('open')?'Скрыть ориентир':'Показать ориентир'});
 $$('[data-save]',$('#lessonInner')).forEach(b=>b.onclick=()=>{const t=b.closest('.task').querySelector('textarea');if(!t.value.trim()||t.disabled)return;t.disabled=true;b.textContent='✓ Сохранено';state.solved++;save();renderProgress()});
 $('[data-complete]',$('#lessonInner')).onclick=e=>{state.done.has(x.id)?state.done.delete(x.id):state.done.add(x.id);save();e.currentTarget.classList.toggle('done');e.currentTarget.textContent=state.done.has(x.id)?'✓ Завершено':'Завершить урок';renderLessons();renderProgress()};
}

function renderExamFilters(){
 const E=EX[state.exam],grades=[...new Set(E.tracks.map(x=>x.grade))];if(!grades.includes(state.examGrade))state.examGrade=grades[0];
 $('#examGrade').innerHTML=grades.map(g=>`<option value="${g}" ${g===state.examGrade?'selected':''}>${g} класс</option>`).join('');
 const subs=[...new Set(E.tracks.filter(x=>x.grade===state.examGrade).map(x=>x.title||x.subject))];if(!subs.includes(state.examSubject))state.examSubject=subs[0]||'';
 $('#examSubject').innerHTML=subs.map(s=>`<option ${s===state.examSubject?'selected':''}>${esc(s)}</option>`).join('');
 $('#officialExamLink').href=E.official;$('#officialExamLink').textContent=`Официальные материалы ${E.label} ↗`;$('#examNote').textContent=E.note;renderExamRoutes();
}
function renderExamRoutes(){
 const E=EX[state.exam],tracks=E.tracks.filter(x=>x.grade===state.examGrade&&(x.title||x.subject)===state.examSubject);
 $('#examGrid').innerHTML=tracks.flatMap(tr=>tr.themes.map((th,n)=>`<article class="examCard routeCard"><span class="routeNum">${String(n+1).padStart(2,'0')}</span><small>${E.label} · ${tr.grade} класс · ${esc(tr.title||tr.subject)}</small><h3>${esc(th)}</h3><p>Теория, алгоритм, ошибки и тематическая тренировка.</p><button class="primary routeOpen" data-g="${tr.grade}" data-s="${esc(tr.subject)}" data-q="${esc(th)}">Найти уроки</button></article>`)).join('');
 $$('.routeOpen').forEach(b=>b.onclick=()=>{state.grade=+b.dataset.g;state.subject=b.dataset.s;state.query=b.dataset.q.toLowerCase();$('#search').value=b.dataset.q;renderGrades();renderSubjects();renderLessons();switchView('catalog');setTimeout(()=>$('#catalogBlock').scrollIntoView(),50)});
}
function renderProgress(){
 $('#doneCount').textContent=state.done.size;$('#favCount').textContent=state.favorites.size;$('#solvedCount').textContent=state.solved;
 const ids=[...new Set([...state.done,...state.favorites])];$('#progressList').innerHTML=ids.length?ids.map(id=>{const x=D.lessons.find(v=>v.id===id);return x?`<div class="progressRow"><div><b>${esc(x.title)}</b><small>${x.grade} класс · ${esc(x.subject)}</small></div><span>${state.done.has(id)?'✓ завершён':'☆ избранное'}</span></div>`:''}).join(''):`<article class="examCard"><p>Пока пусто.</p></article>`;
}
function switchView(v){$$('.view').forEach(x=>x.classList.remove('active'));$(`#${v}View`).classList.add('active');$$('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('#hero').style.display=v==='catalog'?'grid':'none';scrollTo({top:0,behavior:'smooth'});if(v==='progress')renderProgress()}
function related(text,subject=''){const q=(text.toLowerCase().match(/[а-яёa-z0-9]{3,}/g)||[]);return D.lessons.filter(x=>!subject||x.subject===subject).map(x=>({x,score:q.reduce((a,w)=>a+((x.module+' '+x.title+' '+x.subject).toLowerCase().includes(w)?w.length:0),0)})).filter(v=>v.score>0).sort((a,b)=>b.score-a.score).slice(0,5).map(v=>v.x)}
function helperButtons(a){return `<div class="assistantLessons">${a.map(x=>`<button data-helper="${x.id}">${x.grade} класс · ${esc(x.subject)}<b>${esc(x.module)}</b></button>`).join('')}</div>`}
function bindHelpers(root=document){$$('[data-helper]',root).forEach(b=>b.onclick=()=>openLesson(+b.dataset.helper))}
function initRecorder(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,final='';
 if(!SR){$('#recordStatus').textContent='Открой сайт в Chrome/Edge или вставь текст вручную.';$('#recordStart').disabled=true}else{rec=new SR();rec.lang='ru-RU';rec.continuous=true;rec.interimResults=true;rec.onresult=e=>{let tmp='';for(let i=e.resultIndex;i<e.results.length;i++){let t=e.results[i][0].transcript;e.results[i].isFinal?final+=t+' ':tmp+=t}$('#transcript').value=final+tmp};rec.onend=()=>{$('#recordStart').disabled=false;$('#recordStop').disabled=true;$('#recordStatus').textContent='Запись остановлена'}}
 $('#recordStart').onclick=()=>{if(rec){final=$('#transcript').value+' ';rec.start();$('#recordStart').disabled=true;$('#recordStop').disabled=false;$('#recordStatus').textContent='● Запись…'}};$('#recordStop').onclick=()=>rec&&rec.stop();$('#recordClear').onclick=()=>{$('#transcript').value='';$('#notesResult').innerHTML='';final=''};
 $('#makeNotes').onclick=()=>{const text=$('#transcript').value.trim();if(!text){$('#notesResult').innerHTML='<p>Добавь текст.</p>';return}const s=text.replace(/\s+/g,' ').split(/(?<=[.!?])\s+/).filter(x=>x.length>25).slice(0,7);const w=(text.toLowerCase().match(/[а-яёa-z]{5,}/g)||[]),f={};w.forEach(x=>f[x]=(f[x]||0)+1);const keys=Object.entries(f).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0]);$('#notesResult').innerHTML=`<h4>Конспект</h4><ol>${s.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><div class="keywordList">${keys.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`};
}
function loadOCR(){if(window.Tesseract)return Promise.resolve();return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function initPhoto(){
 $('#photoSubject').innerHTML='<option value="">Определить предмет</option>'+Object.keys(D.meta).map(s=>`<option>${esc(s)}</option>`).join('');let file=null;
 $('#homeworkPhoto').onchange=e=>{file=e.target.files[0];if(file){$('#photoPreview').src=URL.createObjectURL(file);$('#photoPreview').style.display='block'}};
 $('#recognizePhoto').onclick=async()=>{if(!file){$('#ocrProgress').textContent='Выбери фото.';return}try{$('#ocrProgress').textContent='Загрузка OCR…';await loadOCR();const r=await Tesseract.recognize(file,'rus+eng',{logger:m=>$('#ocrProgress').textContent=m.status+(m.progress?` ${Math.round(m.progress*100)}%`:'')});$('#ocrText').value=r.data.text;$('#ocrProgress').textContent='Готово.'}catch{$('#ocrProgress').textContent='OCR не загрузился. Вставь текст вручную.'}};
 $('#analyzeHomework').onclick=()=>{const a=related($('#ocrText').value,$('#photoSubject').value);$('#homeworkResult').innerHTML=`<h4>План разбора</h4><ol><li>Перепиши условие.</li><li>Выдели данные и вопрос.</li><li>Определи тему.</li><li>Выбери правило или формулу.</li><li>Проверь ответ.</li></ol>${a.length?helperButtons(a):'<p>Уточни предмет или тему.</p>'}`;bindHelpers($('#homeworkResult'))};
}
function initChat(){
 const send=()=>{const q=$('#chatInput').value.trim();if(!q)return;const a=related(q);let ans='<p>Точное совпадение не найдено. Укажи предмет и тему.</p>';if(a.length){const x=a[0],p=packFor(x);ans=`<p><b>${esc(p.title)}</b></p><p>${esc(p.intro)}</p>${p.formulas.length?`<p><b>Формулы:</b> ${p.formulas.map(esc).join('; ')}</p>`:''}<p><b>Главное:</b> ${esc(p.summary.join(' '))}</p>${helperButtons(a.slice(0,3))}`}$('#chatLog').insertAdjacentHTML('beforeend',`<div class="userBubble">${esc(q)}</div><div class="botBubble">${ans}</div>`);$('#chatInput').value='';bindHelpers($('#chatLog'));$('#chatLog').scrollTop=$('#chatLog').scrollHeight};$('#chatSend').onclick=send;$('#chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
}
function bind(){
 $$('.nav,[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));$$('[data-scroll]').forEach(b=>b.onclick=()=>$('#'+b.dataset.scroll).scrollIntoView({behavior:'smooth'}));
 $('#search').oninput=e=>{state.query=e.target.value.trim().toLowerCase();state.visible=24;renderLessons()};$('#difficulty').onchange=e=>{state.difficulty=e.target.value;renderLessons()};$('#favFilter').onclick=()=>{state.favOnly=!state.favOnly;$('#favFilter').classList.toggle('active');renderLessons()};$('#more').onclick=()=>{state.visible+=24;renderLessons()};
 $$('.examTab').forEach(b=>b.onclick=()=>{state.exam=b.dataset.exam;$$('.examTab').forEach(x=>x.classList.toggle('active',x===b));state.examGrade=null;state.examSubject='';renderExamFilters()});$('#examGrade').onchange=e=>{state.examGrade=+e.target.value;state.examSubject='';renderExamFilters()};$('#examSubject').onchange=e=>{state.examSubject=e.target.value;renderExamRoutes()};
 $('#close').onclick=()=>$('#lesson').close();$('#lesson').onclick=e=>{if(e.target===$('#lesson'))$('#lesson').close()};$('#theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('z360_theme',document.body.classList.contains('dark')?'dark':'light')};
}
function init(){if(localStorage.getItem('z360_theme')==='dark')document.body.classList.add('dark');$('#statLessons').textContent=D.lessons.length.toLocaleString('ru-RU');$('#statTasks').textContent=D.lessons.reduce((a,x)=>a+x.tasks,0).toLocaleString('ru-RU');renderGrades();renderSubjects();renderLessons();renderExamFilters();renderProgress();bind();initRecorder();initPhoto();initChat()}
init();
})();
