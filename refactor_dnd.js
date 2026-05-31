const fs = require('fs');
const file = 'src/app/dashboard/page.tsx';
let code = fs.readFileSync(file, 'utf8');

const mainBlockRegex = /\{\/\* Main Grid Layout \*\/\}(?:.|\n)*?\{\/\* Sezione Incantesimi \*\/\}/g;

const match = code.match(mainBlockRegex);
if (!match) {
  console.log("Could not find the main grid layout.");
  process.exit(1);
}

const originalMainBlock = match[0].replace('{/* Sezione Incantesimi */}', '');

const newMainBlock = `{/* Main Grid Layout */}
      {activeTab === "main" && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className={\`grid gap-6 transition-all duration-500 ease-in-out \${isCombatMode ? 'grid-cols-1 lg:grid-cols-2 max-w-5xl mx-auto' : 'grid-cols-1 lg:grid-cols-3'}\`}>
            
            <DroppableColumn id="col1" items={layout.col1}>
              {layout.col1.map(id => renderWidget(id))}
            </DroppableColumn>

            <DroppableColumn id="col2" items={layout.col2}>
              {layout.col2.map(id => renderWidget(id))}
            </DroppableColumn>

            {(!isCombatMode || layout.col3.length > 0) && (
              <DroppableColumn id="col3" items={layout.col3}>
                {layout.col3.map(id => renderWidget(id))}
              </DroppableColumn>
            )}

          </div>
          <DragOverlay>
            {activeDragId ? <div className="opacity-80 scale-105 pointer-events-none z-[100] relative">{renderWidget(activeDragId, true)}</div> : null}
          </DragOverlay>
        </DndContext>
      )}

`;

const renderWidgetFunc = `
  const renderWidget = (id: string, isOverlay: boolean = false) => {
    const wrap = (content: React.ReactNode) => isOverlay ? content : <SortableWidget id={id} isEditMode={isEditMode} key={id}>{content}</SortableWidget>;

    switch(id) {
      case "stats":
        return wrap(
          <div className="flex gap-4 min-h-[100px]">
             <div className="w-24 flex flex-col gap-4">
               {["FOR", "DES", "COS", "INT", "SAG", "CAR"].map(stat => (
                 <div key={stat} className={\`bg-white/80 rounded-xl p-2 text-center shadow-sm border relative transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/30' : 'border-dnd-blue/20'}\`}>
                   <div className="text-[10px] font-bold text-gray-600 mb-1">{stat}</div>
                   <input 
                     type="text" 
                     className={\`text-3xl font-fantasy font-bold text-gray-800 \${textClass}\`} 
                     value={stats[stat as keyof typeof stats]?.score || "10"}
                     onChange={e => handleScoreChange(stat, e.target.value)}
                     readOnly={!isEditMode} 
                   />
                   <div className={\`absolute -bottom-3 left-1/2 transform -translate-x-1/2 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-md border text-xs font-bold text-gray-600 \${isEditMode ? 'border-dnd-blue' : 'border-gray-300'}\`}>
                     <input 
                       type="text" 
                       className={\`w-full text-center bg-transparent focus:outline-none \${!isEditMode && 'pointer-events-none cursor-default'}\`} 
                       value={stats[stat as keyof typeof stats]?.mod || "+0"}
                       onChange={e => handleModChange(stat, e.target.value)}
                       readOnly={!isEditMode} 
                     />
                   </div>
                 </div>
               ))}
             </div>
             <div className="flex-1 flex flex-col gap-4">
               <div className="bg-white/60 rounded-xl p-3 shadow-sm border border-dnd-blue/20 flex items-center gap-3">
                 <div className={\`w-10 h-8 rounded-full flex items-center justify-center \${isEditMode ? 'border-dnd-blue bg-white' : 'border-gray-400 border'}\`}>
                   <input type="text" className={\`font-bold text-gray-800 \${textClass}\`} defaultValue="" readOnly={!isEditMode} />
                 </div>
                 <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Ispirazione</span>
               </div>
               <div className="bg-white/60 rounded-xl p-3 shadow-sm border border-dnd-blue/20 flex items-center gap-3">
                 <div className={\`w-10 h-8 rounded-full border-2 flex items-center justify-center \${isEditMode ? 'border-dnd-blue bg-white' : 'border-dnd-blue/60'}\`}>
                   <input type="text" className={\`font-bold text-gray-800 \${textClass}\`} defaultValue="+2" readOnly={!isEditMode} />
                 </div>
                 <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Bonus di Competenza</span>
               </div>
               <div className="bg-white/60 rounded-xl p-4 shadow-sm border border-dnd-blue/20">
                 <div className="flex flex-col gap-1.5 mb-2">
                   {["Forza", "Destrezza", "Costituzione", "Intelligenza", "Saggezza", "Carisma"].map(save => (
                     <div key={save} className={\`flex items-center gap-2 text-xs \${!isEditMode && 'opacity-90'}\`}>
                       <input type="checkbox" className={\`rounded-full flex-shrink-0 w-3.5 h-3.5 appearance-none border border-gray-400 checked:bg-dnd-blue checked:border-transparent \${!isEditMode ? 'pointer-events-none' : 'cursor-pointer'}\`} readOnly={!isEditMode} />
                       <input type="text" className={\`w-6 text-center border-b border-gray-400 font-bold bg-transparent focus:outline-none \${isEditMode ? 'focus:border-dnd-blue hover:bg-white/50' : 'pointer-events-none'}\`} defaultValue="+0" readOnly={!isEditMode} />
                       <span className="text-gray-800 whitespace-nowrap">{save}</span>
                     </div>
                   ))}
                 </div>
                 <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center">Tiri Salvezza</h3>
               </div>
               <div className="bg-white/60 rounded-xl p-4 shadow-sm border border-dnd-blue/20 flex-1">
                 <div className="flex flex-col gap-1 mb-2">
                   {[
                     "Acrobazia (Des)", "Addestrare Animali (Sag)", "Arcano (Int)", "Atletica (For)",
                     "Furtività (Des)", "Indagare (Int)", "Inganno (Car)", "Intimidire (Car)",
                     "Intrattenere (Car)", "Intuizione (Sag)", "Medicina (Sag)", "Natura (Int)",
                     "Percezione (Sag)", "Persuasione (Car)", "Rapidità di Mano (Des)",
                     "Religione (Int)", "Sopravvivenza (Sag)", "Storia (Int)"
                   ].map(skill => (
                     <div key={skill} className={\`flex items-center gap-2 text-[11px] \${!isEditMode && 'opacity-90'}\`}>
                       <input type="checkbox" className={\`rounded-full flex-shrink-0 w-3.5 h-3.5 appearance-none border border-gray-400 checked:bg-dnd-blue checked:border-transparent \${!isEditMode ? 'pointer-events-none' : 'cursor-pointer'}\`} readOnly={!isEditMode} />
                       <input type="text" className={\`w-6 text-center border-b border-gray-400 font-bold bg-transparent focus:outline-none \${isEditMode ? 'focus:border-dnd-blue hover:bg-white/50' : 'pointer-events-none'}\`} defaultValue="+0" readOnly={!isEditMode} />
                       <span className="text-gray-800 whitespace-nowrap tracking-tight">{skill}</span>
                     </div>
                   ))}
                 </div>
                 <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center">Abilità</h3>
               </div>
             </div>
          </div>
        );
      case "passive":
        return wrap(
          <div className="bg-white/60 rounded-xl p-3 shadow-sm border border-dnd-blue/20 flex items-center gap-3 w-full min-h-[60px]">
             <div className="w-10 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center">
                <input 
                  type="text" 
                  className={\`font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none \${textClass}\`} 
                  value={passivePerception} 
                  onChange={e => setPassivePerception(e.target.value)}
                  readOnly={!isEditMode} 
                />
             </div>
             <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Saggezza (Percezione) Passiva</span>
          </div>
        );
      case "proficiencies":
        if (isCombatMode) return null;
        return wrap(
          <div className={\`bg-white/60 rounded-xl p-4 shadow-sm border min-h-[150px] flex flex-col \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
             <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="Inserisci qui linguaggi e altre competenze..." readOnly={!isEditMode}></textarea>
             <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Altre Competenze e Linguaggi</h3>
          </div>
        );
      case "combat":
        return wrap(
          <div className="flex gap-2 min-h-[80px]">
             <div className={\`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}\`}>
                <input type="text" className={\`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none \${textClass}\`} defaultValue="10" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Classe Armatura</span>
             </div>
             <div className={\`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}\`}>
                <input type="text" className={\`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none \${textClass}\`} defaultValue="+0" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Iniziativa</span>
             </div>
             <div className={\`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}\`}>
                <input type="text" className={\`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none \${textClass}\`} defaultValue="9m" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Velocità</span>
             </div>
          </div>
        );
      case "hp":
        return wrap(
          <div className={\`rounded-xl border overflow-hidden flex flex-col shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg min-h-[140px] \${isEditMode ? 'bg-white border-dnd-blue ring-1 ring-dnd-blue/30' : 'bg-white/80 border-gray-300'}\`}>
             <div className="bg-gray-100 p-2 border-b border-gray-300 text-xs flex justify-between items-center">
                <span className="text-gray-500 font-bold">Punti Ferita Massimi</span>
                <input type="text" className={\`w-16 text-right font-bold bg-transparent focus:outline-none \${textClass}\`} value={hp?.max || "0"} onChange={e => setHp({...hp, max: e.target.value})} readOnly={!isEditMode} />
             </div>
             <div className="p-4 flex items-center justify-center gap-3">
                <button onClick={() => setHp({...hp, current: String(Math.max(0, parseInt(hp.current || "0") - 1))})} className="w-10 h-10 shrink-0 rounded-full bg-red-100 hover:bg-red-200 text-red-600 font-bold text-2xl flex items-center justify-center shadow-sm transition-colors" title="Subisci Danno">-</button>
                <input type="text" className="w-24 text-5xl font-fantasy font-bold text-gray-800 text-center bg-transparent focus:outline-none focus:border-b-2 focus:border-dnd-blue" value={hp?.current || "0"} onChange={e => setHp({...hp, current: e.target.value})} />
                <button onClick={() => setHp({...hp, current: String(parseInt(hp.current || "0") + 1)})} className="w-10 h-10 shrink-0 rounded-full bg-green-100 hover:bg-green-200 text-green-600 font-bold text-2xl flex items-center justify-center shadow-sm transition-colors" title="Cura">+</button>
             </div>
             <div className="bg-gray-100 p-1 text-center border-t border-gray-300 text-[10px] font-bold text-gray-500 uppercase">Punti Ferita Attuali</div>
          </div>
        );
      case "temp_hp":
        return wrap(
          <div className="bg-white/80 rounded-xl border border-gray-300 overflow-hidden flex flex-col min-h-[80px] shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
             <div className="p-4 flex items-center justify-center flex-1">
                <input type="text" className="w-full text-3xl font-fantasy font-bold text-gray-800 text-center bg-transparent focus:outline-none focus:border-b focus:border-dnd-blue" placeholder="0" value={hp?.temp || ""} onChange={e => setHp({...hp, temp: e.target.value})} />
             </div>
             <div className="bg-gray-100 p-1 text-center border-t border-gray-300 text-[10px] font-bold text-gray-500 uppercase">Punti Ferita Temporanei</div>
          </div>
        );
      case "hitdice":
        return wrap(
          <div className="flex gap-4 min-h-[80px]">
             <div className="flex-1 bg-white/80 rounded-xl border border-gray-300 flex flex-col p-2 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
                <div className="flex justify-between text-[10px] border-b border-gray-200 pb-1">
                   <span className="text-gray-500">Totale</span>
                   <input type="text" className={\`w-10 text-right font-bold bg-transparent focus:outline-none \${textClass}\`} defaultValue="1d10" readOnly={!isEditMode} />
                </div>
                <div className="flex-1 flex items-center justify-center py-2">
                   <input type="text" className={\`text-xl font-bold w-full text-center bg-transparent focus:outline-none \${textClass}\`} defaultValue="1d10" readOnly={!isEditMode} />
                </div>
                <div className="text-[10px] font-bold text-gray-500 uppercase text-center mt-1">Dadi Vita</div>
             </div>
             <div className="flex-1 bg-white/80 rounded-xl border border-gray-300 flex flex-col p-2 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg pointer-events-none opacity-80">
                <div className="text-center text-xs text-gray-400 my-auto">TS Morte</div>
             </div>
          </div>
        );
      case "attacks":
        return wrap(
          <div className={\`rounded-xl p-4 shadow-sm border min-h-[200px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}\`}>
             <table className="w-full text-xs text-left mb-2">
                <thead>
                   <tr className="border-b border-gray-300">
                      <th className="pb-1 font-bold text-gray-500 w-1/2">NOME</th>
                      <th className="pb-1 font-bold text-gray-500 text-center w-1/4">ATK</th>
                      <th className="pb-1 font-bold text-gray-500 text-right w-1/4">DANNO/TIPO</th>
                   </tr>
                </thead>
                <tbody>
                   {(attacks || []).map(atk => (
                     <tr key={atk.id} className="border-b border-gray-200 group/atk">
                        <td className="py-2 flex flex-col justify-center">
                          <div className="flex items-center gap-1">
                            {isEditMode && <button onClick={() => removeAttack(atk.id)} className="text-red-400 hover:text-red-600 font-bold px-1 opacity-0 group-hover/atk:opacity-100 transition-opacity" title="Rimuovi">✕</button>}
                            <button onClick={() => setActiveWeaponNote(atk.id)} className={\`text-gray-400 hover:text-dnd-blue px-1 \${atk.notes && !isEditMode ? 'text-dnd-blue' : ''}\`} title="Apri Note">📝</button>
                            <input type="text" className={\`font-bold text-left w-full bg-transparent focus:outline-none \${!isEditMode && 'pointer-events-none'}\`} placeholder="Es. Spada" value={atk.name} onChange={e => updateAttack(atk.id, 'name', e.target.value)} readOnly={!isEditMode} />
                          </div>
                          {atk.notes && (
                            <div className="text-[9px] text-gray-500 italic pl-7 pr-2 truncate opacity-80 cursor-pointer" onClick={() => setActiveWeaponNote(atk.id)} title={atk.notes}>
                              {atk.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-2"><input type="text" className={\`w-full bg-transparent focus:outline-none text-center \${!isEditMode && 'pointer-events-none'}\`} placeholder="+5" value={atk.bonus} onChange={e => updateAttack(atk.id, 'bonus', e.target.value)} readOnly={!isEditMode} /></td>
                        <td className="py-2"><input type="text" className={\`text-right w-full bg-transparent focus:outline-none \${!isEditMode && 'pointer-events-none'}\`} placeholder="1d8 Tagl" value={atk.damage} onChange={e => updateAttack(atk.id, 'damage', e.target.value)} readOnly={!isEditMode} /></td>
                     </tr>
                   ))}
                </tbody>
             </table>
             {isEditMode && (
                <button onClick={addAttack} className="w-full text-center text-[10px] uppercase font-bold text-dnd-blue bg-dnd-blue/10 hover:bg-dnd-blue/20 rounded-md py-1 mb-2 transition-colors">
                  + Aggiungi Arma / Attacco
                </button>
             )}
             <textarea className={\`w-full h-16 bg-transparent resize-none focus:outline-none text-xs mt-1 \${!isEditMode && 'pointer-events-none'}\`} placeholder="Note sugli attacchi o incantesimi..." readOnly={!isEditMode}></textarea>
             <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2 mb-4">Attacchi & Incantesimi</h3>
          </div>
        );
      case "equipment":
        if (isCombatMode) return null;
        return wrap(
          <div className={\`rounded-xl p-4 shadow-sm border min-h-[200px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}\`}>
             <div className="flex gap-4 h-full">
                <div className="w-[72px] flex flex-col gap-2 justify-between">
                   {[
                     { id: "MR", filter: "sepia(1) hue-rotate(-40deg) saturate(3) brightness(0.7) contrast(1.2)" },
                     { id: "MA", filter: "grayscale(1) brightness(1.2) contrast(1.1)" },
                     { id: "ME", filter: "sepia(0.4) hue-rotate(15deg) saturate(1.2) brightness(1.1)" },
                     { id: "MO", filter: "none" },
                     { id: "MP", filter: "grayscale(1) brightness(1.5) contrast(1.3) drop-shadow(0 0 2px rgba(200,220,255,0.8))" }
                   ].map(coin => (
                     <div key={coin.id} className="flex bg-white/80 border border-gray-200 rounded-lg overflow-hidden h-9 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md relative group/coin">
                       <div className="w-8 shrink-0 flex items-center justify-center bg-gray-50 border-r border-gray-200 relative overflow-hidden">
                          <img 
                            src="/moneta-oro.png" 
                            alt={coin.id} 
                            className="w-7 h-7 absolute drop-shadow-sm" 
                            style={{ filter: coin.filter }} 
                          />
                          <span className="relative z-10 text-[9px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] opacity-90">{coin.id}</span>
                       </div>
                       <input type="text" className={\`w-full text-center font-bold text-xs bg-transparent focus:outline-none z-10 \${!isEditMode && 'pointer-events-none'}\`} placeholder="0" readOnly={!isEditMode} />
                     </div>
                   ))}
                </div>
                <div className="flex-1 flex flex-col">
                   <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="Inserisci qui il tuo equipaggiamento..." readOnly={!isEditMode}></textarea>
                   <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Equipaggiamento</h3>
                </div>
             </div>
          </div>
        );
      case "personality":
        if (isCombatMode) return null;
        return wrap(
          <div className="flex flex-col gap-4">
             <div className={\`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
                <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="I miei tratti..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Tratti Caratteriali</h3>
             </div>
             <div className={\`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
                <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="I miei ideali..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Ideali</h3>
             </div>
             <div className={\`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
                <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="I miei legami..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Legami</h3>
             </div>
             <div className={\`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
                <textarea className={\`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs \${!isEditMode && 'pointer-events-none'}\`} placeholder="I miei difetti..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Difetti</h3>
             </div>
          </div>
        );
      case "features":
        return wrap(
          <div className={\`bg-white/60 rounded-xl p-4 shadow-sm border min-h-[400px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg \${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}\`}>
             <div className="flex-1 flex flex-col gap-2">
                {(features || []).map(feat => (
                  <div key={feat.id} className="border-b border-gray-200 pb-2 group/feat">
                    <div className="flex justify-between items-center">
                       <input type="text" className={\`font-bold text-sm bg-transparent focus:outline-none text-gray-800 \${!isEditMode && 'pointer-events-none'}\`} placeholder="Nome Privilegio" value={feat.name} onChange={e => updateFeature(feat.id, 'name', e.target.value)} readOnly={!isEditMode} />
                       <div className="flex items-center gap-2">
                         {isEditMode && (
                           <select className="text-[9px] uppercase bg-slate-100 text-slate-500 rounded p-1" value={feat.recovery} onChange={e => updateFeature(feat.id, 'recovery', e.target.value as any)}>
                             <option value="none">Passivo</option>
                             <option value="short">R.Breve</option>
                             <option value="long">R.Lungo</option>
                           </select>
                         )}
                         {feat.recovery !== "none" && (
                           <div className="flex items-center gap-1">
                             <input type="number" className="w-6 text-center text-xs font-bold border-b border-gray-400 bg-transparent" value={feat.maxUses || 1} onChange={e => updateFeature(feat.id, 'maxUses', parseInt(e.target.value) || 1)} readOnly={!isEditMode} />
                             <div className="flex gap-0.5">
                               {Array.from({ length: feat.maxUses || 1 }).map((_, i) => (
                                 <button
                                   key={i}
                                   onClick={() => toggleFeatureUse(feat.id, i)}
                                   className={\`w-3 h-3 rounded-sm border border-slate-400 transition-colors shadow-inner \${i < (feat.used || 0) ? 'bg-slate-700' : 'bg-white hover:bg-slate-200'}\`}
                                 />
                               ))}
                             </div>
                           </div>
                         )}
                         {isEditMode && <button onClick={() => removeFeature(feat.id)} className="text-red-400 hover:text-red-600 font-bold px-1 opacity-0 group-hover/feat:opacity-100 transition-opacity">✕</button>}
                       </div>
                    </div>
                    <textarea className={\`w-full text-xs text-gray-600 bg-transparent resize-none focus:outline-none mt-1 \${!isEditMode && 'pointer-events-none'}\`} placeholder="Descrizione del privilegio..." value={feat.desc} onChange={e => updateFeature(feat.id, 'desc', e.target.value)} readOnly={!isEditMode}></textarea>
                  </div>
                ))}
                {isEditMode && (
                  <button onClick={addFeature} className="w-full text-center text-[10px] uppercase font-bold text-dnd-blue bg-dnd-blue/10 hover:bg-dnd-blue/20 rounded-md py-1 mt-1 transition-colors">
                    + Aggiungi Privilegio
                  </button>
                )}
             </div>
             <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-4">Privilegi e Tratti</h3>
          </div>
        );
      default:
        return null;
    }
  };
`;

code = code.replace(originalMainBlock, newMainBlock);

code = code.replace(/  return \(\n    <div className="min-h-screen/, renderWidgetFunc + '\n  return (\n    <div className="min-h-screen');

fs.writeFileSync(file, code);
console.log("Refactoring complete.");
