import test from 'node:test';
import assert from 'node:assert';
import { swappedSpells } from '../../geez/spell-swap.js';
import { effectivePC } from '../../geez/effective.js';
import { spellList, spellCast } from '../../geez/spell-model.js';
import { recipeFor } from '../../recipes.js';

const make = (on) => ({ level: 5, class: 'Cleric', stats: { wis: 18 }, combat: { proficiency_bonus: 3 },
  spellcasting: { ability: 'wis', spell_save_dc: 15, spell_attack_bonus: 7, slots: [0, 4], spells: [{ name: 'Cure Wounds', level: 1 }, { name: 'Bless', level: 1 }] },
  feats: { q: { label: 'Queen', mode: 'activated', modifiers: [{ target: 'wis', operation: 'add', value: 2 }],
    spell_swap: { remove: ['cure wounds'], add: [{ name: 'Ray of Sickness', level: 1, custom: true, attack_type: 'ranged', damage: '2d8', damage_type: 'poison' }] } } },
  ...(on ? { activeEffects: { 'feats:q': { remainingMinutes: -1 } } } : {}) });

test('off: the stored list is returned untouched', () => {
  const pc = make(false);
  assert.strictEqual(swappedSpells(pc), pc.spellcasting.spells);
});

test('on: healing is disabled, necromancy appears, the record is not changed', () => {
  const pc = make(true), before = structuredClone(pc), fx = effectivePC(pc);
  assert.deepEqual(fx.spellcasting.spells.map((s) => [s.name, s.prepared !== false]), [['Cure Wounds', false], ['Bless', true], ['Ray of Sickness', true]]);
  assert.deepEqual(spellList(pc).map((s) => s.available), [false, true, true]);
  assert.throws(() => spellCast(pc, '0', 1), /not prepared/);
  assert.equal(spellCast(pc, 'swap_0_0', 1).rolls[0].expression, '1d20+8');
  const recipe = recipeFor(fx, { kind: 'spell', name: 'Ray of Sickness' }, { spells: [] });
  assert.deepEqual(recipe.rolls.map((r) => r.name), ['Spell attack', 'Damage']);
  assert.deepStrictEqual(pc, before);
});
