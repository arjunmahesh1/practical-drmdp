import {escape as esc,label} from './model.mjs';
import {suppliedEnvironments,visibleStudy} from './results-policy.mjs';
import {originalSet,suppliedLabel,suppliedProfileId} from './supplied-environment.mjs';

const families=['MuJoCo','Isaac Lab','ManiSkill','Box2D','Supplied evaluations','Other'];
const suppliedCaps={json:[75,80,85,90],'json 2':[70,75,80,85],json6:[75,80,85,90],json7:[70,75,80,85]};
const href=(page,params)=>'?'+new URLSearchParams(params)+'#'+page;

export function experimentRows(catalog,environments){
 const byStudy=new Map(environments.entries.flatMap(e=>e.cohorts.map(c=>[c.id,{environment:e,cohort:c}])));
 const rows=catalog.studies.map(s=>{
  const {environment:e,cohort}=byStudy.get(s.id)||{};
  const group=e?.framework==='Isaac Lab'?'Isaac Lab':e?.framework==='ManiSkill 3'?'ManiSkill':e?.simulator||'Other';
  const archive=visibleStudy(s)?{}:{archive:'1'},params={study:s.id,...archive};
  return {id:s.id,group,name:e?.name||s.environment,version:s.environment,method:s.algorithm+'-'+s.family,
   branch:s.branch===s.family?'':s.branch,axes:s.axisCount,
   status:archive.archive?'Archived reference':cohort?.gridComplete===false?'Incomplete grid':'',
   settings:s.models.map(model=>({label:label(model),url:href('returns',{...params,setting:model})})),
   curves:href('returns',params),profile:href('robustness',{view:'profiles',...params})};
 });
 for(const e of suppliedEnvironments)for(const s of e.resultSets){
  const original=originalSet(s.dataset),params={environment:e.id,batch:s.dataset};
  const models=['non-robust',...suppliedCaps[s.dataset].map(n=>'TV-'+n),...[70,80,90,100,110].map(n=>'KL-'+n)];
  rows.push({id:s.dataset,group:'Supplied evaluations',name:e.name,
   version:s.sourceNote||'',method:'TV / KL',branch:original?'Original evaluation':'Additional axes',axes:s.axisCount,
   status:'Base algorithm unreported',settings:models.map(model=>({label:suppliedLabel(model),url:href('environments',{...params,parameter:model})})),
   curves:href('environments',params),profile:href('robustness',{view:'profiles',study:suppliedProfileId(s.dataset)})});
 }
 return rows.sort((a,b)=>families.indexOf(a.group)-families.indexOf(b.group)||a.name.localeCompare(b.name)||a.version.localeCompare(b.version)||a.method.localeCompare(b.method));
}

export function renderExperimentIndex(root,rows){
 const groups=[...new Set(rows.map(r=>r.group))];
 root.innerHTML=`<div class="library-heading"><h1>Robustness experiments</h1></div>
 <a href="?view=profiles#robustness">All robustness profiles</a>
 <div class="evidence-filters experiment-filters">
  <label>Search<input id="experiment-search" type="search" placeholder="Task, method, or setting"></label>
  <label>Environment type<select id="experiment-group"><option value="">All types</option>${groups.map(g=>`<option>${esc(g)}</option>`).join('')}</select></label>
 </div>
 <p id="experiment-count" class="experiment-count" role="status"></p>
 <div id="experiment-results"></div>`;
 const search=root.querySelector('#experiment-search'),group=root.querySelector('#experiment-group');
 const render=()=>{
  const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results=rows.filter(r=>{
   const text=[r.name,r.group,r.version,r.method,r.branch,r.status,...r.settings.map(s=>s.label)].join(' ').toLowerCase();
   return (!group.value||group.value===r.group)&&terms.every(term=>text.includes(term));
  });
  root.querySelector('#experiment-count').textContent=results.length===rows.length?rows.length+' published experiment cohorts and evaluation sets':results.length+' of '+rows.length+' matching cohorts and evaluation sets';
  root.querySelector('#experiment-results').innerHTML=results.length?`<table class="experiment-table" aria-label="Published robustness experiments"><thead><tr><th scope="col">Environment</th><th scope="col">Method</th><th scope="col">Tested settings</th></tr></thead>
  ${groups.map(g=>{const section=results.filter(r=>r.group===g);return section.length?`<tbody><tr class="experiment-group"><th scope="rowgroup" colspan="3">${esc(g)} <small>${section.length}</small></th></tr>
  ${section.map(r=>`<tr data-experiment="${esc(r.id)}"><th scope="row"><a href="${esc(r.curves)}">${esc(r.name)}</a>${r.version&&r.version!==r.name?`<small>${esc(r.version)}</small>`:''}</th>
  <td><strong>${esc(r.method)}</strong>${r.branch?`<small>${esc(r.branch)}</small>`:''}<small>${r.axes} axes${r.status?' · '+esc(r.status):''}</small><a href="${esc(r.profile)}" aria-label="${esc(r.name+' '+r.method+' '+(r.branch||r.version)+' robustness profile')}">Profile</a></td>
  <td><ul class="experiment-settings">${r.settings.map(s=>`<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('')}</ul></td></tr>`).join('')}</tbody>`:'';}).join('')}</table>`:'<p>No experiments match these filters.</p>';
 };
 search.addEventListener('input',render);group.addEventListener('change',render);render();
}
