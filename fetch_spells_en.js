const fs = require('fs');

async function fetchAllSpells() {
  console.log("Fetching spell list from official D&D 5e API...");
  const res = await fetch("https://www.dnd5eapi.co/api/spells");
  const listData = await res.json();
  const spellsList = listData.results;
  console.log(`Found ${spellsList.length} spells. Fetching details...`);

  const results = [];
  const batchSize = 15;
  
  for (let i = 0; i < spellsList.length; i += batchSize) {
    const batch = spellsList.slice(i, i + batchSize);
    console.log(`Fetching batch ${i / batchSize + 1} of ${Math.ceil(spellsList.length / batchSize)}...`);
    
    const batchPromises = batch.map(async (spellItem) => {
      try {
        const detailRes = await fetch(`https://www.dnd5eapi.co${spellItem.url}`);
        const s = await detailRes.json();
        
        return {
          slug: s.index,
          name: s.name,
          name_it: s.name, // Keep English name as fallback
          level: s.level,
          school: s.school ? s.school.name.toLowerCase() : "",
          classes: s.classes ? s.classes.map(c => c.index) : [],
          action_type: s.casting_time || "action",
          concentration: s.concentration || false,
          ritual: s.ritual || false,
          range: s.range || "",
          components: s.components || [],
          material: s.material || null,
          duration: s.duration || "",
          description: s.desc ? s.desc.join("\n") : "",
          description_it: s.desc ? s.desc.join("\n") : "", // English description
          cantrip_upgrade: s.higher_level ? s.higher_level.join("\n") : null,
          higher_level_slot: null,
          saving_throw: s.saving_throw ? s.saving_throw.name : null,
          attack_roll: !!s.attack_type,
          damage: s.damage && s.damage.damage_at_slot_level ? Object.values(s.damage.damage_at_slot_level)[0] : null,
          area_of_effect: s.area_of_effect ? `${s.area_of_effect.type} ${s.area_of_effect.size}` : null
        };
      } catch (err) {
        console.error(`Failed to fetch spell ${spellItem.index}:`, err.message);
        return null;
      }
    });
    
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults.filter(r => r !== null));
    
    // Tiny sleep between batches to be nice to the API
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  fs.writeFileSync('public/spells_en.json', JSON.stringify(results, null, 2));
  console.log(`Successfully generated public/spells_en.json with ${results.length} spells!`);
}

fetchAllSpells().catch(console.error);
