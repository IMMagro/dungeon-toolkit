"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function DiceRoller({ isAdFree = false }: { isAdFree?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [diceType, setDiceType] = useState<number | null>(null);
  const [modifier, setModifier] = useState<number>(0);
  const [isRolling, setIsRolling] = useState(false);

  const rollDice = (sides: number) => {
    setIsRolling(true);
    setDiceType(sides);
    
    // Piccolo effetto di "suspense" prima del risultato
    setTimeout(() => {
      const roll = Math.floor(Math.random() * sides) + 1;
      setResult(roll);
      setIsRolling(false);
    }, 400);
  };

  return (
    <>
      <div className={`fixed ${isAdFree ? 'bottom-6' : 'bottom-24 md:bottom-6'} right-6 z-50 flex flex-col items-end gap-4`}>
        <AnimatePresence>
          {isOpen && (
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              className="bg-white/95 backdrop-blur-md rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-dnd-blue/30 w-72"
            >
              <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2">
                <h3 className="font-fantasy text-xl text-dnd-blue font-bold">Lancia Dadi</h3>
                <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-red-500 font-bold w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 hover:bg-red-50 transition-colors">✕</button>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-5">
                {[4, 6, 8, 10, 12, 20].map(d => (
                  <button 
                    key={d} 
                    onClick={() => rollDice(d)}
                    className="bg-input-bg hover:bg-dnd-blue hover:text-white transition-all rounded-xl py-2.5 font-bold text-dnd-blue border border-dnd-blue/20 shadow-sm hover:shadow-md transform hover:-translate-y-0.5 active:translate-y-0"
                  >
                    d{d}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between mb-5 bg-gray-50 p-3 rounded-xl border border-gray-200">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Modificatore (+/-):</label>
                <input 
                  type="number" 
                  value={modifier} 
                  onChange={e => setModifier(parseInt(e.target.value) || 0)}
                  className="w-16 bg-white border border-gray-300 rounded-lg text-center font-bold py-1 focus:outline-none focus:ring-2 focus:ring-dnd-blue text-dnd-blue"
                />
              </div>

              <div className={`bg-parchment rounded-2xl p-4 text-center border-2 border-[#ebd25d] shadow-inner relative overflow-hidden transition-all duration-300 ${isRolling ? 'opacity-50' : 'opacity-100'}`}>
                 <div className="text-[10px] text-gray-500 uppercase font-bold mb-1 tracking-widest">Risultato {diceType ? `(d${diceType})` : ''}</div>
                 
                 <div className="text-6xl font-fantasy text-dnd-blue font-bold my-2 drop-shadow-sm">
                   {isRolling ? "..." : (result !== null ? result + modifier : "-")}
                 </div>
                 
                 {result !== null && !isRolling && (
                   <div className="text-[11px] text-gray-500 font-bold bg-white/50 inline-block px-3 py-1 rounded-full border border-[#ebd25d]/50">
                     Dado puro: <span className={result === 20 && diceType === 20 ? 'text-green-600 font-black' : (result === 1 && diceType === 20 ? 'text-red-600 font-black' : 'text-dnd-blue')}> {result} </span> 
                     {modifier !== 0 && ` | Mod: ${modifier > 0 ? '+' : ''}${modifier}`}
                   </div>
                 )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="bg-dnd-blue text-white w-16 h-16 rounded-full shadow-[0_10px_25px_rgba(14,165,233,0.5)] hover:shadow-[0_15px_35px_rgba(14,165,233,0.6)] hover:scale-105 transition-all flex items-center justify-center border-4 border-white group"
        >
          <img src="/dice.png" alt="Dice" className="w-8 h-8 group-hover:rotate-12 transition-transform" />
        </button>
      </div>
    </>
  );
}
