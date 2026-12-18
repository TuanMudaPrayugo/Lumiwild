import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {templatePet} from '../src/ui/templatePet.js';

test('sleeping pets show closed eyes and waking restores the awake expression',()=>{
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(css,/\.is-sleeping \.dorami-blink\{display:none;animation:none\}/);
 assert.match(css,/\.is-sleeping \.sleep-eyes\{display:inline\}/);
 for(const mini of [false,true]){
  const sleeping=templatePet('moss',mini,true);
  const awake=templatePet('moss',mini,false);
  assert.match(sleeping,/class="template-pet (?:mini )?is-sleeping"/);
  assert.match(sleeping,/class="sleep-eyes"/);
  assert.doesNotMatch(awake,/is-sleeping/);
  assert.match(awake,/class="dorami-blink"/);
 }
});
