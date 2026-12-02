// While an effect with spell_swap { remove: [names], add: [spells] } is on, the listed spells are crossed out and the new
// ones appear. A display overlay only: the stored spell list is never rewritten, so ending the effect restores everything.
import { appliedEffects } from './effects-model.js';

const norm = (name) => String(name || '').trim().toLowerCase();
export function swappedSpells(pc) {
  const stored = pc?.spellcasting?.spells;
  const swaps = appliedEffects(pc || {}).filter((effect) => effect.spell_swap);
  if (!swaps.length) return stored;
  const out = Object.fromEntries(Object.entries(stored || {}).filter(([, spell]) => spell && typeof spell === 'object'));
  swaps.forEach((effect, n) => {
    const gone = new Set(Object.values(effect.spell_swap.remove || {}).map(norm));
    for (const [key, spell] of Object.entries(out)) if (gone.has(norm(spell.name))) out[key] = { ...spell, prepared: false, prepared_type: 'disabled', disabled_by: effect.label };
    Object.values(effect.spell_swap.add || {}).forEach((spell, i) => {
      if (!Object.values(out).some((have) => norm(have.name) === norm(spell.name) && !have.disabled_by)) out[`swap_${n}_${i}`] = { ...spell, granted_by: effect.label };
    });
  });
  return out;
}
