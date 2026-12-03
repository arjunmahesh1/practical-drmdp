import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {environmentSources} from '../assets/environment-sources.mjs';
import {suppliedEnvironments} from '../assets/results-policy.mjs';

const {entries}=JSON.parse(readFileSync(new URL('../data/environments.json',import.meta.url)));

test('known tasks link to their reference and have a local framework icon',()=>{
  for(const entry of entries){
    const {task,projects}=environmentSources(entry);
    assert.equal(new URL(task).protocol,'https:',entry.id);
    assert.deepEqual(projects.map(p=>p.name),[entry.framework,entry.simulator],entry.id);
    assert.ok(projects[0].icon,entry.id);
    for(const {url,icon} of projects){
      assert.equal(new URL(url).protocol,'https:');
      if(icon)assert.ok(existsSync(new URL('../assets/environment-brands/'+icon,import.meta.url)));
    }
  }
});

test('Isaac Ant and MuJoCo Ant link to different upstream tasks',()=>{
  const source=id=>environmentSources(entries.find(e=>e.id===id));
  assert.match(source('ant').task,/isaac-sim\/IsaacLab\/.*\/direct\/ant\/__init__\.py$/);
  assert.match(source('ant-mujoco').task,/gymnasium\.farama\.org\/environments\/mujoco\/ant\/$/);
  assert.equal(source('ant').projects[0].icon,'nvidia.svg');
});

test('supplied sets do not claim an unreported runtime',()=>{
  for(const entry of suppliedEnvironments){
    assert.deepEqual(environmentSources(entry),{task:undefined,projects:[]});
  }
});
