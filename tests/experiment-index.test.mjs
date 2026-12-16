import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {experimentRows} from '../assets/experiment-index.mjs';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const catalog=read('data/catalog.json');
const rows=experimentRows(catalog,read('data/environments.json'));
const route=url=>new URL(url,'https://example.test/practical-drmdp/');

test('the index preserves each published cohort and every setting exactly once',()=>{
 for(const s of catalog.studies){
  const matches=rows.filter(r=>r.id===s.id);
  assert.equal(matches.length,1,s.id);
  const [r]=matches;
  assert.equal(r.version,s.environment);
  assert.deepEqual(r.settings.map(item=>route(item.url).searchParams.get('setting')),s.models);
  assert.ok(r.settings.every(item=>route(item.url).searchParams.get('study')===s.id));
  assert.equal(route(r.profile).searchParams.get('study'),s.id);
 }
 assert.equal(rows.filter(r=>r.curves).length,catalog.studies.length+4);
 for(const [id,group] of Object.entries({ppo_tv_walker:'MuJoCo',lift_ppo_tv30:'Isaac Lab',humanoid_ppo_tv30:'Isaac Lab',ppo_tv_pickcube:'ManiSkill',lunar_sac_tv:'Box2D'})){
  assert.equal(rows.find(r=>r.id===id).group,group);
 }
});

test('the ten-environment grid covers all methods without treating plans as results',()=>{
 const pending=rows.filter(r=>!r.curves);
 assert.equal(pending.length,28);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 for(const row of pending){
  assert.ok(!row.profile&&row.settings.every(s=>!s.url));
  assert.ok(['submitted','planned'].includes(row.state));
 }
 for(const e of read('data/environments.json').entries.filter(e=>e.cohorts.length)){
  for(const algorithm of ['PPO','SAC','TD3'])for(const family of ['TV','KL']){
   assert.ok(rows.some(r=>r.name===e.name&&r.method===algorithm+'-'+family&&r.state!=='archived'),e.name+' '+algorithm+'-'+family);
  }
 }
 assert.equal(rows.filter(r=>r.state==='partial').length,6);
});

test('submitted settings account for 1,260 rows, without double counting shared Lift standards',()=>{
 const submitted=rows.filter(r=>r.state==='submitted');
 assert.equal(submitted.length,8);
 assert.equal(submitted.flatMap(r=>r.settings).length*30,1260);
 assert.ok(submitted.every(r=>r.group==='Isaac Lab'&&['SAC','TD3'].includes(r.algorithm)));
 const labels=id=>submitted.find(r=>r.id==='pending-'+id).settings.map(s=>s.label);
 assert.deepEqual(labels('lift-TD3-TV'),['Standard','Cap 6','Cap 12','Cap 24']);
 assert.deepEqual(labels('ant-SAC-KL'),['Standard',...['10','30','100','300','1000','3000','10000'].map(n=>'β = '+n)]);
});

test('archived cohorts opt into archive links without replacing their controls',()=>{
 const row=rows.find(r=>r.id==='td3_kl_physical_walker');
 assert.equal(row.status,'Archived reference');
 for(const url of [row.curves,row.profile,...row.settings.map(s=>s.url)])assert.equal(route(url).searchParams.get('archive'),'1');
});

test('supplied evaluation links preserve distinct datasets and all measured settings',()=>{
 for(const report of ['return-reliability','pendulum-additions']){
  for(const {id,models} of read('reports/'+report+'/outputs/metrics.json').cohorts){
   const row=rows.find(r=>r.id===id);
   assert.equal(row.group,'Supplied evaluations');
   assert.deepEqual(row.settings.map(s=>route(s.url).searchParams.get('parameter')),models);
   assert.ok(row.settings.every(s=>route(s.url).hash==='#environments'&&route(s.url).searchParams.get('batch')===id));
  }
 }
});
