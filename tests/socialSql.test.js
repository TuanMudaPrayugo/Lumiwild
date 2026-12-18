import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('friend-code lookups distinguish PL/pgSQL variables from columns',()=>{
 for(const file of ['cards_social.sql','fix_social_code.sql']){
  const sql=readFileSync(new URL('../supabase/'+file,import.meta.url),'utf8');
  assert.match(sql,/v_code text/);
  assert.match(sql,/card_profiles\.code=v_code/);
  assert.equal((sql.match(/cp\.code=upper/g)||[]).length,2);
  assert.doesNotMatch(sql,/where code=upper/);
 }
});
