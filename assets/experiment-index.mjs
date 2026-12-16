import {escape as esc,label} from './model.mjs';
import {suppliedEnvironments,visibleStudy} from './results-policy.mjs';
import {originalSet,suppliedLabel,suppliedProfileId} from './supplied-environment.mjs';

const families=['MuJoCo','Isaac Lab','ManiSkill','Box2D','Supplied evaluations','Other'];
const suppliedCaps={json:[75,80,85,90],'json 2':[70,75,80,85],json6:[75,80,85,90],json7:[70,75,80,85]};
const href=(page,params)=>'?'+new URLSearchParams(params)+'#'+page;
const algorithms=['PPO','SAC','TD3','RSC-SAC','Unreported'];

// Publication gaps, not live Slurm states. Keep conditional curves linked.
const gaps={
 sac_kl_walker:'β = 50: 29/30 policies',
 lunar_sac_kl:'β = 10: 26/30 policies',
 pusher_sac_kl30:'Excluded: β = 1 (29/30 policies)',
 pickcube_sac_kl30:'Excluded: β = 0.1 and 0.3 (28/30 each)',
 pickcube_td3_kl30:'Outside the published grid: β = 0.1 and 1',
 ant_ppo_tv30:'No full suite published: caps 2.5, 3, 4, 5 and 6'
};

// Dec 9 full-grid plan and Dec 16 wave 1b manifests. The proposed PPO
// beta grids are not submissions. Lift shares one standard per algorithm.
function pendingRows(environments){
 const rows=[];
 for(const e of environments.entries.filter(e=>e.cohorts.length)){
  const add=(algorithm,family,branch,values=[],submitted=false)=>{
   const settings=values.map(n=>({label:(family==='KL'?'β = ':'Cap ')+n}));
   if(submitted&&(e.id!=='lift'||family==='TV'))settings.unshift({label:'Standard'});
   rows.push({id:'pending-'+e.id+'-'+algorithm+'-'+family,group:groupOf(e),name:e.name,
    version:'',algorithm,method:algorithm+'-'+family,branch,settings,state:submitted?'submitted':'planned',
    status:submitted?'Pending results':'Planned'});
  };
  const beta=['ant','humanoid','anymal','pickcube'].includes(e.id)?[0.1,0.3,1,3,10,30]:
   ['drawer','lift'].includes(e.id)?[0.3,1,3,10,30,100]:[];
  add('PPO','KL',beta.length?'Proposed grid':'Validation pending',beta);
  for(const alg of ['SAC','TD3']){
   switch(e.id){
    case 'ant': add(alg,'KL','30 seeds per setting',[10,30,100,300,1000,3000,10000],true);break;
    case 'drawer': add(alg,'KL','30 seeds per setting',[1,3,10,30],true);break;
    case 'lift':
     add(alg,'TV','30 seeds per setting',alg==='SAC'?[10,20,40]:[6,12,24],true);
     add(alg,'KL','Standard shared with '+alg+'-TV',[3,10,30,100],true);break;
    case 'humanoid':case 'anymal':
     for(const family of ['TV','KL'])add(alg,family,'Baseline pending');
     break;
   }
  }
  if(['walker','halfcheetah'].includes(e.id))add('TD3','KL','Method undecided');
 }
 return rows;
}
const groupOf=e=>e?.framework==='Isaac Lab'?'Isaac Lab':e?.framework==='ManiSkill 3'?'ManiSkill':e?.simulator||'Other';

export function experimentRows(catalog,environments){
 const byStudy=new Map(environments.entries.flatMap(e=>e.cohorts.map(c=>[c.id,{environment:e,cohort:c}])));
 const rows=catalog.studies.map(s=>{
  const {environment:e,cohort}=byStudy.get(s.id)||{};
  const group=groupOf(e);
  const archive=visibleStudy(s)?{}:{archive:'1'},params={study:s.id,...archive};
  return {id:s.id,group,name:e?.name||s.environment,version:s.environment,method:s.algorithm+'-'+s.family,
   algorithm:s.algorithm,state:archive.archive?'archived':gaps[s.id]||cohort?.gridComplete===false?'partial':'published',
   gap:gaps[s.id],branch:s.branch===s.family?'':s.branch,axes:s.axisCount,
   status:archive.archive?'Archived reference':cohort?.gridComplete===false?'Incomplete grid':'',
   settings:s.models.map(model=>({label:label(model),url:href('returns',{...params,setting:model})})),
   curves:href('returns',params),profile:href('robustness',{view:'profiles',...params})};
 });
 for(const e of suppliedEnvironments)for(const s of e.resultSets){
  const original=originalSet(s.dataset),params={environment:e.id,batch:s.dataset};
  const models=['non-robust',...suppliedCaps[s.dataset].map(n=>'TV-'+n),...[70,80,90,100,110].map(n=>'KL-'+n)];
  rows.push({id:s.dataset,group:'Supplied evaluations',name:e.name,algorithm:'Unreported',state:'published',
   version:s.sourceNote||'',method:'TV / KL',branch:original?'Original evaluation':'Additional axes',axes:s.axisCount,
   status:'Base algorithm unreported',settings:models.map(model=>({label:suppliedLabel(model),url:href('environments',{...params,parameter:model})})),
   curves:href('environments',params),profile:href('robustness',{view:'profiles',study:suppliedProfileId(s.dataset)})});
 }
 rows.push(...pendingRows(environments));
 return rows.sort((a,b)=>families.indexOf(a.group)-families.indexOf(b.group)||a.name.localeCompare(b.name)||
  algorithms.indexOf(a.algorithm)-algorithms.indexOf(b.algorithm)||b.method.localeCompare(a.method)||a.version.localeCompare(b.version));
}

const states={published:'Published',partial:'Partial',archived:'Archived',submitted:'Pending results',planned:'Planned'};

function rowHtml(r){
 const settings=r.settings.map(s=>`<li>${s.url?`<a href="${esc(s.url)}">${esc(s.label)}</a>`:esc(s.label)}</li>`).join('');
 const links=r.curves?`<div class="experiment-links"><a href="${esc(r.curves)}" aria-label="${esc(r.name+' '+r.method+' '+r.version+' returns')}">Returns</a>
  <a href="${esc(r.profile)}" aria-label="${esc(r.name+' '+r.method+' '+(r.branch||r.version)+' robustness profile')}">Profile</a></div>`:'';
 return `<tr data-experiment="${esc(r.id)}" data-state="${r.state}" data-algorithm="${esc(r.algorithm)}">
  <th scope="row"><strong>${esc(r.method)}</strong>
   ${r.branch?`<small>${esc(r.branch)}</small>`:''}
   ${r.axes?`<small>${esc(r.version)} · ${r.axes} axes</small>`:''}</th>
  <td><span class="publication-state">${states[r.state]}</span>${links}
   ${r.status==='Base algorithm unreported'?'<small>Base algorithm unreported</small>':''}</td>
  <td>${settings?`<ul class="experiment-settings">${settings}</ul>`:'Settings not finalized'}
   ${r.gap?`<small class="experiment-gap">${esc(r.gap)}</small>`:''}</td></tr>`;
}

function groupHtml(group,rows){
 if(!rows.length)return '';
 const names=[...new Set(rows.map(r=>r.name))];
 return `<tr class="experiment-group"><th colspan="3">${esc(group)} <small>${rows.length}</small></th></tr>
 ${names.map(name=>`<tr class="experiment-name"><th colspan="3"><h3>${esc(name)}</h3></th></tr>
  ${rows.filter(r=>r.name===name).map(rowHtml).join('')}`).join('')}`;
}

export function renderExperimentIndex(root,rows){
 const groups=[...new Set(rows.map(r=>r.group))];
 const options=values=>values.map(v=>`<option>${esc(v)}</option>`).join('');
 root.innerHTML=`<div class="library-heading"><h1>Robustness experiments</h1><a href="?view=profiles#robustness">All robustness profiles</a></div>
 <div class="evidence-filters experiment-filters">
  <label>Search<input id="experiment-search" type="search" placeholder="Task or setting"></label>
  <label>Environment type<select id="experiment-group"><option value="">All types</option>${options(groups)}</select></label>
  <label>Algorithm<select id="experiment-algorithm"><option value="">All algorithms</option>${options(algorithms)}</select></label>
  <label>Status<select id="experiment-status"><option value="">All statuses</option><option value="pending">All pending</option>
   ${Object.entries(states).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
 </div>
 <div class="experiment-meta"><span id="experiment-count" role="status"></span>
 <span>Dec 16, 2026 · Pending results = submitted, not published. Planned = not confirmed submitted.</span></div>
 <div id="experiment-results"></div>`;
 const [search,group,algorithm,status]=root.querySelectorAll('.experiment-filters input,.experiment-filters select');
 const current=new URL(location.href);
 const selected=current.searchParams.get('status');
 if(selected==='pending'||Object.hasOwn(states,selected))status.value=selected;
 status.addEventListener('change',()=>{
  if(status.value)current.searchParams.set('status',status.value);
  else current.searchParams.delete('status');
  history.replaceState(history.state,'',current);
 });
 const render=()=>{
  const terms=search.value.toLowerCase().trim().replaceAll('beta','β').split(/\s+/).filter(Boolean);
  const results=rows.filter(r=>{
   const text=[r.name,r.group,r.version,r.method,r.branch,r.status,states[r.state],r.gap,!r.curves?'pending':'',...r.settings.map(s=>s.label)].join(' ').toLowerCase();
   return (!group.value||group.value===r.group)&&(!algorithm.value||algorithm.value===r.algorithm)&&
    (!status.value||(status.value==='pending'?!r.curves:r.state===status.value))&&terms.every(term=>text.includes(term));
  });
  const published=results.filter(r=>r.curves).length,submitted=results.filter(r=>r.state==='submitted').length;
  root.querySelector('#experiment-count').textContent=published+' with data · '+submitted+' pending results · '+(results.length-published-submitted)+' planned';
  root.querySelector('#experiment-results').innerHTML=results.length?`<table class="experiment-table" aria-label="Robustness experiments">
   <thead><tr><th scope="col">Method</th><th scope="col">Status</th><th scope="col">Settings</th></tr></thead>
   ${groups.map(g=>groupHtml(g,results.filter(r=>r.group===g))).join('')}</table>`:'<p>No experiments match these filters.</p>';
 };
 search.addEventListener('input',render);
 for(const field of [group,algorithm,status])field.addEventListener('change',render);
 render();
}
