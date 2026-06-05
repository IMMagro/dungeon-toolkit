"use client";

import { motion } from "framer-motion";
import { useState, useEffect, useRef, useCallback } from "react";
import Cropper from 'react-easy-crop';
import { useRouter } from "next/navigation";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, DragEndEvent, DragOverlay, defaultDropAnimationSideEffects } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import DiceRoller from "../../components/DiceRoller";
import { t, Language } from "../../utils/translations";

function SortableWidget({ id, children, isEditMode, onHide }: { id: string, children: React.ReactNode, isEditMode: boolean, onHide?: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };
  return (
    <div ref={setNodeRef} style={style} className="relative group/widget">
      {isEditMode && (
        <>
          <div {...attributes} {...listeners} className="absolute left-1 lg:-left-3 top-2 w-7 h-10 bg-slate-800 text-white flex items-center justify-center rounded-md opacity-100 lg:opacity-0 lg:group-hover/widget:opacity-100 cursor-grab active:cursor-grabbing shadow-lg z-50 transition-opacity touch-none">
             ☰
          </div>
          {onHide && (
            <button onClick={() => onHide(id)} className="absolute right-1 lg:-right-3 top-2 w-6 h-6 bg-red-500 text-white flex items-center justify-center rounded-full opacity-100 lg:opacity-0 lg:group-hover/widget:opacity-100 cursor-pointer shadow-lg z-50 transition-opacity hover:bg-red-600 text-xs" title="Nascondi">
              ✕
            </button>
          )}
        </>
      )}
      {children}
    </div>
  );
}

import { useDroppable } from '@dnd-kit/core';
function DroppableColumn({ id, items, children }: { id: string, items: string[], children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className="flex flex-col gap-4 w-full h-full min-h-[200px]">
      <SortableContext id={id} items={items} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </div>
  );
}

const calcMod = (score: number) => {
  const mod = Math.floor((score - 10) / 2);
  return mod > 0 ? `+${mod}` : `${mod}`;
};

const pointerSensorOptions = { activationConstraint: { distance: 5 } };
const touchSensorOptions = { activationConstraint: { delay: 250, tolerance: 5 } };
const keyboardSensorOptions = { coordinateGetter: sortableKeyboardCoordinates };

const getInitialSpells = () => {
  const initial: Record<number, {id: string, name: string, prepared: boolean}[]> = {};
  for (let i = 0; i <= 9; i++) {
    initial[i] = Array.from({length: i === 0 ? 3 : 4}).map((_, j) => ({ id: `s-${i}-${j}`, name: "", prepared: false }));
  }
  return initial;
};

export default function Dashboard() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>("en");
  const [compendiumLang, setCompendiumLang] = useState<Language>("en");

  const changeLanguage = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem("dnd_language", newLang);
  };

  const [isEditMode, setIsEditMode] = useState(false);
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(false);
  const [isStatsCollapsed, setIsStatsCollapsed] = useState(false);
  const [isCombatMode, setIsCombatMode] = useState(false);
  const [isCombatMinimized, setIsCombatMinimized] = useState(false);
  const [damageHistory, setDamageHistory] = useState<{round: number, amount: number}[]>([]);
  const [gameDays, setGameDays] = useState(1);
  const [charData, setCharData] = useState({
    nome: "Eroe Sconosciuto",
    razza: "Umano",
    classe: "Guerriero 1",
    nomeGiocatore: "",
    avatar: "",
    background: "",
    allineamento: ""
  });

  const [party, setParty] = useState<{ id: string, name: string, icon: string }[]>([]);
  const [combatTracker, setCombatTracker] = useState<{ active: boolean, round: number, currentTurn: number, entities: {id: string, name: string, init: number, hp: string, maxHp: string, type: "ally" | "enemy" | "player", icon: string}[] }>({
    active: false, round: 1, currentTurn: 0, entities: []
  });
  const [combatHistory, setCombatHistory] = useState<{ round: number, currentTurn: number }[]>([]);

  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cropImage, setCropImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropImage(reader.result as string);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const saveCroppedImage = async () => {
    if (!cropImage || !croppedAreaPixels) return;
    const img = new Image();
    img.src = cropImage;
    await new Promise(resolve => img.onload = resolve);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 256; canvas.height = 256;
    ctx.drawImage(img, croppedAreaPixels.x, croppedAreaPixels.y, croppedAreaPixels.width, croppedAreaPixels.height, 0, 0, 256, 256);
    setCharData(prev => ({ ...prev, avatar: canvas.toDataURL('image/jpeg', 0.9) }));
    setCropImage(null);
  };
  
  const [xp, setXp] = useState(0);

  const xpThresholds = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
  const currentLevel = xpThresholds.filter(t => xp >= t).length || 1;
  const nextThreshold = xpThresholds.find(t => t > xp) || xpThresholds[xpThresholds.length-1];
  const prevThreshold = xpThresholds[currentLevel - 1] || 0;
  const progressPercent = typeof nextThreshold === "number" ? Math.min(100, Math.max(0, ((xp - prevThreshold) / (nextThreshold - prevThreshold)) * 100)) : 100;

  const [activeTab, setActiveTab] = useState<"main" | "spells" | "journal">("main");

  const [spellCompendium, setSpellCompendium] = useState<any[]>([]);
  const [spellSearchQuery, setSpellSearchQuery] = useState("");
  const [selectedCompendiumSpell, setSelectedCompendiumSpell] = useState<any | null>(null);

  useEffect(() => {
    if (activeTab === "spells") {
      const spellsFile = compendiumLang === "it" ? '/spells_it.json' : '/spells_en.json';
      fetch(spellsFile)
        .then(r => r.json())
        .then(data => setSpellCompendium(data))
        .catch(err => console.error("Errore caricamento incantesimi:", err));
    }
  }, [activeTab, compendiumLang]);

  const addCompendiumSpellToKnown = (compendiumSpell: any, prepare: boolean) => {
    const levelStr = compendiumSpell.level === "0" ? "0" : compendiumSpell.level;
    const level = parseInt(levelStr);
    if (isNaN(level) || level < 0 || level > 9) return;
    
    setSpells(prev => {
      const currentLevelSpells = prev[level] || [];
      const emptySlot = currentLevelSpells.find(s => s.name.trim() === "");
      
      let newLevelSpells;
      if (emptySlot) {
        newLevelSpells = currentLevelSpells.map(s => 
          s.id === emptySlot.id ? { ...s, name: compendiumSpell.name_it, prepared: prepare } : s
        );
      } else {
        newLevelSpells = [...currentLevelSpells, { id: Date.now().toString(), name: compendiumSpell.name_it, prepared: prepare }];
      }
      
      return { ...prev, [level]: newLevelSpells };
    });
    
    setSelectedCompendiumSpell(null);
    setSpellSearchQuery("");
  };

  const [lastCalculatedLevel, setLastCalculatedLevel] = useState(1);

  useEffect(() => {
    if (currentLevel !== lastCalculatedLevel) {
       setCharData(prev => {
         // Cerca di estrarre e sostituire il numero alla fine della stringa "Classe Livello"
         const parts = prev.classe.split(" ");
         if (parts.length > 1 && !isNaN(parseInt(parts[parts.length - 1]))) {
            parts[parts.length - 1] = currentLevel.toString();
            return { ...prev, classe: parts.join(" ") };
         } else {
            // Se non trova un numero, appende semplicemente il livello
            return { ...prev, classe: `${prev.classe} ${currentLevel}` };
         }
       });
       setLastCalculatedLevel(currentLevel);
    }
  }, [currentLevel, lastCalculatedLevel]);

  const [stats, setStats] = useState({
    FOR: { score: "10", mod: "+0" },
    DES: { score: "10", mod: "+0" },
    COS: { score: "10", mod: "+0" },
    INT: { score: "10", mod: "+0" },
    SAG: { score: "10", mod: "+0" },
    CAR: { score: "10", mod: "+0" }
  });

  const [passivePerception, setPassivePerception] = useState("10");

  // Array Dinamico: Attacchi
  const [attacks, setAttacks] = useState([
    { id: "a1", name: "", bonus: "", damage: "", notes: "", icon: "spada.png" }
  ]);
  const [activeWeaponNote, setActiveWeaponNote] = useState<string | null>(null);
  
  // HP State
  const [hp, setHp] = useState({ max: "10", current: "10", temp: "0" });
  const [deathSaves, setDeathSaves] = useState({ successes: 0, failures: 0 });

  // Slot Incantesimi (Base automatica + Bonus manuale)
  const [spellSlots, setSpellSlots] = useState<Record<number, { base: number, bonus: number, used: number, recovery: "long" | "short" }>>({
    1: { base: 0, bonus: 0, used: 0, recovery: "long" },
    2: { base: 0, bonus: 0, used: 0, recovery: "long" },
    3: { base: 0, bonus: 0, used: 0, recovery: "long" },
    4: { base: 0, bonus: 0, used: 0, recovery: "long" },
    5: { base: 0, bonus: 0, used: 0, recovery: "long" },
    6: { base: 0, bonus: 0, used: 0, recovery: "long" },
    7: { base: 0, bonus: 0, used: 0, recovery: "long" },
    8: { base: 0, bonus: 0, used: 0, recovery: "long" },
    9: { base: 0, bonus: 0, used: 0, recovery: "long" },
  });

  const fullCasterSlots = [
    [0,0,0,0,0,0,0,0,0], [2,0,0,0,0,0,0,0,0], [3,0,0,0,0,0,0,0,0], [4,2,0,0,0,0,0,0,0], [4,3,0,0,0,0,0,0,0],
    [4,3,2,0,0,0,0,0,0], [4,3,3,0,0,0,0,0,0], [4,3,3,1,0,0,0,0,0], [4,3,3,2,0,0,0,0,0], [4,3,3,3,1,0,0,0,0],
    [4,3,3,3,2,0,0,0,0], [4,3,3,3,2,1,0,0,0], [4,3,3,3,2,1,0,0,0], [4,3,3,3,2,1,1,0,0], [4,3,3,3,2,1,1,0,0],
    [4,3,3,3,2,1,1,1,0], [4,3,3,3,2,1,1,1,0], [4,3,3,3,2,1,1,1,1], [4,3,3,3,3,1,1,1,1], [4,3,3,3,3,2,1,1,1],
    [4,3,3,3,3,2,2,1,1]
  ];

  useEffect(() => {
    const classStr = charData.classe.toLowerCase();
    let type = "none";
    let magicLevel = currentLevel;
    
    const fullMatch = classStr.match(/(mago|chierico|druido|bardo|stregone)(?:\s+(\d+))?/);
    const halfMatch = classStr.match(/(paladino|ranger)(?:\s+(\d+))?/);
    const warlockMatch = classStr.match(/(warlock)(?:\s+(\d+))?/);

    if (fullMatch) { type = "full"; if (fullMatch[2]) magicLevel = parseInt(fullMatch[2]); }
    else if (halfMatch) { type = "half"; if (halfMatch[2]) magicLevel = parseInt(halfMatch[2]); }
    else if (warlockMatch) { type = "warlock"; if (warlockMatch[2]) magicLevel = parseInt(warlockMatch[2]); }

    setSpellSlots(prev => {
      const next = JSON.parse(JSON.stringify(prev)); // Deep copy
      Object.keys(next).forEach(lvl => { next[parseInt(lvl)].base = 0; });

      if (type === "full" || type === "half") {
         const effectiveLevel = type === "full" ? magicLevel : Math.floor(magicLevel / 2);
         if (effectiveLevel > 0 && effectiveLevel <= 20) {
            fullCasterSlots[effectiveLevel].forEach((count, idx) => {
               next[idx + 1].base = count;
               next[idx + 1].recovery = "long";
            });
         }
      } else if (type === "warlock" && magicLevel > 0) {
         let slotLevel = Math.min(5, Math.ceil(magicLevel / 2));
         let count = magicLevel === 1 ? 1 : (magicLevel >= 17 ? 4 : (magicLevel >= 11 ? 3 : 2));
         next[slotLevel].base = count;
         next[slotLevel].recovery = "short";
      }
      return next;
    });
  }, [currentLevel, charData.classe]);

  // Privilegi Tracciabili
  const [features, setFeatures] = useState<{ id: string, name: string, max: number, used: number, recovery: "short"|"long"|"none", desc?: string }[]>([
    { id: "f1", name: "", max: 1, used: 0, recovery: "short", desc: "" }
  ]);
  const addFeature = () => setFeatures([...features, { id: Date.now().toString(), name: "", max: 1, used: 0, recovery: "short", desc: "" }]);
  const removeFeature = (id: string) => setFeatures(features.filter(f => f.id !== id));
  const updateFeature = (id: string, field: string, value: any) => setFeatures(features.map(f => f.id === id ? { ...f, [field]: value } : f));
  const toggleFeatureSlot = (id: string, slotIndex: number) => {
    if (isEditMode) return;
    setFeatures(prev => prev.map(f => {
      if (f.id === id) {
        let newUsed = f.used;
        if (slotIndex < f.used) newUsed -= 1;
        else newUsed += 1;
        return { ...f, used: newUsed };
      }
      return f;
    }));
  };

  const toggleSpellSlot = (level: number, slotIndex: number) => {
    if (isEditMode) return;
    setSpellSlots(prev => {
      const current = prev[level];
      let newUsed = current.used;
      if (slotIndex < current.used) { newUsed -= 1; } 
      else { newUsed += 1; }
      return { ...prev, [level]: { ...current, used: newUsed } };
    });
  };

  const handleShortRest = () => {
    setSpellSlots(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(level => {
        const l = parseInt(level);
        if (next[l].recovery === "short") next[l].used = 0;
      });
      return next;
    });
    setFeatures(prev => prev.map(f => f.recovery === "short" ? { ...f, used: 0 } : f));
    alert(t("short_rest_alert", lang));
  };

  const handleLongRest = () => {
    if (window.confirm(t("long_rest_confirm", lang))) {
      setGameDays(prev => prev + 1);
      setSpellSlots(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(level => { next[parseInt(level)].used = 0; });
        return next;
      });
      setFeatures(prev => prev.map(f => ({ ...f, used: 0 })));
      setHp(prev => ({ ...prev, current: prev.max, temp: "0" }));
    }
  };

  const addAttack = () => setAttacks([...attacks, { id: Date.now().toString(), name: "", bonus: "", damage: "", notes: "", icon: "spada.png" }]);
  const removeAttack = (id: string) => setAttacks(attacks.filter(a => a.id !== id));
  const updateAttack = (id: string, field: string, value: string) => setAttacks(attacks.map(a => a.id === id ? { ...a, [field]: value } : a));

  // Array Dinamico: Incantesimi
  const [spells, setSpells] = useState<Record<number, {id: string, name: string, prepared: boolean}[]>>(getInitialSpells);
  const addSpell = (level: number) => setSpells(prev => ({ ...prev, [level]: [...prev[level], { id: Date.now().toString(), name: "", prepared: false }] }));
  const removeSpell = (level: number, id: string) => setSpells(prev => ({ ...prev, [level]: prev[level].filter(s => s.id !== id) }));
  const updateSpell = (level: number, id: string, field: string, value: any) => setSpells(prev => ({ ...prev, [level]: prev[level].map(s => s.id === id ? { ...s, [field]: value } : s) }));

  const castSpell = (level: number, spellName: string) => {
    if (level === 0) return; // I trucchetti non consumano slot
    const slotData = spellSlots[level];
    if (!slotData) return;
    const totalSlots = slotData.base + slotData.bonus;
    const available = totalSlots - slotData.used;
    
    const alertDiv = document.createElement("div");
    alertDiv.className = "fixed bottom-10 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl font-bold z-50 text-white transition-all transform scale-100";
    
    if (available > 0) {
      setSpellSlots(prev => ({
        ...prev,
        [level]: { ...prev[level], used: prev[level].used + 1 }
      }));
      alertDiv.classList.add("bg-dnd-blue", "animate-bounce");
      alertDiv.innerText = t("cast_alert", lang).replace("{spellName}", spellName).replace("{level}", String(level));
    } else {
      alertDiv.classList.add("bg-red-600", "animate-pulse");
      alertDiv.innerText = t("slots_depleted_alert", lang).replace("{level}", String(level));
      // Vibration effect if supported
      if (navigator.vibrate) navigator.vibrate(200);
    }
    document.body.appendChild(alertDiv);
    setTimeout(() => {
      alertDiv.classList.replace("scale-100", "scale-0");
      setTimeout(() => alertDiv.remove(), 300);
    }, 2500);
  };

  const [journal, setJournal] = useState({
    backstory: "",
    allies: "",
    notes: "",
    treasure: "",
    age: "",
    height: "",
    weight: "",
    eyes: "",
    skin: "",
    hair: ""
  });

  const [inventory, setInventory] = useState<{
    coins: { MR: string, MA: string, ME: string, MO: string, MP: string },
    equipment: string,
    baseCapacity: number,
    upgrades: { id: string, reason: string, amount: number }[],
    grid: Record<number, string>
  }>({
    coins: { MR: "", MA: "", ME: "", MO: "", MP: "" },
    equipment: "",
    baseCapacity: 15,
    upgrades: [],
    grid: {}
  });

  const [showInventorySettings, setShowInventorySettings] = useState(false);
  const totalCapacity = (inventory.baseCapacity || 15) + (inventory.upgrades?.reduce((acc, curr) => acc + curr.amount, 0) || 0);
  const usedSlots = Object.values(inventory.grid || {}).filter(item => typeof item === 'string' && item.trim() !== "").length;

  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeMode, setTradeMode] = useState<"spesa" | "guadagno">("spesa");
  const [tradeAmount, setTradeAmount] = useState<string>("");
  const [tradeCurrency, setTradeCurrency] = useState<"MR" | "MA" | "ME" | "MO" | "MP">("MO");

  const handleTrade = () => {
    const amount = parseInt(tradeAmount);
    if (isNaN(amount) || amount <= 0) return;

    if (tradeMode === "guadagno") {
      setInventory({
        ...inventory,
        coins: {
          ...inventory.coins,
          [tradeCurrency]: ((parseInt(inventory.coins[tradeCurrency]) || 0) + amount).toString()
        }
      });
    } else {
      const currencyToCopper = { "MR": 1, "MA": 10, "ME": 50, "MO": 100, "MP": 1000 };
      const tradeInCopper = amount * currencyToCopper[tradeCurrency];
      
      const currentCopperTotal = 
        (parseInt(inventory.coins.MR) || 0) * 1 +
        (parseInt(inventory.coins.MA) || 0) * 10 +
        (parseInt(inventory.coins.ME) || 0) * 50 +
        (parseInt(inventory.coins.MO) || 0) * 100 +
        (parseInt(inventory.coins.MP) || 0) * 1000;

      if (tradeInCopper > currentCopperTotal) {
        alert(t("insufficient_funds", lang));
        return;
      }

      let remaining = currentCopperTotal - tradeInCopper;
      const newMP = Math.floor(remaining / 1000);
      remaining %= 1000;
      const newMO = Math.floor(remaining / 100);
      remaining %= 100;
      const newME = 0;
      const newMA = Math.floor(remaining / 10);
      remaining %= 10;
      const newMR = remaining;

      setInventory({
        ...inventory,
        coins: {
          MP: newMP > 0 ? newMP.toString() : "",
          MO: newMO > 0 ? newMO.toString() : "",
          ME: "",
          MA: newMA > 0 ? newMA.toString() : "",
          MR: newMR > 0 ? newMR.toString() : ""
        }
      });
    }
    setShowTradeModal(false);
    setTradeAmount("");
  };

  const [layout, setLayout] = useState({
    col1: ["stats", "passive", "proficiencies"],
    col2: ["combat", "hp", "temp_hp", "hitdice", "attacks", "equipment"],
    col3: ["personality", "features"],
    hidden: [] as string[]
  });

  const hideWidget = (id: string) => {
    setLayout(prev => {
      const newLayout = { ...prev, hidden: [...(prev.hidden || [])] };
      for (const col of ['col1', 'col2', 'col3'] as const) {
        if (newLayout[col].includes(id)) {
          newLayout[col] = newLayout[col].filter(x => x !== id);
        }
      }
      if (!newLayout.hidden.includes(id)) {
        newLayout.hidden.push(id);
      }
      return newLayout;
    });
  };

  const restoreWidget = (id: string) => {
    setLayout(prev => {
      const newLayout = { ...prev, hidden: [...(prev.hidden || [])] };
      newLayout.hidden = newLayout.hidden.filter(x => x !== id);
      const cols = ['col1', 'col2', 'col3'] as const;
      let minCol: "col1" | "col2" | "col3" = cols[0];
      for (const col of cols) {
        if (newLayout[col].length < newLayout[minCol].length) minCol = col;
      }
      newLayout[minCol] = [...newLayout[minCol], id];
      return newLayout;
    });
  };

  useEffect(() => {
    const saved = localStorage.getItem("dnd_layout");
    if (saved) {
      let parsed = JSON.parse(saved);
      const allWidgets = ["stats", "passive", "proficiencies", "combat", "hp", "temp_hp", "hitdice", "attacks", "equipment", "personality", "features", "party"];
      const currentWidgets = [...(parsed.col1 || []), ...(parsed.col2 || []), ...(parsed.col3 || []), ...(parsed.hidden || [])];
      const missing = allWidgets.filter(w => !currentWidgets.includes(w));
      if (missing.length > 0) {
        parsed.hidden = [...(parsed.hidden || []), ...missing];
      }
      setLayout(parsed);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("dnd_layout", JSON.stringify(layout));
  }, [layout]);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const pointerSensor = useSensor(PointerSensor, pointerSensorOptions);
  const touchSensor = useSensor(TouchSensor, touchSensorOptions);
  const keyboardSensor = useSensor(KeyboardSensor, keyboardSensorOptions);
  
  const sensors = useSensors(pointerSensor, touchSensor, keyboardSensor);

  const handleDragStart = (event: any) => {
    setActiveDragId(event.active.id);
  };

  const handleDragOver = (event: any) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id;
    const overId = over.id;
    if (activeId === overId) return;

    const activeContainer = Object.keys(layout).find(key => layout[key as keyof typeof layout].includes(activeId));
    const overContainer = Object.keys(layout).find(key => layout[key as keyof typeof layout].includes(overId)) || 
      (Object.keys(layout).includes(overId) ? overId : null);

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setLayout((prev) => {
      const activeItems = prev[activeContainer as keyof typeof prev];
      const overItems = prev[overContainer as keyof typeof prev];
      const activeIndex = activeItems.indexOf(activeId);
      const overIndex = overItems.indexOf(overId);

      let newIndex;
      if (overId in prev) {
        newIndex = overItems.length + 1;
      } else {
        const isBelowOverItem = over && active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height;
        const modifier = isBelowOverItem ? 1 : 0;
        newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length + 1;
      }

      return {
        ...prev,
        [activeContainer]: prev[activeContainer as keyof typeof prev].filter((item) => item !== activeId),
        [overContainer]: [
          ...prev[overContainer as keyof typeof prev].slice(0, newIndex),
          activeItems[activeIndex],
          ...prev[overContainer as keyof typeof prev].slice(newIndex, prev[overContainer as keyof typeof prev].length)
        ]
      };
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;
    
    const activeId = active.id;
    const overId = over.id;

    const activeContainer = Object.keys(layout).find(key => layout[key as keyof typeof layout].includes(activeId as string));
    const overContainer = Object.keys(layout).find(key => layout[key as keyof typeof layout].includes(overId as string));

    if (activeContainer && overContainer && activeContainer === overContainer) {
      const activeIndex = layout[activeContainer as keyof typeof layout].indexOf(activeId as string);
      const overIndex = layout[overContainer as keyof typeof layout].indexOf(overId as string);

      if (activeIndex !== overIndex) {
        setLayout((prev) => ({
          ...prev,
          [activeContainer]: arrayMove(prev[activeContainer as keyof typeof prev], activeIndex, overIndex)
        }));
      }
    }
  };

  const recognitionRef = useRef<any>(null);
  const [listeningField, setListeningField] = useState<string | null>(null);

  const toggleDictation = (fieldId: keyof typeof journal) => {
    if (listeningField === fieldId) {
       recognitionRef.current?.stop();
       setListeningField(null);
       return;
    }
    
    if (listeningField && recognitionRef.current) {
       recognitionRef.current.stop();
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
       alert("Il tuo browser non supporta la dettatura vocale (usa Chrome, Edge o Safari).");
       return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'it-IT';
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      setJournal(prev => ({
         ...prev,
         [fieldId]: (prev[fieldId] ? prev[fieldId] + " " : "") + transcript
      }));
    };

    recognition.onerror = () => setListeningField(null);
    recognition.onend = () => setListeningField(null);

    recognition.start();
    recognitionRef.current = recognition;
    setListeningField(fieldId);
  };

  const [hasLoaded, setHasLoaded] = useState(false);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [profiles, setProfiles] = useState<{id: string, name: string, avatar: string, classLevel: string}[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>("profile1");
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isAdFree, setIsAdFree] = useState(false);
  const [activeTier, setActiveTier] = useState<string | null>(null);

  useEffect(() => {
    // Load premium monetization settings
    const hasAdFree = localStorage.getItem("dnd_ad_free_unlocked") === "true" || localStorage.getItem("dnd_ultimate_pack_unlocked") === "true";
    setIsAdFree(hasAdFree);

    // Load language preference
    const savedLang = localStorage.getItem("dnd_language") as Language;
    if (savedLang) {
      setLang(savedLang);
    } else {
      localStorage.setItem("dnd_language", "en");
    }

    const savedCompLang = localStorage.getItem("dnd_compendium_language") as Language;
    if (savedCompLang) {
      setCompendiumLang(savedCompLang);
    } else {
      localStorage.setItem("dnd_compendium_language", "en");
    }

    // Load profiles index
    const savedProfiles = localStorage.getItem("dnd_profiles_list");
    let loadedProfiles = [];
    if (savedProfiles) {
       loadedProfiles = JSON.parse(savedProfiles);
       setProfiles(loadedProfiles);
    }

    // Determine active profile
    let activeId = localStorage.getItem("dnd_active_profile");
    
    // Migration from old single-save system
    const oldSave = localStorage.getItem("dnd_character_full");
    if (oldSave && loadedProfiles.length === 0) {
       activeId = "profile1";
       localStorage.setItem("dnd_character_profile1", oldSave);
       const p = { id: "profile1", name: "Eroe Migrato", avatar: "", classLevel: "" };
       try {
         const parsed = JSON.parse(oldSave);
         if (parsed.charData) { p.name = parsed.charData.nome; p.avatar = parsed.charData.avatar; p.classLevel = parsed.charData.classe; }
       } catch (e) {}
       loadedProfiles = [p];
       setProfiles(loadedProfiles);
       localStorage.setItem("dnd_profiles_list", JSON.stringify(loadedProfiles));
       localStorage.removeItem("dnd_character_full");
     }

    if (!activeId && loadedProfiles.length > 0) activeId = loadedProfiles[0].id;
    if (!activeId) {
       activeId = "profile1";
       loadedProfiles = [{ id: "profile1", name: "Nuovo Eroe", avatar: "", classLevel: "" }];
       setProfiles(loadedProfiles);
       localStorage.setItem("dnd_profiles_list", JSON.stringify(loadedProfiles));
    }
    
    setActiveProfileId(activeId);
    localStorage.setItem("dnd_active_profile", activeId);

    const saved = localStorage.getItem(`dnd_character_${activeId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.charData) setCharData(parsed.charData);
        if (parsed.hp) setHp(parsed.hp);
        if (parsed.stats) setStats(parsed.stats);
        if (parsed.attacks) setAttacks(parsed.attacks);
        if (parsed.spells) setSpells(parsed.spells);
        if (parsed.features) setFeatures(parsed.features);
        if (parsed.journal) setJournal(parsed.journal);
        if (parsed.inventory) setInventory(parsed.inventory);
        if (parsed.passivePerception) setPassivePerception(parsed.passivePerception);
        if (parsed.xp !== undefined) setXp(parsed.xp);
        if (parsed.party) setParty(parsed.party);
        if (parsed.combatTracker) setCombatTracker(parsed.combatTracker);
        if (parsed.combatHistory) setCombatHistory(parsed.combatHistory);
        if (parsed.deathSaves) setDeathSaves(parsed.deathSaves);
        if (parsed.gameDays) setGameDays(parsed.gameDays);
      } catch (e) {
        console.error("Error parsing saved data", e);
      }
    } else {
      const oldSaved = localStorage.getItem("dnd_character");
      if (oldSaved) {
        const parsed = JSON.parse(oldSaved);
        const newCharData = {
          nome: parsed.nome || "",
          razza: parsed.razza || "",
          classe: parsed.classe ? `${parsed.classe} 1` : "Guerriero 1",
          nomeGiocatore: "",
          avatar: "",
          background: "",
          allineamento: ""
        };
        setCharData(newCharData);
        setHp({ max: "10", current: "10", temp: "" });
        setStats({ FOR: { score: "10", mod: "+0" }, DES: { score: "10", mod: "+0" }, COS: { score: "10", mod: "+0" }, INT: { score: "10", mod: "+0" }, SAG: { score: "10", mod: "+0" }, CAR: { score: "10", mod: "+0" } });
        setAttacks([{ id: "a1", name: "", bonus: "", damage: "", notes: "", icon: "spada.png" }]);
        setSpells(getInitialSpells());
        setFeatures([{ id: "f1", name: "", max: 1, used: 0, recovery: "short" as const, desc: "" }]);
        setJournal({ backstory: "", allies: "", notes: "", treasure: "", age: "", height: "", weight: "", eyes: "", skin: "", hair: "" });
        setInventory({ coins: { MR: "", MA: "", ME: "", MO: "", MP: "" }, equipment: "", baseCapacity: 15, upgrades: [], grid: {} });
        setPassivePerception("10");
        setXp(0);
        setParty([]);
        setCombatTracker({ active: false, round: 1, currentTurn: 0, entities: [] });
        setCombatHistory([]);
        setDeathSaves({ successes: 0, failures: 0 });
        setGameDays(1);
        
        // Inizializza e salva immediatamente il profilo per prevenire che si carichi come vuoto o venga perso
        const initialData = {
          charData: newCharData,
          hp: { max: "10", current: "10", temp: "" },
          stats: { FOR: { score: "10", mod: "+0" }, DES: { score: "10", mod: "+0" }, COS: { score: "10", mod: "+0" }, INT: { score: "10", mod: "+0" }, SAG: { score: "10", mod: "+0" }, CAR: { score: "10", mod: "+0" } },
          attacks: [{ id: "a1", name: "", bonus: "", damage: "", notes: "", icon: "spada.png" }],
          spells: getInitialSpells(),
          features: [{ id: "f1", name: "", max: 1, used: 0, recovery: "short" as const, desc: "" }],
          journal: { backstory: "", allies: "", notes: "", treasure: "", age: "", height: "", weight: "", eyes: "", skin: "", hair: "" },
          inventory: { coins: { MR: "", MA: "", ME: "", MO: "", MP: "" }, equipment: "", baseCapacity: 15, upgrades: [], grid: {} },
          passivePerception: "10",
          xp: 0,
          party: [],
          combatTracker: { active: false, round: 1, currentTurn: 0, entities: [] },
          combatHistory: [],
          deathSaves: { successes: 0, failures: 0 },
          gameDays: 1
        };
        
        localStorage.setItem(`dnd_character_${activeId}`, JSON.stringify(initialData));
        
        // Aggiorna immediatamente la lista dei profili per mostrare il nome reale ed evitare di mostrare "Nuovo Eroe"
        const savedProfs = localStorage.getItem("dnd_profiles_list");
        if (savedProfs) {
          const profs = JSON.parse(savedProfs);
          const idx = profs.findIndex((p: any) => p.id === activeId);
          if (idx >= 0) {
            profs[idx] = { ...profs[idx], name: newCharData.nome || "Senza Nome", classLevel: newCharData.classe || "" };
            localStorage.setItem("dnd_profiles_list", JSON.stringify(profs));
            setProfiles(profs);
          }
        }
      }
    }
    const tutorialSeen = localStorage.getItem("dnd_tutorial_seen");
    if (!tutorialSeen) {
      setShowTutorial(true);
    }
    // Set timeout to avoid immediate save from initial renders
    setTimeout(() => { setHasLoaded(true); }, 200);
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    const timer = setTimeout(() => {
      const dataToSave = { charData, hp, stats, attacks, spells, features, journal, inventory, passivePerception, xp, party, combatTracker, combatHistory, deathSaves, gameDays };
      if (activeProfileId) {
        localStorage.setItem(`dnd_character_${activeProfileId}`, JSON.stringify(dataToSave));
        // Update profile in list
        setProfiles(prev => {
          const newProfs = [...prev];
          const idx = newProfs.findIndex(p => p.id === activeProfileId);
          if (idx >= 0) {
            newProfs[idx] = { ...newProfs[idx], name: charData.nome || "Senza Nome", avatar: charData.avatar || "", classLevel: charData.classe || "" };
            localStorage.setItem("dnd_profiles_list", JSON.stringify(newProfs));
          }
          return newProfs;
        });
      }
    }, 1000);
  }, [charData, hp, stats, attacks, spells, features, journal, inventory, passivePerception, xp, party, combatTracker, combatHistory, deathSaves, gameDays, activeProfileId, hasLoaded]);

  const handlePrint = async () => {
    try {
      if (typeof window !== "undefined" && (window as any).NativePrint && typeof (window as any).NativePrint.print === "function") {
        (window as any).NativePrint.print();
        return;
      }
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) {
        const { Printer } = await import('@capgo/capacitor-printer');
        await Printer.printWebView({ name: charData.nome || "Dungeon Toolkit Sheet" });
      } else {
        window.print();
      }
    } catch (e) {
      console.error("Errore di stampa nativa, utilizzo window.print()", e);
      window.print();
    }
  };

  useEffect(() => {
    let active = true;
    let backListener: any = null;
    
    const setupBackButton = async () => {
      try {
        const { App } = await import('@capacitor/app');
        const listener = await App.addListener('backButton', () => {
          if (showPurchaseModal) {
            setShowPurchaseModal(false);
          } else if (isSidebarOpen) {
            setIsSidebarOpen(false);
          } else if (activeWeaponNote) {
            setActiveWeaponNote(null);
          } else if (cropImage) {
            setCropImage(null);
          } else if (showTradeModal) {
            setShowTradeModal(false);
          } else if (showTutorial) {
            setShowTutorial(false);
            localStorage.setItem("dnd_tutorial_seen", "true");
          } else if (isEditMode) {
            setIsEditMode(false);
          } else if (activeTab !== "main") {
            setActiveTab("main");
          } else {
            // No modals/actions active, exit the app
            App.exitApp();
          }
        });

        if (!active) {
          listener.remove();
        } else {
          backListener = listener;
        }
      } catch (e) {
        console.log("Capacitor App plugin not active on web platform.", e);
      }
    };

    setupBackButton();

    return () => {
      active = false;
      if (backListener) {
        backListener.remove();
      }
    };
  }, [showPurchaseModal, isSidebarOpen, activeWeaponNote, cropImage, showTradeModal, showTutorial, isEditMode, activeTab]);


  const loadProfileData = (id: string) => {
    // Sospende temporaneamente il salvataggio automatico durante il caricamento di stato
    setHasLoaded(false);

    setActiveProfileId(id);
    localStorage.setItem("dnd_active_profile", id);
    const saved = localStorage.getItem(`dnd_character_${id}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setCharData(parsed.charData || { nome: "Eroe Sconosciuto", razza: "Umano", classe: "Guerriero 1", nomeGiocatore: "", avatar: "", background: "", allineamento: "" });
        setHp(parsed.hp || { max: "10", current: "10", temp: "" });
        setStats(parsed.stats || { FOR: { score: "10", mod: "+0" }, DES: { score: "10", mod: "+0" }, COS: { score: "10", mod: "+0" }, INT: { score: "10", mod: "+0" }, SAG: { score: "10", mod: "+0" }, CAR: { score: "10", mod: "+0" } });
        setAttacks(parsed.attacks || [{ id: "a1", name: "", bonus: "", damage: "", notes: "", icon: "/sword.png" }]);
        setSpells(parsed.spells || getInitialSpells());
        setFeatures(parsed.features || [{ id: "f1", name: "", max: 1, used: 0, recovery: "short", desc: "" }]);
        setJournal(parsed.journal || { backstory: "", allies: "", notes: "", treasure: "", age: "", height: "", weight: "", eyes: "", skin: "", hair: "" });
        setInventory(parsed.inventory || { coins: { MR: "0", MA: "0", ME: "0", MO: "0", MP: "0" }, equipment: "", baseCapacity: 15, upgrades: [], grid: {} });
        setPassivePerception(parsed.passivePerception || "10");
        setXp(parsed.xp || 0);
        setParty(parsed.party || []);
        setCombatTracker(parsed.combatTracker || { active: false, round: 1, currentTurn: 0, entities: [] });
        setCombatHistory(parsed.combatHistory || []);
        setDeathSaves(parsed.deathSaves || { successes: 0, failures: 0 });
        setGameDays(parsed.gameDays || 0);
      } catch (e) {
        console.error("Errore nel parsing del profilo", id);
      }
    } else {
      // Dati base per un nuovo profilo
      setCharData({ nome: "Nuovo Eroe", razza: "Umano", classe: "Guerriero 1", nomeGiocatore: "", avatar: "", background: "", allineamento: "" });
      setHp({ max: "10", current: "10", temp: "" });
      setStats({ FOR: { score: "10", mod: "+0" }, DES: { score: "10", mod: "+0" }, COS: { score: "10", mod: "+0" }, INT: { score: "10", mod: "+0" }, SAG: { score: "10", mod: "+0" }, CAR: { score: "10", mod: "+0" } });
      setAttacks([{ id: "a1", name: "", bonus: "", damage: "", notes: "", icon: "/sword.png" }]);
      setSpells(getInitialSpells());
      setFeatures([{ id: "f1", name: "", max: 1, used: 0, recovery: "short", desc: "" }]);
      setJournal({ backstory: "", allies: "", notes: "", treasure: "", age: "", height: "", weight: "", eyes: "", skin: "", hair: "" });
      setInventory({ coins: { MR: "0", MA: "0", ME: "0", MO: "0", MP: "0" }, equipment: "", baseCapacity: 15, upgrades: [], grid: {} });
      setPassivePerception("10");
      setXp(0);
      setParty([]);
      setCombatTracker({ active: false, round: 1, currentTurn: 0, entities: [] });
      setCombatHistory([]);
      setDeathSaves({ successes: 0, failures: 0 });
      setGameDays(0);
    }

    // Riattiva il salvataggio automatico solo dopo che gli stati si sono assestati
    setTimeout(() => {
      setHasLoaded(true);
    }, 200);
  };

  const createNewProfile = () => {
    // Controllo se l'utente ha già creato almeno una scheda e non ha sbloccato la versione Premium o il pacchetto supremo
    const isUltimateUnlocked = localStorage.getItem("dnd_ultimate_pack_unlocked") === "true";
    const purchasedSlots = parseInt(localStorage.getItem("dnd_purchased_slots_count") || "0");
    const totalAllowedSlots = 1 + purchasedSlots;
    const isBlocked = profiles.length >= totalAllowedSlots && !isUltimateUnlocked;
    
    if (isBlocked) {
      setShowPurchaseModal(true);
      return;
    }

    // Sospende immediatamente il salvataggio automatico per evitare race condition durante il cambio rotta
    setHasLoaded(false);
    const newId = "profile_" + Date.now();
    const newProf = { id: newId, name: "Nuovo Eroe", avatar: "", classLevel: "" };
    const newProfiles = [...profiles, newProf];
    setProfiles(newProfiles);
    localStorage.setItem("dnd_profiles_list", JSON.stringify(newProfiles));
    
    // Configura il nuovo profilo come attivo, pulisce i vecchi dati temporanei,
    // e manda l'utente alla schermata iniziale per compilare la nuova scheda
    localStorage.setItem("dnd_active_profile", newId);
    localStorage.removeItem("dnd_character");
    localStorage.removeItem(`dnd_character_${newId}`);
    
    setIsSidebarOpen(false);
    router.push("/config");
  };

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) {
      alert("Non puoi eliminare l'ultima scheda.");
      return;
    }
    const confirmDelete = window.confirm("Sei sicuro di voler eliminare definitivamente questa scheda?");
    if (!confirmDelete) return;

    localStorage.removeItem(`dnd_character_${id}`);
    const newProfiles = profiles.filter(p => p.id !== id);
    setProfiles(newProfiles);
    localStorage.setItem("dnd_profiles_list", JSON.stringify(newProfiles));
    
    if (activeProfileId === id) {
      loadProfileData(newProfiles[0].id);
    }
  };

  const handleScoreChange = (stat: string, value: string) => {
    const num = parseInt(value);
    const newMod = isNaN(num) ? "" : calcMod(num);
    
    setStats(prev => ({ ...prev, [stat]: { score: value, mod: newMod } }));

    if (stat === "SAG") {
       const sagMod = isNaN(num) ? 0 : Math.floor((num - 10) / 2);
       setPassivePerception(String(10 + sagMod));
    }
  };

  const handleModChange = (stat: string, value: string) => {
    setStats(prev => ({
      ...prev,
      [stat]: { ...prev[stat as keyof typeof prev], mod: value }
    }));
  };

  // Classi dinamiche per i campi di testo in base alla modalità edit
  const inputClass = `bg-transparent focus:outline-none w-full ${!isEditMode ? 'pointer-events-none cursor-default' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30'}`;
  const textClass = `bg-transparent focus:outline-none w-full ${!isEditMode ? 'pointer-events-none cursor-default text-center' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30 text-center'}`;

  const applyDamage = (amount: number) => {
    if (amount <= 0 || isNaN(amount)) return;
    setHp(prev => {
      let temp = parseInt(prev.temp || "0");
      let current = parseInt(prev.current?.toString() || "0");
      if (temp > 0) {
        if (temp >= amount) {
          temp -= amount;
          amount = 0;
        } else {
          amount -= temp;
          temp = 0;
        }
      }
      current -= amount;
      if (current < 0) current = 0;
      
      const newHp = { ...prev, temp: temp === 0 ? "" : temp.toString(), current: current.toString() };
      
      // Update combat tracker player HP visually
      setCombatTracker(ct => {
        if (!ct.active) return ct;
        setDamageHistory(history => [...history, { round: ct.round, amount }]);
        return { ...ct, entities: ct.entities.map(e => e.id === "player" ? { ...e, hp: newHp.current } : e) };
      });
      
      return newHp;
    });
    
    // Feedback visuale
    const alertDiv = document.createElement("div");
    alertDiv.className = "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-8xl font-black text-red-600 drop-shadow-[0_0_15px_rgba(220,38,38,0.8)] z-[3000] animate-ping pointer-events-none";
    alertDiv.innerText = `-${amount}`;
    document.body.appendChild(alertDiv);
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    setTimeout(() => alertDiv.remove(), 1000);
  };
  const startCombat = () => {
    const pInit = Math.floor(Math.random() * 20) + 1 + parseInt(calcMod(parseInt(stats.DES.score) || 10) || "0");
    const entities = [
      { id: "player", name: charData.nome || "Tu", init: pInit, hp: hp.current, maxHp: hp.max, type: "player" as const, icon: charData.avatar || "/dragon.png" },
      ...party.map(p => ({
        id: p.id, name: p.name || "Compagno", init: Math.floor(Math.random() * 20) + 1, hp: "-", maxHp: "-", type: "ally" as const, icon: p.icon
      }))
    ];
    setCombatTracker({ active: true, round: 1, currentTurn: 0, entities: entities.sort((a,b) => b.init - a.init) });
    setCombatHistory([]);
  };

  const nextTurn = () => {
    setCombatHistory([...combatHistory, { round: combatTracker.round, currentTurn: combatTracker.currentTurn }]);
    setCombatTracker(prev => {
      let nextRound = prev.round;
      let nextTurn = prev.currentTurn + 1;
      if (nextTurn >= prev.entities.length) {
        nextTurn = 0;
        nextRound++;
      }
      return { ...prev, round: nextRound, currentTurn: nextTurn };
    });
  };

  const prevTurn = () => {
    if (combatHistory.length === 0) return;
    const last = combatHistory[combatHistory.length - 1];
    setCombatHistory(combatHistory.slice(0, -1));
    setCombatTracker(prev => ({ ...prev, round: last.round, currentTurn: last.currentTurn }));
  };

  const addCombatEntity = (type: "enemy" | "ally") => {
    const newEnt = {
      id: Date.now().toString(),
      name: type === "enemy" ? "Nemico" : "Alleato",
      init: Math.floor(Math.random() * 20) + 1,
      hp: "-", maxHp: "-", type: type as any,
      icon: type === "enemy" ? "/nemici.png" : "/elfo.png"
    };
    setCombatTracker(prev => ({
      ...prev,
      entities: [...prev.entities, newEnt].sort((a,b) => b.init - a.init)
    }));
  };

  const removeCombatEntity = (id: string) => {
    setCombatTracker(prev => ({
      ...prev,
      entities: prev.entities.filter(e => e.id !== id)
    }));
  };

  const updateCombatEntity = (id: string, field: string, value: string | number) => {
    setCombatTracker(prev => {
      const newEntities = prev.entities.map(e => e.id === id ? { ...e, [field]: value } : e);
      if (field === "init") {
        newEntities.sort((a,b) => b.init - a.init);
      }
      return { ...prev, entities: newEntities };
    });
  };

  const CombatTrackerUI = () => {
    if (!combatTracker.active) {
      return (
        <div className="bg-slate-800 text-white rounded-xl p-8 mb-6 flex flex-col items-center justify-center gap-4 shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[url('/dragon.png')] bg-center bg-cover mix-blend-overlay animate-pulse"></div>
          <h2 className="text-2xl font-black relative z-10 text-center">Iniziativa non impostata</h2>
          <p className="text-slate-300 text-sm relative z-10 text-center max-w-sm">Aggiungi i tuoi compagni nel widget "Party" (sotto i Tratti), poi avvia il combattimento.</p>
          <button onClick={startCombat} className="relative z-10 bg-red-600 hover:bg-red-500 text-white font-black px-8 py-4 rounded-xl shadow-lg hover:scale-105 transition-all text-lg tracking-widest mt-2 flex items-center gap-2">
            <img src="/sword.png" className="w-6 h-6 filter invert" />
            TIRA INIZIATIVA E INIZIA
          </button>
        </div>
      );
    }
    
    if (isCombatMinimized) {
      return (
        <div className="bg-slate-800 text-white rounded-xl shadow-lg mb-6 p-4 flex items-center justify-between border-l-4 border-red-500 animate-in slide-in-from-top-4 relative z-[200]">
          <div className="flex items-center gap-4">
            <h2 className="font-bold hidden md:block">Combattimento</h2>
            <div className="bg-slate-700 px-3 py-1 rounded-full text-xs font-bold text-slate-300 border border-slate-600">
              Round {combatTracker.round}
            </div>
            {damageHistory.length > 0 && (
              <div className="text-xs text-red-400 font-bold ml-2 hidden sm:block bg-red-900/30 px-2 py-1 rounded">
                Danni round: {damageHistory.filter(d => d.round === combatTracker.round).reduce((a, b) => a + b.amount, 0)}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setIsCombatMinimized(false)} className="bg-slate-600 hover:bg-slate-500 px-4 py-2 rounded font-bold text-[10px] transition-colors uppercase tracking-wider shadow-sm">
              Espandi
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-xl shadow-xl mb-6 flex flex-col border-2 border-red-900/10 overflow-hidden">
        <div className="bg-slate-800 text-white p-4 flex flex-col md:flex-row gap-4 justify-between md:items-center relative">
          <div className="flex gap-4 items-center relative z-10">
            <h2 className="text-xl font-black tracking-wider flex items-center gap-2">
              <img src="/sword.png" className="w-5 h-5 filter invert opacity-80" />
              ROUND {combatTracker.round}
            </h2>
            <button onClick={prevTurn} disabled={combatHistory.length === 0} className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1 transition-all ${combatHistory.length === 0 ? 'border-slate-600 text-slate-500 opacity-50 cursor-not-allowed' : 'border-slate-500 text-slate-300 hover:bg-slate-700 hover:text-white'}`}>
              ⟲ INDIETRO
            </button>
          </div>
          <div className="flex gap-2 relative z-10 flex-wrap">
            <button onClick={() => addCombatEntity("ally")} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded shadow-sm flex items-center gap-1">+ ALLEATO</button>
            <button onClick={() => addCombatEntity("enemy")} className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded shadow-sm flex items-center gap-1">+ NEMICO</button>
            <button onClick={() => setIsCombatMinimized(true)} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-bold px-3 py-1.5 rounded md:ml-4 border border-slate-600 shadow-sm flex items-center gap-1"><span className="text-[10px] mb-0.5">_</span> MINIMIZZA</button>
            <button onClick={() => {setIsCombatMode(false); setIsCombatMinimized(false); setCombatTracker({...combatTracker, active: false})}} className="bg-red-900/40 hover:bg-red-900 text-red-200 text-xs font-bold px-3 py-1.5 rounded border border-red-900/50">TERMINA</button>
          </div>
        </div>
        
        <div className="p-4 flex flex-col gap-2 bg-slate-50">
          {combatTracker.entities.map((entity, idx) => {
            const isTurn = idx === combatTracker.currentTurn;
            return (
              <div key={entity.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${isTurn ? 'border-dnd-blue bg-white shadow-md scale-[1.01]' : 'border-transparent bg-white shadow-sm opacity-80 hover:opacity-100'}`}>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase">INIZ</span>
                  <input type="number" value={entity.init} onChange={e => updateCombatEntity(entity.id, "init", parseInt(e.target.value) || 0)} className="w-10 text-center font-black text-lg bg-slate-100 rounded focus:outline-none focus:ring-2 focus:ring-dnd-blue" />
                </div>
                <img src={entity.icon} className="w-10 h-10 object-cover rounded-full border-2 border-slate-200 bg-slate-100" />
                <div className="flex-1 flex flex-col gap-1">
                  <input type="text" value={entity.name} onChange={e => updateCombatEntity(entity.id, "name", e.target.value)} className={`font-black text-sm focus:outline-none bg-transparent ${isTurn ? 'text-dnd-blue' : 'text-slate-700'}`} />
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                    <span>HP:</span>
                    <input type="text" value={entity.hp} onChange={e => updateCombatEntity(entity.id, "hp", e.target.value)} className="w-8 bg-transparent border-b border-slate-300 focus:outline-none text-center" />
                    <span>/</span>
                    <input type="text" value={entity.maxHp} onChange={e => updateCombatEntity(entity.id, "maxHp", e.target.value)} className="w-8 bg-transparent border-b border-slate-300 focus:outline-none text-center" />
                  </div>
                </div>
                {entity.id !== "player" && (
                  <button onClick={() => removeCombatEntity(entity.id)} className="text-slate-300 hover:text-red-500 font-bold px-2">✕</button>
                )}
              </div>
            )
          })}
        </div>

        <button onClick={nextTurn} className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-lg py-4 border-t border-slate-200 transition-colors flex items-center justify-center gap-2 group">
          PROSSIMO TURNO <span className="group-hover:translate-x-1 transition-transform">→</span>
        </button>
      </div>
    );
  };

  const renderWidget = (id: string, isOverlay: boolean = false) => {
    const wrap = (content: React.ReactNode) => isOverlay ? content : <SortableWidget id={id} isEditMode={isEditMode} key={id} onHide={hideWidget}>{content}</SortableWidget>;

    switch(id) {
      case "stats":
      case "stats":
        if (isStatsCollapsed) {
          return wrap(
            <div className="bg-white/60 rounded-xl p-4 shadow-sm border border-dnd-blue/20 flex flex-col gap-3 transition-all duration-300">
              <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Caratteristiche</span>
                <button 
                  onClick={() => setIsStatsCollapsed(false)}
                  className="text-[10px] font-bold text-dnd-blue hover:text-white bg-slate-100 hover:bg-dnd-blue px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-sm cursor-pointer"
                  title="Espandi Caratteristiche"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  ESPANDI
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {["FOR", "DES", "COS", "INT", "SAG", "CAR"].map(stat => (
                  <div key={stat} className="bg-white/80 rounded-xl p-2 border border-dnd-blue/10 relative">
                    <div className="text-[9px] font-bold text-gray-500 mb-0.5">{stat}</div>
                    <div className="text-xl font-fantasy font-bold text-gray-800">{stats[stat as keyof typeof stats]?.score || "10"}</div>
                    <div className="text-[10px] font-black text-dnd-blue bg-slate-100/80 rounded-md py-0.5 px-1.5 inline-block mt-1 border border-slate-200">{stats[stat as keyof typeof stats]?.mod || "+0"}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        }
        return wrap(
          <div className="flex flex-col gap-4 transition-all duration-300">
             <div className="flex justify-between items-center bg-white/40 p-2 rounded-xl border border-gray-200">
               <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 pl-2">Riquadro Caratteristiche</span>
               <button 
                 onClick={() => setIsStatsCollapsed(true)}
                 className="text-[10px] font-bold text-dnd-blue hover:text-white bg-slate-100 hover:bg-dnd-blue px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-sm cursor-pointer"
                 title="Riduci Caratteristiche"
               >
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                 RIDUCI
               </button>
             </div>
             <div className="flex gap-4 min-h-[100px]">
                <div className="w-24 flex flex-col gap-4">
                  {["FOR", "DES", "COS", "INT", "SAG", "CAR"].map(stat => (
                    <div key={stat} className={`bg-white/80 rounded-xl p-2 text-center shadow-sm border relative transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/30' : 'border-dnd-blue/20'}`}>
                      <div className="text-[10px] font-bold text-gray-600 mb-1">{stat}</div>
                      <input 
                        type="text" 
                        className={`text-3xl font-fantasy font-bold text-gray-800 ${textClass}`} 
                        value={stats[stat as keyof typeof stats]?.score || "10"}
                        onChange={e => handleScoreChange(stat, e.target.value)}
                        readOnly={!isEditMode} 
                      />
                      <div className={`absolute -bottom-3 left-1/2 transform -translate-x-1/2 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-md border text-xs font-bold text-gray-600 ${isEditMode ? 'border-dnd-blue' : 'border-gray-300'}`}>
                        <input 
                          type="text" 
                          className={`w-full text-center bg-transparent focus:outline-none ${!isEditMode && 'pointer-events-none cursor-default'}`} 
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
                    <div className={`w-10 h-8 rounded-full flex items-center justify-center ${isEditMode ? 'border-dnd-blue bg-white' : 'border-gray-400 border'}`}>
                      <input type="text" className={`font-bold text-gray-800 ${textClass}`} defaultValue="" readOnly={!isEditMode} />
                    </div>
                    <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Ispirazione</span>
                  </div>
                  <div className="bg-white/60 rounded-xl p-3 shadow-sm border border-dnd-blue/20 flex items-center gap-3">
                    <div className={`w-10 h-8 rounded-full border-2 flex items-center justify-center ${isEditMode ? 'border-dnd-blue bg-white' : 'border-dnd-blue/60'}`}>
                      <input type="text" className={`font-bold text-gray-800 ${textClass}`} defaultValue="+2" readOnly={!isEditMode} />
                    </div>
                    <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Bonus di Competenza</span>
                  </div>
                  <div className="bg-white/60 rounded-xl p-4 shadow-sm border border-dnd-blue/20">
                    <div className="flex flex-col gap-1.5 mb-2">
                      {["Forza", "Destrezza", "Costituzione", "Intelligenza", "Saggezza", "Carisma"].map(save => (
                        <div key={save} className={`flex items-center gap-2 text-xs ${!isEditMode && 'opacity-90'}`}>
                          <input type="checkbox" className={`rounded-full flex-shrink-0 w-3.5 h-3.5 appearance-none border border-gray-400 checked:bg-dnd-blue checked:border-transparent ${!isEditMode ? 'pointer-events-none' : 'cursor-pointer'}`} readOnly={!isEditMode} />
                          <input type="text" className={`w-6 text-center border-b border-gray-400 font-bold bg-transparent focus:outline-none ${isEditMode ? 'focus:border-dnd-blue hover:bg-white/50' : 'pointer-events-none'}`} defaultValue="+0" readOnly={!isEditMode} />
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
                        <div key={skill} className={`flex items-center gap-2 text-[11px] ${!isEditMode && 'opacity-90'}`}>
                          <input type="checkbox" className={`rounded-full flex-shrink-0 w-3.5 h-3.5 appearance-none border border-gray-400 checked:bg-dnd-blue checked:border-transparent ${!isEditMode ? 'pointer-events-none' : 'cursor-pointer'}`} readOnly={!isEditMode} />
                          <input type="text" className={`w-6 text-center border-b border-gray-400 font-bold bg-transparent focus:outline-none ${isEditMode ? 'focus:border-dnd-blue hover:bg-white/50' : 'pointer-events-none'}`} defaultValue="+0" readOnly={!isEditMode} />
                          <span className="text-gray-800 whitespace-nowrap tracking-tight">{skill}</span>
                        </div>
                      ))}
                    </div>
                    <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center">Abilità</h3>
                  </div>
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
                  className={`font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none ${textClass}`} 
                  value={passivePerception} 
                  onChange={e => setPassivePerception(e.target.value)}
                  readOnly={!isEditMode} 
                />
             </div>
             <span className="text-xs font-bold uppercase text-gray-600 leading-tight">Saggezza (Percezione) Passiva</span>
          </div>
        );
      case "proficiencies":
        if (isCombatMode && !isCombatMinimized) return null;
        return wrap(
          <div className={`bg-white/60 rounded-xl p-4 shadow-sm border min-h-[150px] flex flex-col ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
             <textarea className={`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs ${!isEditMode && 'pointer-events-none'}`} placeholder="Inserisci qui linguaggi e altre competenze..." readOnly={!isEditMode}></textarea>
             <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Altre Competenze e Linguaggi</h3>
          </div>
        );
      case "combat":
        return wrap(
          <div className="flex gap-2 min-h-[80px]">
             <div className={`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}`}>
                <input type="text" className={`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none ${textClass}`} defaultValue="10" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Classe Armatura</span>
             </div>
             <div className={`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}`}>
                <input type="text" className={`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none ${textClass}`} defaultValue="+0" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Iniziativa</span>
             </div>
             <div className={`flex-1 rounded-xl p-3 text-center border flex flex-col items-center justify-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-gray-300'}`}>
                <input type="text" className={`text-3xl font-fantasy font-bold text-gray-800 w-full text-center bg-transparent focus:outline-none ${textClass}`} defaultValue="9m" readOnly={!isEditMode} />
                <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">Velocità</span>
             </div>
          </div>
        );
      case "hp":
        return wrap(
          <div className={`rounded-xl border overflow-hidden flex flex-col shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg min-h-[140px] ${isEditMode ? 'bg-white border-dnd-blue ring-1 ring-dnd-blue/30' : 'bg-white/80 border-gray-300'}`}>
             <div className="bg-gray-100 p-2 border-b border-gray-300 text-xs flex justify-between items-center">
                <span className="text-gray-500 font-bold">Punti Ferita Massimi</span>
                <input type="text" className={`w-16 text-right font-bold bg-transparent focus:outline-none ${textClass}`} value={hp?.max || "0"} onChange={e => setHp({...hp, max: e.target.value})} readOnly={!isEditMode} />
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
                   <input type="text" className={`w-10 text-right font-bold bg-transparent focus:outline-none ${textClass}`} defaultValue="1d10" readOnly={!isEditMode} />
                </div>
                <div className="flex-1 flex items-center justify-center py-2">
                   <input type="text" className={`text-xl font-bold w-full text-center bg-transparent focus:outline-none ${textClass}`} defaultValue="1d10" readOnly={!isEditMode} />
                </div>
                <div className="text-[10px] font-bold text-gray-500 uppercase text-center mt-1">Dadi Vita</div>
             </div>
             <div className={`flex-1 bg-white/80 rounded-xl border border-gray-300 flex flex-col p-2 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'pointer-events-none opacity-50' : ''}`}>
                <div className="text-[10px] font-bold text-gray-500 uppercase text-center mb-1">TS Morte</div>
                <div className="flex flex-col gap-1 my-auto">
                   <div className="flex items-center justify-between px-2">
                     <span className="text-[9px] font-bold text-emerald-600">SUCC.</span>
                     <div className="flex gap-1">
                        {[1, 2, 3].map(i => (
                           <div key={`succ-${i}`} onClick={() => !isEditMode && setDeathSaves(prev => ({...prev, successes: prev.successes === i ? i - 1 : i}))} className={`w-3 h-3 rounded-full border border-emerald-600 cursor-pointer ${deathSaves.successes >= i ? 'bg-emerald-500' : 'bg-transparent'}`}></div>
                        ))}
                     </div>
                   </div>
                   <div className="flex items-center justify-between px-2">
                     <span className="text-[9px] font-bold text-red-600">FALL.</span>
                     <div className="flex gap-1">
                        {[1, 2, 3].map(i => (
                           <div key={`fail-${i}`} onClick={() => !isEditMode && setDeathSaves(prev => ({...prev, failures: prev.failures === i ? i - 1 : i}))} className={`w-3 h-3 rounded-full border border-red-600 cursor-pointer ${deathSaves.failures >= i ? 'bg-red-500' : 'bg-transparent'}`}></div>
                        ))}
                     </div>
                   </div>
                </div>
             </div>
          </div>
        );
      case "attacks":
        return wrap(
          <div className={`rounded-xl p-4 shadow-sm border min-h-[200px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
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
                            {isEditMode && <button onClick={() => removeAttack(atk.id)} className="text-red-400 hover:text-red-600 font-bold px-1 opacity-100 lg:opacity-0 lg:group-hover/atk:opacity-100 transition-opacity" title="Rimuovi">✕</button>}
                            
                            <div className="relative group/icon">
                               <img src={`/${atk.icon || 'spada.png'}`} alt="icon" className="w-5 h-5 object-contain opacity-70" />
                               {isEditMode && (
                                 <div className="absolute left-0 top-full pt-1 hidden group-hover/icon:block z-50">
                                   <div className="bg-white border shadow-lg rounded-md p-1 flex gap-1">
                                     {["spada.png", "arco.png", "scudo.png", "magic.png"].map(ico => (
                                       <img key={ico} src={`/${ico}`} alt={ico} className="w-5 h-5 cursor-pointer hover:scale-110 transition-transform" onClick={() => updateAttack(atk.id, 'icon', ico)} />
                                     ))}
                                   </div>
                                 </div>
                               )}
                            </div>

                            <input type="text" className={`font-bold text-left w-full bg-transparent focus:outline-none ${!isEditMode && 'pointer-events-none'}`} placeholder="Es. Spada" value={atk.name} onChange={e => updateAttack(atk.id, 'name', e.target.value)} readOnly={!isEditMode} />
                          </div>
                          {atk.notes && (
                            <div className="text-[9px] text-gray-500 italic pl-8 pr-2 truncate opacity-80 cursor-pointer" onClick={() => setActiveWeaponNote(atk.id)} title={atk.notes}>
                              {atk.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-2"><input type="text" className={`w-full bg-transparent focus:outline-none text-center ${!isEditMode && 'pointer-events-none'}`} placeholder="+5" value={atk.bonus} onChange={e => updateAttack(atk.id, 'bonus', e.target.value)} readOnly={!isEditMode} /></td>
                        <td className="py-2 flex items-center justify-end"><button onClick={() => setActiveWeaponNote(atk.id)} className={`text-gray-400 hover:text-dnd-blue px-1 ${atk.notes && !isEditMode ? 'text-dnd-blue' : ''}`} title="Apri Note">📝</button><input type="text" className={`text-right w-full bg-transparent focus:outline-none ${!isEditMode && 'pointer-events-none'}`} placeholder="1d8 Tagl" value={atk.damage} onChange={e => updateAttack(atk.id, 'damage', e.target.value)} readOnly={!isEditMode} /></td>
                     </tr>
                   ))}
                   {Object.entries(spells).flatMap(([level, list]) => list.filter(s => s.prepared && s.name.trim() !== "").map(s => ({ ...s, level }))).map(spell => (
                     <tr key={spell.id} className="border-b border-gray-200 opacity-90 cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => castSpell(parseInt(spell.level), spell.name)} title="Clicca per Lanciare (consuma 1 slot)">
                        <td className="py-2 flex flex-col justify-center">
                          <div className="flex items-center gap-1 group/cast">
                            <img src="/magic.png" alt="magic" className="w-5 h-5 object-contain opacity-70 ml-1 group-hover/cast:scale-125 transition-transform" />
                            <span className="font-bold text-left w-full truncate text-dnd-blue group-hover/cast:text-dnd-red transition-colors">{spell.name}</span>
                          </div>
                        </td>
                        <td className="py-2"><input type="text" className="w-full bg-transparent focus:outline-none text-center pointer-events-none" value={`Lvl ${spell.level}`} readOnly /></td>
                        <td className="py-2 flex items-center justify-end"><input type="text" className="text-right w-full bg-transparent focus:outline-none pointer-events-none text-dnd-blue font-bold text-[10px]" value="LANCIA" readOnly /></td>
                     </tr>
                   ))}
                </tbody>
             </table>
             {isEditMode && (
                <button onClick={addAttack} className="w-full text-center text-[10px] uppercase font-bold text-dnd-blue bg-dnd-blue/10 hover:bg-dnd-blue/20 rounded-md py-1 mb-2 transition-colors">
                  + Aggiungi Arma / Attacco
                </button>
             )}
             <textarea className={`w-full h-16 bg-transparent resize-none focus:outline-none text-xs mt-1 ${!isEditMode && 'pointer-events-none'}`} placeholder="Note sugli attacchi o incantesimi..." readOnly={!isEditMode}></textarea>
             <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2 mb-4">Attacchi & Incantesimi</h3>
          </div>
        );
      case "equipment":
        if (isCombatMode && !isCombatMinimized) return null;
        return wrap(
          <div className={`rounded-xl p-4 shadow-sm border min-h-[200px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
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
                       <input type="text" className={`w-full text-center font-bold text-xs bg-transparent focus:outline-none z-10 hover:bg-white/50 transition-colors rounded`} placeholder="0" value={inventory.coins[coin.id as keyof typeof inventory.coins] || ""} onChange={e => setInventory({...inventory, coins: {...inventory.coins, [coin.id]: e.target.value}})} />
                     </div>
                   ))}
                   <button onClick={() => setShowTradeModal(true)} className="mt-auto flex flex-col items-center justify-center bg-slate-100 hover:bg-white border border-slate-300 text-slate-700 rounded-lg py-1 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group/trade" title="Commercia (Apre calcolatore)">
                     <div className="relative w-6 h-6">
                       <img src="/commercio.png" className="w-full h-full object-contain relative z-10 transition-transform group-hover/trade:scale-110" />
                     </div>
                     <span className="text-[7px] font-black mt-0.5 uppercase tracking-wider">Mercato</span>
                   </button>
                </div>
                <div className="flex-1 flex flex-col relative">
                   <div className="flex justify-between items-center mb-1 px-1">
                     <span className="text-[10px] font-bold text-gray-500">SLOT: {usedSlots} / {totalCapacity}</span>
                     {isEditMode && (
                       <button onClick={() => setShowInventorySettings(!showInventorySettings)} className="text-gray-400 hover:text-dnd-blue" title="Gestisci Capacità">⚙️</button>
                     )}
                   </div>
                   
                   {showInventorySettings && isEditMode && (
                     <div className="absolute top-6 right-0 w-64 bg-white border border-slate-300 shadow-xl rounded-lg p-3 z-50 flex flex-col gap-2">
                       <h4 className="text-xs font-bold text-dnd-blue border-b pb-1 flex justify-between items-center">
                         Gestione Capacità
                         <button onClick={() => setShowInventorySettings(false)} className="text-gray-400 hover:text-red-500">✕</button>
                       </h4>
                       <div className="flex justify-between items-center">
                         <span className="text-xs text-slate-600">Capacità Base:</span>
                         <input type="number" className="w-16 border rounded text-right text-xs p-1 focus:outline-none focus:border-dnd-blue" value={inventory.baseCapacity || 15} onChange={e => setInventory({...inventory, baseCapacity: parseInt(e.target.value) || 0})} />
                       </div>
                       <h5 className="text-[10px] font-bold text-slate-500 mt-2">Storico Espansioni</h5>
                       {(inventory.upgrades || []).map(u => (
                         <div key={u.id} className="flex justify-between items-center text-xs bg-slate-50 p-1 rounded">
                           <span className="truncate flex-1">{u.reason}</span>
                           <span className="font-bold text-dnd-blue w-8 text-right">+{u.amount}</span>
                           <button onClick={() => setInventory({...inventory, upgrades: inventory.upgrades.filter(x => x.id !== u.id)})} className="text-red-400 hover:text-red-600 ml-2 font-bold">✕</button>
                         </div>
                       ))}
                       <div className="flex gap-1 mt-1">
                         <input type="text" id="newUpgradeReason" placeholder="Motivo (es. Zaino)" className="flex-1 border rounded text-xs p-1 focus:outline-none focus:border-dnd-blue" />
                         <input type="number" id="newUpgradeAmount" placeholder="+N" className="w-12 border rounded text-xs p-1 text-center focus:outline-none focus:border-dnd-blue" />
                         <button onClick={() => {
                           const rInput = document.getElementById('newUpgradeReason') as HTMLInputElement;
                           const aInput = document.getElementById('newUpgradeAmount') as HTMLInputElement;
                           const r = rInput.value;
                           const a = parseInt(aInput.value);
                           if (r && !isNaN(a)) {
                             setInventory({...inventory, upgrades: [...(inventory.upgrades || []), { id: Date.now().toString(), reason: r, amount: a }]});
                             rInput.value = "";
                             aInput.value = "";
                           }
                         }} className="bg-dnd-blue text-white rounded px-2 text-xs font-bold hover:bg-slate-800 transition-colors">+</button>
                       </div>
                     </div>
                   )}



                   <div className="flex-1 overflow-y-auto pr-1">
                     <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-4 lg:grid-cols-5 gap-1 pb-2">
                       {Array.from({ length: totalCapacity }).map((_, i) => (
                         <div key={i} className={`aspect-square border rounded-md relative flex items-center justify-center p-0.5 transition-colors ${inventory.grid?.[i] ? 'bg-white border-dnd-blue/40 shadow-sm' : 'bg-slate-50/50 border-dashed border-slate-300'}`}>
                           <input type="text" className={`w-full h-full bg-transparent text-center text-[9px] sm:text-[10px] font-bold focus:outline-none rounded ${inventory.grid?.[i] ? 'text-slate-700 hover:bg-slate-50' : 'text-slate-400 hover:bg-slate-100'}`} placeholder="+" value={inventory.grid?.[i] || ""} onChange={e => setInventory({...inventory, grid: {...(inventory.grid || {}), [i]: e.target.value}})} />
                         </div>
                       ))}
                     </div>
                   </div>

                   <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2 pt-2 border-t border-gray-200">Equipaggiamento</h3>
                </div>
             </div>
          </div>
        );
      case "party":
        if (isCombatMode && !isCombatMinimized) return null;
        return wrap(
          <div className="flex flex-col gap-4">
             <div className={`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[100px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mb-2">Il Mio Party</h3>
                <div className="flex-1 flex flex-col gap-2">
                  {party.map(member => (
                    <div key={member.id} className="flex gap-2 items-center bg-slate-50 border border-slate-200 rounded p-1">
                       <img src={member.icon || "/elfo.png"} className="w-8 h-8 object-cover rounded-full bg-white border border-slate-300 shadow-sm" />
                       <input type="text" value={member.name} onChange={e => setParty(party.map(p => p.id === member.id ? {...p, name: e.target.value} : p))} className={`flex-1 bg-transparent text-xs font-bold focus:outline-none ${!isEditMode && 'pointer-events-none'}`} placeholder="Nome Compagno" readOnly={!isEditMode} />
                       {isEditMode && (
                         <select value={member.icon} onChange={e => setParty(party.map(p => p.id === member.id ? {...p, icon: e.target.value} : p))} className="w-24 text-[10px] bg-white border border-slate-300 rounded p-1 outline-none">
                            <optgroup label="Razze">
                              <option value="/umano.png">Umano</option>
                              <option value="/elfo.png">Elfo</option>
                              <option value="/nano.png">Nano</option>
                              <option value="/orco.png">Mezzorco</option>
                              <option value="/dragon.png">Dragonide</option>
                              <option value="/gnomo.png">Gnomo</option>
                              <option value="/halfling.png">Halfling</option>
                              <option value="/tiefling.png">Tiefling</option>
                            </optgroup>
                            <optgroup label="Classi">
                              <option value="/barbaro.png">Barbaro</option>
                              <option value="/bardo.png">Bardo</option>
                              <option value="/chierico.png">Chierico</option>
                              <option value="/druido.png">Druido</option>
                              <option value="/spada.png">Guerriero</option>
                              <option value="/monaco.png">Monaco</option>
                              <option value="/paladino.png">Paladino</option>
                              <option value="/ranger_icon.png">Ranger</option>
                              <option value="/ladro.png">Ladro</option>
                              <option value="/magician.png">Mago</option>
                              <option value="/warlock_icon.png">Warlock</option>
                            </optgroup>
                          </select>
                       )}
                       {isEditMode && <button onClick={() => setParty(party.filter(p => p.id !== member.id))} className="text-red-400 font-bold hover:text-red-600 px-1">✕</button>}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => setParty([...party, { id: Date.now().toString(), name: "", icon: "/elfo.png" }])} className="w-full py-1 mt-1 border-2 border-dashed border-slate-300 rounded text-slate-400 hover:bg-slate-50 hover:text-dnd-blue text-xs font-bold transition-all">+ AGGIUNGI COMPAGNO</button>
                  )}
                  {!isEditMode && party.length === 0 && <p className="text-[10px] text-center text-slate-400 italic">Nessun compagno registrato. Clicca MODIFICA per aggiungerli.</p>}
                </div>
             </div>
          </div>
        );
      case "personality":
        if (isCombatMode && !isCombatMinimized) return null;
        return wrap(
          <div className="flex flex-col gap-4">
             <div className={`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
                <textarea className={`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs ${!isEditMode && 'pointer-events-none'}`} placeholder="I miei tratti..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Tratti Caratteriali</h3>
             </div>
             <div className={`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
                <textarea className={`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs ${!isEditMode && 'pointer-events-none'}`} placeholder="I miei ideali..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Ideali</h3>
             </div>
             <div className={`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
                <textarea className={`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs ${!isEditMode && 'pointer-events-none'}`} placeholder="I miei legami..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Legami</h3>
             </div>
             <div className={`bg-white/60 rounded-xl p-3 shadow-sm border min-h-[80px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
                <textarea className={`w-full flex-1 bg-transparent resize-none focus:outline-none text-xs ${!isEditMode && 'pointer-events-none'}`} placeholder="I miei difetti..." readOnly={!isEditMode}></textarea>
                <h3 className="text-[10px] uppercase font-bold text-gray-400 text-center mt-2">Difetti</h3>
             </div>
          </div>
        );
      case "features":
        return wrap(
          <div className={`bg-white/60 rounded-xl p-4 shadow-sm border min-h-[400px] flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${isEditMode ? 'border-dnd-blue ring-1 ring-dnd-blue/20 bg-white' : 'border-dnd-blue/20'}`}>
             <div className="flex-1 flex flex-col gap-2">
                {(features || []).map(feat => (
                  <div key={feat.id} className="border-b border-gray-200 pb-2 group/feat">
                    <div className="flex justify-between items-center">
                       <input type="text" className={`font-bold text-sm bg-transparent focus:outline-none text-gray-800 ${!isEditMode && 'pointer-events-none'}`} placeholder="Nome Privilegio" value={feat.name} onChange={e => updateFeature(feat.id, 'name', e.target.value)} readOnly={!isEditMode} />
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
                             <input type="number" className="w-6 text-center text-xs font-bold border-b border-gray-400 bg-transparent" value={feat.max || 1} onChange={e => updateFeature(feat.id, 'max', parseInt(e.target.value) || 1)} readOnly={!isEditMode} />
                             <div className="flex gap-0.5">
                               {Array.from({ length: feat.max || 1 }).map((_, i) => (
                                 <button
                                   key={i}
                                   onClick={() => toggleFeatureSlot(feat.id, i)}
                                   className={`w-3 h-3 rounded-sm border border-slate-400 transition-colors shadow-inner ${i < (feat.used || 0) ? 'bg-slate-700' : 'bg-white hover:bg-slate-200'}`}
                                 />
                               ))}
                             </div>
                           </div>
                         )}
                         {isEditMode && <button onClick={() => removeFeature(feat.id)} className="text-red-400 hover:text-red-600 font-bold px-1 opacity-0 group-hover/feat:opacity-100 transition-opacity">✕</button>}
                       </div>
                    </div>
                    <textarea className={`w-full text-xs text-gray-600 bg-transparent resize-none focus:outline-none mt-1 ${!isEditMode && 'pointer-events-none'}`} placeholder="Descrizione del privilegio..." value={feat.desc} onChange={e => updateFeature(feat.id, 'desc', e.target.value)} readOnly={!isEditMode}></textarea>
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-8 relative selection:bg-dnd-blue selection:text-white">
      <div className="screen-only">
        {/* Animated Aurora Background */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.15]">
        <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-blue-500 blur-[120px] mix-blend-multiply animate-[spin_20s_linear_infinite]"></div>
        <div className="absolute top-[20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-rose-400 blur-[120px] mix-blend-multiply animate-[spin_25s_linear_infinite_reverse]"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[60vw] h-[60vw] rounded-full bg-indigo-500 blur-[150px] mix-blend-multiply animate-[spin_30s_linear_infinite]"></div>
      </div>

      <div className="relative z-10 max-w-[1600px] mx-auto">
      {/* Collapsible Premium Header Widget */}
      {isHeaderCollapsed ? (
        <div className="bg-white/70 backdrop-blur-2xl rounded-2xl px-6 py-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 transition-all hover:shadow-[0_12px_35px_rgb(0,0,0,0.05)] relative overflow-hidden">
           {/* Compact Left: Avatar & Name */}
           <div className="flex items-center gap-4 w-full sm:w-auto shrink-0">
              <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-gray-50 to-gray-200 border-2 border-white shadow-md flex items-center justify-center shrink-0 overflow-hidden">
                 {charData.avatar ? (
                    <img src={charData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                 ) : (
                    <img src="/dragon.png" alt="Avatar" className="w-6 h-6 opacity-30 object-contain" />
                 )}
                 <div className="absolute -bottom-1 -right-1 bg-dnd-blue text-white font-fantasy font-bold text-[9px] w-5 h-5 rounded-md border-2 border-white shadow flex items-center justify-center">
                    {currentLevel}
</div>
              </div>
              <div className="min-w-0">
                 <h2 className="font-fantasy font-bold text-lg text-gray-800 leading-tight truncate">{charData.nome || "Nome Eroe"}</h2>
                 <span className="text-[10px] text-dnd-blue font-bold uppercase tracking-widest block truncate">{charData.classe || "Senza Classe"}</span>
              </div>
           </div>

           {/* Compact Right: Essential controls */}
           <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <div className="flex bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 shadow-sm shrink-0 items-center h-8" title={t("game_day", lang)}>
                 <span className="text-[9px] font-bold text-amber-800 uppercase tracking-wider mr-1">{t("day", lang)}</span>
                 <input type="number" className="w-8 bg-transparent font-black text-amber-900 text-xs focus:outline-none text-center pointer-events-none" value={gameDays} readOnly />
              </div>

              <button 
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-lg font-bold text-[10px] tracking-wider uppercase transition-all shadow-sm h-8 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1"
                title={t("export_pdf", lang)}
              >
                <span>🖨️</span>
                <span>PDF</span>
              </button>

              <button 
                onClick={() => setIsEditMode(!isEditMode)} 
                className={`px-3 py-1.5 rounded-lg font-bold text-[10px] tracking-wider uppercase transition-all shadow-sm h-8 ${isEditMode ? 'bg-dnd-blue text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {isEditMode ? (lang === "en" ? "SAVE" : "SALVA") : (lang === "en" ? "EDIT" : "MODIFICA")}
              </button>
              <button 
                onClick={() => setIsCombatMode(!isCombatMode)} 
                className={`px-3 py-1.5 rounded-lg font-bold text-[10px] tracking-wider uppercase transition-all shadow-sm h-8 ${isCombatMode ? 'bg-rose-900 text-white shadow-md' : 'bg-white border border-rose-200 text-rose-800 hover:bg-rose-50'}`}
              >
                {isCombatMode ? (lang === "en" ? "EXIT COMBAT" : "ESCI COMBAT") : (lang === "en" ? "COMBAT" : "COMBAT")}
              </button>
              <button 
                onClick={() => setIsHeaderCollapsed(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shadow-sm border border-slate-200 transition-all hover:scale-105"
                title={lang === "en" ? "Expand Header" : "Espandi Scheda Iniziale"}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </button>
           </div>
        </div>
      ) : (
        <div className="bg-white/70 backdrop-blur-2xl rounded-[2rem] p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex flex-col lg:flex-row gap-6 md:gap-8 justify-between items-center mb-8 transition-all relative overflow-hidden group/header hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] hover:-translate-y-1">
          
          {/* Glow Effects in background */}
          <div className="absolute top-[-50%] left-[-10%] w-[40%] h-[200%] bg-gradient-to-r from-slate-100 to-transparent rotate-12 pointer-events-none opacity-50"></div>

          {/* Left: Avatar & Name */}
          <div className="flex items-center gap-5 md:gap-6 w-full lg:w-1/3 relative z-10 shrink-0">
            {/* Avatar / Level Badge */}
            <div 
              className={`relative w-24 h-24 md:w-28 md:h-28 rounded-[2rem] bg-gradient-to-br from-gray-50 to-gray-200 border-4 border-white shadow-lg flex items-center justify-center shrink-0 overflow-visible transition-transform group-hover/header:scale-105 duration-500 ${isEditMode ? 'cursor-pointer hover:border-dnd-blue/50' : ''}`}
              onClick={() => isEditMode && fileInputRef.current?.click()}
            >
               {charData.avatar ? (
                  <img src={charData.avatar} alt="Avatar" className="w-full h-full object-cover rounded-[1.7rem]" />
               ) : (
                  <img src="/dragon.png" alt="Avatar" className="w-14 h-14 md:w-16 md:h-16 opacity-10 object-contain drop-shadow-md" />
               )}
               
               {isEditMode && (
                  <div className="absolute inset-0 bg-black/40 rounded-[1.7rem] flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity z-10">
                     <span className="text-white text-[10px] font-bold uppercase">Cambia</span>
                  </div>
               )}
               
               <div className="absolute -bottom-3 -right-3 w-10 h-10 md:w-12 md:h-12 bg-dnd-blue text-white font-fantasy font-bold text-xl md:text-2xl rounded-2xl border-4 border-white shadow-md flex items-center justify-center rotate-3 z-20">
                  {currentLevel}
               </div>

               <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
            </div>
            
            <div className="flex-1 min-w-0">
               <div className="flex items-center gap-4 mb-2">
                 <input 
                   type="text" 
                   className={`${
                     charData.nome?.length > 25 
                       ? "text-xl sm:text-2xl md:text-3xl" 
                       : charData.nome?.length > 15 
                       ? "text-2xl sm:text-3xl md:text-4xl" 
                       : "text-3xl sm:text-4xl md:text-5xl"
                   } font-fantasy font-bold text-gray-800 bg-transparent focus:outline-none w-full min-w-0 placeholder-gray-300 transition-colors ${!isEditMode && 'pointer-events-none'} ${isEditMode && 'border-b-2 border-dnd-blue/30 focus:border-dnd-blue hover:bg-gray-50'}`} 
                   value={charData.nome} 
                   onChange={e => setCharData({...charData, nome: e.target.value})} 
                   placeholder={lang === "en" ? "Hero Name" : "Nome Eroe"}
                   readOnly={!isEditMode}
                 />
                 <div className="hidden sm:flex items-center bg-amber-50 border border-amber-200 rounded-lg px-3 py-1 shadow-sm shrink-0" title={lang === "en" ? "Game Days (Advances with Long Rest)" : "Giorni di Gioco (Avanzano col Riposo Lungo)"}>
                    <img src="/dragon.png" className="w-4 h-4 opacity-40 mr-2 grayscale" alt="Time" />
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mr-2">{t("day", lang)}</span>
                    <input type="number" className={`w-10 bg-transparent font-black text-amber-900 text-sm focus:outline-none text-center ${!isEditMode && 'pointer-events-none'}`} value={gameDays} onChange={e => setGameDays(parseInt(e.target.value) || 1)} readOnly={!isEditMode} />
                 </div>
               </div>
               {/* Fallback for mobile */}
               <div className="sm:hidden flex items-center bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 shadow-sm mb-2 w-fit">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mr-2">{t("game_day", lang)}</span>
                  <input type="number" className={`w-8 bg-transparent font-black text-amber-900 text-sm focus:outline-none text-center ${!isEditMode && 'pointer-events-none'}`} value={gameDays} onChange={e => setGameDays(parseInt(e.target.value) || 1)} readOnly={!isEditMode} />
               </div>
               <div className="flex gap-2 mt-1 md:mt-2">
                  <input type="text" className={`text-sm md:text-base font-bold text-dnd-blue uppercase tracking-widest bg-transparent focus:outline-none w-full min-w-0 ${!isEditMode && 'pointer-events-none'} ${isEditMode && 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-blue-50'}`} value={charData.classe} onChange={e => setCharData({...charData, classe: e.target.value})} placeholder={t("class", lang)} readOnly={!isEditMode} />
               </div>
            </div>
          </div>

          {/* Center: Info Grid & XP */}
          <div className="w-full lg:w-1/2 relative z-10 flex flex-col gap-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 text-xs md:text-sm">
               {/* Info Pills */}
               <div className="bg-gray-50/80 rounded-2xl p-2.5 md:p-3 border border-gray-100 shadow-sm flex flex-col transition-colors hover:bg-white min-w-0">
                  <span className="text-[8px] md:text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1 truncate">{t("race", lang)}</span>
                  <input type="text" className={`bg-transparent focus:outline-none w-full font-bold min-w-0 text-center text-xs md:text-sm ${!isEditMode ? 'pointer-events-none cursor-default' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30'}`} value={charData.razza || ""} onChange={e => setCharData({...charData, razza: e.target.value})} placeholder={t("race", lang)} readOnly={!isEditMode} />
               </div>
               <div className="bg-gray-50/80 rounded-2xl p-2.5 md:p-3 border border-gray-100 shadow-sm flex flex-col transition-colors hover:bg-white min-w-0">
                  <span className="text-[8px] md:text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1 truncate">Background</span>
                  <input type="text" className={`bg-transparent focus:outline-none w-full font-bold min-w-0 text-center text-xs md:text-sm ${!isEditMode ? 'pointer-events-none cursor-default' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30'}`} value={charData.background || ""} onChange={e => setCharData({...charData, background: e.target.value})} placeholder="Background" readOnly={!isEditMode} />
               </div>
               <div className="bg-gray-50/80 rounded-2xl p-2.5 md:p-3 border border-gray-100 shadow-sm flex flex-col transition-colors hover:bg-white min-w-0">
                  <span className="text-[8px] md:text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1 truncate">{lang === "en" ? "Alignment" : "Allineamento"}</span>
                  <input type="text" className={`bg-transparent focus:outline-none w-full font-bold min-w-0 text-center text-xs md:text-sm ${!isEditMode ? 'pointer-events-none cursor-default' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30'}`} value={charData.allineamento || ""} onChange={e => setCharData({...charData, allineamento: e.target.value})} placeholder={lang === "en" ? "Alignment" : "Allineamento"} readOnly={!isEditMode} />
               </div>
               <div className="bg-gray-50/80 rounded-2xl p-2.5 md:p-3 border border-gray-100 shadow-sm flex flex-col transition-colors hover:bg-white min-w-0">
                  <span className="text-[8px] md:text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1 truncate">{lang === "en" ? "Player" : "Giocatore"}</span>
                  <input type="text" className={`bg-transparent focus:outline-none w-full font-bold min-w-0 text-center text-xs md:text-sm ${!isEditMode ? 'pointer-events-none cursor-default' : 'border-b border-dnd-blue/30 focus:border-dnd-blue hover:bg-white/30'}`} value={charData.nomeGiocatore || ""} onChange={e => setCharData({...charData, nomeGiocatore: e.target.value})} placeholder={lang === "en" ? "Player" : "Giocatore"} readOnly={!isEditMode} />
               </div>
            </div>

            {/* Premium XP Bar */}
            <div className="bg-white rounded-2xl p-4 shadow-[0_2px_10px_rgb(0,0,0,0.02)] border border-gray-100 relative overflow-hidden">
              <div className="flex justify-between items-end mb-2 relative z-10">
                 <div>
                   <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">{t("experience_points", lang)}</span>
                   <span className="text-sm font-black text-gray-700">{xp} <span className="text-gray-400 font-normal text-xs">/ {nextThreshold} XP</span></span>
                 </div>
                 <span className="text-xs font-bold text-dnd-blue bg-blue-50 px-2 py-1 rounded-lg border border-blue-100">{Math.round(progressPercent)}%</span>
              </div>
              {/* XP progress bar */}
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden relative cursor-pointer shadow-inner" onClick={() => {
                if (!isEditMode) return;
                const newXp = window.prompt(lang === "en" ? `Enter new Experience Points (Current: ${xp})` : `Inserisci nuovi Punti Esperienza (Attuali: ${xp})`, String(xp));
                if (newXp && !isNaN(parseInt(newXp))) setXp(parseInt(newXp));
              }}>
                 <div className="h-full bg-slate-800 rounded-full transition-all duration-1000 relative" style={{ width: `${progressPercent}%` }}>
                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
                 </div>
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-col gap-2 w-full xl:w-auto min-w-[180px] relative z-10">

            <div className="flex gap-2 w-full">
               <button onClick={handleShortRest} className="flex-1 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl font-bold shadow-sm transition-all text-[10px] py-2 flex items-center justify-center gap-1.5 uppercase tracking-widest">
                  <img src="/riposo-breve.png" alt="Riposo Breve" className="w-3.5 h-3.5 opacity-60 grayscale" />
                  {t("short_rest", lang)}
               </button>
               <button onClick={handleLongRest} className="flex-1 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl font-bold shadow-sm transition-all text-[10px] py-2 flex items-center justify-center gap-1.5 uppercase tracking-widest">
                  <img src="/riposo-lungo.png" alt="Riposo Lungo" className="w-3.5 h-3.5 opacity-60 grayscale" />
                  {t("long_rest", lang)}
               </button>
            </div>
            <button 
              onClick={() => setIsEditMode(!isEditMode)}
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold shadow-sm transition-all text-sm tracking-widest whitespace-nowrap uppercase ${isEditMode ? 'bg-dnd-blue text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:shadow-md hover:text-dnd-blue'}`}
            >
              <img src="/edit-mode-icon.png" alt="Edit" className={`w-4 h-4 transition-all ${isEditMode ? 'brightness-0 invert' : 'opacity-60'}`} />
              {isEditMode ? t("save_changes", lang) : t("edit_sheet", lang)}
            </button>
            <button 
              onClick={() => setIsCombatMode(!isCombatMode)}
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold shadow-sm transition-all text-sm tracking-widest whitespace-nowrap uppercase ${isCombatMode ? 'bg-rose-900 text-white shadow-md' : 'bg-white border border-rose-200 text-rose-800 hover:bg-rose-50 hover:shadow-md'}`}
            >
              {!isCombatMode && <img src="/sword.png" alt="Sword" className="w-4 h-4 opacity-70 grayscale" />}
              {isCombatMode ? t("exit_combat", lang) : t("combat", lang)}
            </button>
            
            <button 
              onClick={handlePrint}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold shadow-sm transition-all text-sm tracking-widest whitespace-nowrap uppercase bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:shadow-md hover:text-dnd-blue"
              title={t("export_pdf", lang)}
            >
              <span className="text-base">🖨️</span>
              {t("export_pdf", lang)}
            </button>
            
            {/* COLLAPSE HEADER BUTTON */}
            <button 
              onClick={() => setIsHeaderCollapsed(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold shadow-sm transition-all text-xs tracking-widest whitespace-nowrap uppercase bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200"
              title={lang === "en" ? "Collapse Header" : "Riduci Intestazione"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
              {t("collapse_header", lang)}
            </button>
          </div>
        </div>
      )}

      {/* Tabs Navigazione */}
      <div className="flex flex-wrap justify-center gap-2 md:gap-4 mb-8">
        <button 
          onClick={() => setActiveTab("main")}
          className={`px-6 py-3 flex items-center justify-center gap-2 rounded-2xl font-bold text-xs md:text-sm transition-all shadow-sm ${activeTab === "main" ? "bg-slate-800 text-white shadow-md scale-105" : "bg-white/60 text-slate-500 hover:bg-white hover:text-slate-800 hover:scale-105 backdrop-blur-sm"}`}
        >
          SCHEDA PRINCIPALE
        </button>
        {(isEditMode || Object.values(spellSlots).some(s => s.base + s.bonus > 0)) && (
          <button 
            onClick={() => setActiveTab("spells")}
            className={`px-6 py-3 flex items-center justify-center gap-2 rounded-2xl font-bold text-xs md:text-sm transition-all shadow-sm ${activeTab === "spells" ? "bg-slate-800 text-white shadow-md scale-105" : "bg-white/60 text-slate-500 hover:bg-white hover:text-slate-800 hover:scale-105 backdrop-blur-sm"}`}
          >
            <img src="/magik-icon.png" alt="Incantesimi" className={`w-4 h-4 ${activeTab !== "spells" && 'opacity-60 grayscale'}`} />
            INCANTESIMI
          </button>
        )}
        <button 
          onClick={() => setActiveTab("journal")}
          className={`px-6 py-3 flex items-center justify-center gap-2 rounded-2xl font-bold text-xs md:text-sm transition-all shadow-sm ${activeTab === "journal" ? "bg-slate-800 text-white shadow-md scale-105" : "bg-white/60 text-slate-500 hover:bg-white hover:text-slate-800 hover:scale-105 backdrop-blur-sm"}`}
        >
          <img src="/storia.png" alt="Storia" className={`w-4 h-4 ${activeTab !== "journal" && 'opacity-60 grayscale'}`} />
          DIARIO
        </button>
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
      {/* Main Grid Layout */}
      {activeTab === "main" && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {isCombatMode && <CombatTrackerUI />}
          <div className={`grid gap-6 transition-all duration-500 ease-in-out ${isCombatMode && !isCombatMinimized ? 'grid-cols-1 lg:grid-cols-2 max-w-5xl mx-auto' : 'grid-cols-1 lg:grid-cols-3'}`}>
            
            <DroppableColumn id="col1" items={layout.col1}>
              {layout.col1.map(id => renderWidget(id))}
            </DroppableColumn>

            <DroppableColumn id="col2" items={layout.col2}>
              {layout.col2.map(id => renderWidget(id))}
            </DroppableColumn>

            {(!isCombatMode || isCombatMinimized || layout.col3.length > 0) && (
              <DroppableColumn id="col3" items={layout.col3}>
                {layout.col3.map(id => renderWidget(id))}
              </DroppableColumn>
            )}

            {isEditMode && layout.hidden && layout.hidden.length > 0 && (
              <div className="col-span-1 lg:col-span-3 bg-slate-100 rounded-xl p-4 border border-dashed border-slate-300 flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-500 uppercase">Widget Nascosti:</span>
                {layout.hidden.map(id => (
                  <button key={id} onClick={() => restoreWidget(id)} className="bg-white border border-slate-300 text-slate-600 text-[10px] font-bold px-3 py-1.5 rounded-full hover:bg-dnd-blue hover:text-white hover:border-dnd-blue transition-colors shadow-sm flex items-center gap-1">
                    <span>+</span> {id.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

          </div>
          <DragOverlay>
            {activeDragId ? <div className="opacity-80 scale-105 pointer-events-none z-[100] relative">{renderWidget(activeDragId, true)}</div> : null}
          </DragOverlay>
        </DndContext>
      )}

{/* Sezione Incantesimi */}
      {activeTab === "spells" && (
        <div className="flex flex-col gap-6 max-w-6xl mx-auto">
          {/* Header Incantesimi */}
          <div className={`rounded-xl p-4 shadow-sm border grid grid-cols-1 md:grid-cols-4 gap-4 ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
            <div className="flex flex-col border-b border-gray-300">
               <input type="text" className={`font-bold text-gray-800 text-sm bg-transparent focus:outline-none w-full ${!isEditMode && 'pointer-events-none text-center'}`} placeholder={lang === "en" ? "Spellcasting Class" : "Classe Incantatore"} readOnly={!isEditMode} />
               <label className="text-[10px] text-gray-500 uppercase font-bold text-center">{lang === "en" ? "Spellcasting Class" : "Classe Incantatore"}</label>
            </div>
            <div className="flex flex-col border-b border-gray-300">
               <input type="text" className={`font-bold text-gray-800 text-sm bg-transparent focus:outline-none w-full ${!isEditMode && 'pointer-events-none text-center'}`} placeholder={lang === "en" ? "Spellcasting Ability" : "Caratteristica"} readOnly={!isEditMode} />
               <label className="text-[10px] text-gray-500 uppercase font-bold text-center">{lang === "en" ? "Ability" : "Caratteristica"}</label>
            </div>
            <div className="flex flex-col border-b border-gray-300">
               <input type="text" className={`font-bold text-gray-800 text-sm bg-transparent focus:outline-none w-full text-center ${!isEditMode && 'pointer-events-none'}`} defaultValue="13" readOnly={!isEditMode} />
               <label className="text-[10px] text-gray-500 uppercase font-bold text-center">{lang === "en" ? "Save DC" : "CD Tiro Salvezza"}</label>
            </div>
            <div className="flex flex-col border-b border-gray-300">
               <input type="text" className={`font-bold text-gray-800 text-sm bg-transparent focus:outline-none w-full text-center ${!isEditMode && 'pointer-events-none'}`} defaultValue="+5" readOnly={!isEditMode} />
               <label className="text-[10px] text-gray-500 uppercase font-bold text-center">{lang === "en" ? "Attack Bonus" : "Bonus Attacco"}</label>
            </div>
          </div>

          {/* Motore di Ricerca Compendio */}
          <div className="bg-white/80 rounded-xl p-4 shadow-sm border border-dnd-blue/20">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <img src="/magic.png" alt="magic" className="w-5 h-5 opacity-80" /> {t("spell_compendium_title", lang)}
              </h2>
              {/* Compendium Language Switcher (ITA / ENG) */}
              <div className="flex bg-slate-100 border border-slate-200 rounded-lg p-0.5 shadow-sm items-center h-8 select-none">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-2 border-r border-slate-200">{t("compendium_lang_toggle", lang)}</span>
                <button 
                  onClick={() => {
                    setCompendiumLang("en");
                    localStorage.setItem("dnd_compendium_language", "en");
                  }} 
                  className={`px-3 py-0.5 rounded text-[10px] font-black transition-all ${compendiumLang === "en" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-700"}`}
                >
                  ENG
                </button>
                <button 
                  onClick={() => {
                    setCompendiumLang("it");
                    localStorage.setItem("dnd_compendium_language", "it");
                  }} 
                  className={`px-3 py-0.5 rounded text-[10px] font-black transition-all ${compendiumLang === "it" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-700"}`}
                >
                  ITA
                </button>
              </div>
            </div>
            <div className="relative">
              <input 
                type="text" 
                placeholder={t("spell_search_placeholder", lang)} 
                className="w-full bg-white border border-gray-300 rounded-lg py-2 px-4 text-sm focus:outline-none focus:border-dnd-blue focus:ring-1 focus:ring-dnd-blue"
                value={spellSearchQuery}
                onChange={e => {
                  setSpellSearchQuery(e.target.value);
                  setSelectedCompendiumSpell(null);
                }}
              />
              {spellSearchQuery && !selectedCompendiumSpell && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto z-50">
                  {spellCompendium.filter(s => s.name_it.toLowerCase().includes(spellSearchQuery.toLowerCase())).slice(0, 10).map((s, idx) => (
                    <div 
                      key={idx} 
                      className="p-3 border-b border-gray-100 hover:bg-slate-50 cursor-pointer flex justify-between items-center"
                      onClick={() => setSelectedCompendiumSpell(s)}
                    >
                      <span className="font-bold text-dnd-blue text-sm">{s.name_it}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full">{s.level === "0" ? t("cantrip", lang) : `${t("level_plural", lang).replace("{level}", s.level)}`} - {s.school}</span>
                    </div>
                  ))}
                  {spellCompendium.filter(s => s.name_it.toLowerCase().includes(spellSearchQuery.toLowerCase())).length === 0 && (
                    <div className="p-3 text-gray-500 text-xs text-center">{t("no_spells_found", lang)}</div>
                  )}
                </div>
              )}
            </div>

            {selectedCompendiumSpell && (
              <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-4 relative">
                <button 
                  onClick={() => setSelectedCompendiumSpell(null)} 
                  className="absolute top-2 right-2 text-gray-400 hover:text-red-500 font-bold"
                >✕</button>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-lg font-black text-dnd-blue">{selectedCompendiumSpell.name_it}</h3>
                    <p className="text-xs text-gray-500 italic font-bold">
                      {selectedCompendiumSpell.level === "0" ? t("cantrip", lang) : t("spell_level_label", lang).replace("{level}", selectedCompendiumSpell.level)} - {selectedCompendiumSpell.school}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4 text-xs">
                  <div className="bg-white p-2 rounded border"><span className="font-bold text-gray-700 block">{t("casting_time", lang)}</span>{selectedCompendiumSpell.casting_time}</div>
                  <div className="bg-white p-2 rounded border"><span className="font-bold text-gray-700 block">{t("range_label", lang)}</span>{selectedCompendiumSpell.range}</div>
                  <div className="bg-white p-2 rounded border"><span className="font-bold text-gray-700 block">{t("components_label", lang)}</span>{selectedCompendiumSpell.components}</div>
                  <div className="bg-white p-2 rounded border"><span className="font-bold text-gray-700 block">{t("duration_label", lang)}</span>{selectedCompendiumSpell.duration}</div>
                </div>
                <div className="text-xs text-gray-800 leading-relaxed whitespace-pre-wrap mb-4">
                  {selectedCompendiumSpell.description_it}
                </div>
                <div className="flex gap-2 justify-end border-t border-slate-200 pt-3">
                  <button onClick={() => addCompendiumSpellToKnown(selectedCompendiumSpell, false)} className="px-3 py-1.5 bg-white border border-dnd-blue text-dnd-blue rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors">
                    {t("add_to_known", lang)}
                  </button>
                  <button onClick={() => addCompendiumSpellToKnown(selectedCompendiumSpell, true)} className="px-3 py-1.5 bg-dnd-blue text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors">
                    {t("add_and_prepare", lang)}
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {/* Lista Livelli */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(level => (
                <div key={level} className={`rounded-xl shadow-sm border flex flex-col overflow-hidden ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/80 border-dnd-blue/20'}`}>
                  <div className="bg-gray-100 p-2 border-b border-gray-300 flex justify-between items-center">
                     <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-600">{level === 0 ? t("cantrips_plural", lang) : t("level_plural", lang).replace("{level}", String(level))}</span>
                        {isEditMode && level > 0 && (
                           <select 
                             className="text-[9px] bg-white border border-gray-300 rounded p-0.5 text-gray-500 focus:outline-none"
                             value={spellSlots[level].recovery}
                             onChange={e => setSpellSlots(prev => ({...prev, [level]: {...prev[level], recovery: e.target.value as "long"|"short"}}))}
                           >
                             <option value="long">{t("long_rest", lang)}</option>
                             <option value="short">{t("short_rest", lang)}</option>
                           </select>
                        )}
                     </div>
                     {level > 0 && (
                       <div className="flex items-center gap-1.5">
                         {isEditMode && (
                           <button onClick={() => setSpellSlots(prev => ({...prev, [level]: {...prev[level], bonus: Math.max(-prev[level].base, prev[level].bonus - 1)}}))} className="text-gray-400 hover:text-red-500 px-1 font-bold leading-none">-</button>
                         )}
                         <div className="flex gap-1">
                           {Array.from({ length: spellSlots[level].base + spellSlots[level].bonus }).map((_, idx) => (
                              <motion.button
                                whileHover={{ scale: 1.2 }}
                                whileTap={{ scale: 0.8 }}
                                key={idx}
                                onClick={() => toggleSpellSlot(level, idx)}
                                className={`w-4 h-4 rounded-full border border-slate-400 transition-colors shadow-inner ${idx < spellSlots[level].used ? 'bg-slate-700' : 'bg-white hover:bg-slate-200'}`}
                              />
                           ))}
                         </div>
                         {isEditMode && (
                           <button onClick={() => setSpellSlots(prev => ({...prev, [level]: {...prev[level], bonus: prev[level].bonus + 1}}))} className="text-gray-400 hover:text-green-500 px-1 font-bold leading-none">+</button>
                         )}
                       </div>
                     )}
                  </div>
                  <div className="p-3 flex flex-col gap-1.5 min-h-[150px]">
                    {spells[level].map(spell => (
                      <div key={spell.id} className={`flex items-center gap-2 border-b border-gray-200 pb-1 group/spell ${!isEditMode && spell.prepared && spell.name ? 'cursor-pointer hover:bg-slate-100 transition-colors rounded px-1' : ''}`} onClick={() => { if (!isEditMode && spell.prepared && spell.name) castSpell(level, spell.name); }}>
                        {level > 0 && <input type="checkbox" checked={spell.prepared} onChange={e => updateSpell(level, spell.id, 'prepared', e.target.checked)} className="rounded-full w-3 h-3 border-gray-400 checked:bg-dnd-blue appearance-none border checked:border-transparent cursor-pointer" disabled={!isEditMode} />}
                        <input type="text" className={`w-full bg-transparent focus:outline-none text-xs ${!isEditMode && spell.prepared && spell.name ? 'cursor-pointer text-dnd-blue font-bold group-hover/spell:text-dnd-red transition-colors' : ''}`} placeholder={lang === "en" ? "Spell Name..." : "Nome Incantesimo..."} value={spell.name} onChange={e => updateSpell(level, spell.id, 'name', e.target.value)} readOnly={!isEditMode}/>
                        {!isEditMode && spell.prepared && spell.name && <button className="text-[9px] font-bold text-dnd-blue opacity-50 group-hover/spell:opacity-100 group-hover/spell:text-dnd-red transition-all">{t("cast", lang)}</button>}
                        {isEditMode && <button onClick={() => removeSpell(level, spell.id)} className="text-red-400 hover:text-red-600 font-bold px-1 opacity-100 lg:opacity-0 lg:group-hover/spell:opacity-100 transition-opacity">✕</button>}
                      </div>
                    ))}
                    {isEditMode && (
                      <button onClick={() => addSpell(level)} className="text-center text-[10px] uppercase font-bold text-dnd-blue bg-dnd-blue/10 hover:bg-dnd-blue/20 rounded-md py-1 mt-1 transition-colors">
                        + {lang === "en" ? "Add" : "Aggiungi"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Sezione Diario */}
      {activeTab === "journal" && (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto">
          {/* Aspetto */}
          <div className={`rounded-xl p-4 shadow-sm border grid grid-cols-3 md:grid-cols-6 gap-4 ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
             {[
               { key: "age", label: t("age", lang) },
               { key: "height", label: t("height", lang) },
               { key: "weight", label: t("weight", lang) },
               { key: "eyes", label: t("eyes", lang) },
               { key: "skin", label: t("skin", lang) },
               { key: "hair", label: t("hair", lang) }
             ].map(attr => (
                <div key={attr.key} className="flex flex-col border-b border-gray-300">
                  <input 
                    type="text" 
                    className="font-bold text-gray-800 text-sm bg-transparent focus:outline-none w-full text-center" 
                    placeholder="-" 
                    readOnly={!isEditMode}
                    value={(journal as any)[attr.key] || ""}
                    onChange={e => setJournal({ ...journal, [attr.key]: e.target.value })}
                  />
                  <label className="text-[10px] text-gray-500 uppercase font-bold text-center">{attr.label}</label>
                </div>
             ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`rounded-xl p-4 shadow-sm border flex flex-col min-h-[300px] relative ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
               <textarea className="w-full flex-1 bg-transparent resize-none focus:outline-none text-sm leading-relaxed" placeholder={t("backstory_placeholder", lang)} value={journal.backstory} onChange={e => setJournal({...journal, backstory: e.target.value})} readOnly={!isEditMode}></textarea>
               <div className="flex justify-between items-center mt-2 border-t border-gray-300 pt-2">
                 <h3 className="text-[10px] uppercase font-bold text-gray-400">{t("backstory_title", lang)}</h3>
                 {isEditMode && (
                   <button onClick={() => toggleDictation('backstory')} className={`p-2 rounded-full transition-colors ${listeningField === 'backstory' ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title="Dettatura Vocale"><img src="/microfono.png" alt="Mic" className={`w-4 h-4 ${listeningField ? 'opacity-100' : 'opacity-60 grayscale'}`} /></button>
                 )}
               </div>
            </div>
            
            <div className={`rounded-xl p-4 shadow-sm border flex flex-col min-h-[300px] relative ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
               <textarea className="w-full flex-1 bg-transparent resize-none focus:outline-none text-sm leading-relaxed" placeholder={t("allies_placeholder", lang)} value={journal.allies} onChange={e => setJournal({...journal, allies: e.target.value})} readOnly={!isEditMode}></textarea>
               <div className="flex justify-between items-center mt-2 border-t border-gray-300 pt-2">
                 <h3 className="text-[10px] uppercase font-bold text-gray-400">{t("allies_title", lang)}</h3>
                 {isEditMode && (
                   <button onClick={() => toggleDictation('allies')} className={`p-2 rounded-full transition-colors ${listeningField === 'allies' ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title="Dettatura Vocale"><img src="/microfono.png" alt="Mic" className={`w-4 h-4 ${listeningField ? 'opacity-100' : 'opacity-60 grayscale'}`} /></button>
                 )}
               </div>
            </div>
            
            <div className={`rounded-xl p-4 shadow-sm border flex flex-col min-h-[250px] relative ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
               <textarea className="w-full flex-1 bg-transparent resize-none focus:outline-none text-sm leading-relaxed" placeholder={t("journal_notes_placeholder", lang)} value={journal.notes} onChange={e => setJournal({...journal, notes: e.target.value})} readOnly={!isEditMode}></textarea>
               <div className="flex justify-between items-center mt-2 border-t border-gray-300 pt-2">
                 <h3 className="text-[10px] uppercase font-bold text-gray-400">{t("notes_title", lang)}</h3>
                 {isEditMode && (
                   <button onClick={() => toggleDictation('notes')} className={`p-2 rounded-full transition-colors ${listeningField === 'notes' ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title="Dettatura Vocale"><img src="/microfono.png" alt="Mic" className={`w-4 h-4 ${listeningField ? 'opacity-100' : 'opacity-60 grayscale'}`} /></button>
                 )}
               </div>
            </div>
            
            <div className={`rounded-xl p-4 shadow-sm border flex flex-col min-h-[250px] relative ${isEditMode ? 'bg-white border-dnd-blue' : 'bg-white/60 border-dnd-blue/20'}`}>
               <textarea className="w-full flex-1 bg-transparent resize-none focus:outline-none text-sm leading-relaxed" placeholder={t("treasure_placeholder", lang)} value={journal.treasure} onChange={e => setJournal({...journal, treasure: e.target.value})} readOnly={!isEditMode}></textarea>
               <div className="flex justify-between items-center mt-2 border-t border-gray-300 pt-2">
                 <h3 className="text-[10px] uppercase font-bold text-gray-400">{t("treasure_title", lang)}</h3>
                 {isEditMode && (
                   <button onClick={() => toggleDictation('treasure')} className={`p-2 rounded-full transition-colors ${listeningField === 'treasure' ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title="Dettatura Vocale"><img src="/microfono.png" alt="Mic" className={`w-4 h-4 ${listeningField ? 'opacity-100' : 'opacity-60 grayscale'}`} /></button>
                 )}
               </div>
            </div>
          </div>
        </div>
      )}
      </motion.div>
      </div>
      
      {/* Banner Pubblicitario Sponsorizzato a tema Fantasy/D&D */}
      {!isAdFree && (
        <div className="fixed bottom-0 left-0 right-0 h-16 bg-slate-900/90 backdrop-blur-md border-t border-amber-500/20 z-[1000] flex items-center justify-between px-6 shadow-[0_-10px_30px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-3 overflow-hidden mr-4">
            <span className="bg-amber-500/10 border border-amber-500/30 text-amber-500 font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded shadow-sm flex-shrink-0 animate-pulse">
              Ad
            </span>
            <p className="text-slate-300 text-xs md:text-sm font-sans font-medium truncate">
              {t("ad_banner_placeholder", lang)}
            </p>
          </div>
          <button 
            onClick={() => {
              setActiveTier("adfree");
              setShowPurchaseModal(true);
            }}
            className="bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-[#0f172a] font-fantasy font-bold text-[10px] md:text-xs px-4 py-2 rounded-xl shadow-lg shadow-amber-600/20 hover:scale-105 active:scale-95 transition-all flex-shrink-0 uppercase tracking-wider border border-amber-400/20 whitespace-nowrap"
          >
            {t("remove_ads_title", lang)}
          </button>
        </div>
      )}
      
      <DiceRoller isAdFree={isAdFree} />

      {isCombatMode && (
        <div className={`fixed ${isAdFree ? 'bottom-28' : 'bottom-48'} right-6 z-50 flex flex-col items-end gap-2 group/dmg`}>
          {damageHistory.length > 0 && (
             <div className="bg-white rounded-lg shadow-xl border border-red-200 p-2 text-xs w-48 opacity-0 pointer-events-none group-hover/dmg:opacity-100 group-hover/dmg:pointer-events-auto transition-opacity absolute bottom-[110%] right-0 animate-in slide-in-from-bottom-2">
                <div className="font-bold text-red-600 mb-1 border-b border-red-100 pb-1">Storico Danni</div>
                <div className="max-h-32 overflow-y-auto flex flex-col gap-1 pr-1">
                   {damageHistory.slice().reverse().map((d, i) => (
                     <div key={i} className="flex justify-between items-center bg-red-50 px-2 py-1 rounded">
                        <span className="text-gray-500 text-[10px]">Round {d.round}</span>
                        <span className="font-bold text-red-600">-{d.amount}</span>
                     </div>
                   ))}
                </div>
                <button onClick={(e) => { e.stopPropagation(); setDamageHistory([]); }} className="w-full text-center text-[9px] text-gray-400 hover:text-red-500 mt-2 uppercase font-bold transition-colors">Pulisci Storico</button>
             </div>
          )}
          <button 
            onClick={() => {
              const dmg = window.prompt("Quanti danni hai subito?");
              if (dmg) applyDamage(parseInt(dmg));
            }}
            className="w-14 h-14 bg-red-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:bg-red-700 hover:scale-110 transition-all border-4 border-red-900 relative"
            title="Subisci Danno"
          >
            {damageHistory.length > 0 && (
               <span className="absolute -top-2 -right-2 bg-black text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-md border border-red-500">
                  {damageHistory.length}
               </span>
            )}
            <img src="/danno.png" className="w-8 h-8 object-contain hover:scale-125 transition-transform drop-shadow-[0_0_3px_rgba(0,0,0,0.8)]" alt="Danno" />
          </button>
        </div>
      )}

      {/* Modal Note Arma */}
      {activeWeaponNote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
           <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl border-2 border-dnd-blue relative">
              <button onClick={() => setActiveWeaponNote(null)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 font-bold text-xl">✕</button>
              <h3 className="font-bold text-dnd-blue mb-2 uppercase text-sm tracking-wider">Note: {attacks.find(a => a.id === activeWeaponNote)?.name || "Arma"}</h3>
              <textarea 
                className={`w-full h-40 bg-gray-50 border border-gray-200 rounded-xl p-3 focus:outline-none focus:border-dnd-blue focus:ring-1 focus:ring-dnd-blue resize-none text-sm leading-relaxed shadow-inner ${!isEditMode && 'pointer-events-none bg-white'}`}
                value={attacks.find(a => a.id === activeWeaponNote)?.notes || ""}
                onChange={e => updateAttack(activeWeaponNote, 'notes', e.target.value)}
                placeholder="Aggiungi proprietà (Accurata, Pesante), danni extra (Fuoco, Veleno), o effetti magici..."
                readOnly={!isEditMode}
              />
              <button onClick={() => setActiveWeaponNote(null)} className="w-full mt-4 bg-dnd-blue text-white font-bold py-2.5 rounded-xl shadow-md hover:bg-blue-800 transition-colors uppercase text-xs">
                 Chiudi
              </button>
           </div>
        </div>
      )}

      {/* Modal Cropper Immagine */}
      {cropImage && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-[100] p-4">
           <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl relative flex flex-col gap-4">
              <h3 className="font-bold text-slate-800 text-center uppercase tracking-widest text-sm">Ritaglia Immagine</h3>
              <div className="relative w-full h-64 bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 shadow-inner">
                <Cropper
                  image={cropImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                  cropShape="round"
                  showGrid={false}
                />
              </div>
              <div className="flex flex-col gap-1 mt-2">
                 <label className="text-[10px] uppercase font-bold text-slate-500 text-center tracking-widest">Zoom</label>
                 <input 
                   type="range" 
                   value={zoom} 
                   min={1} 
                   max={3} 
                   step={0.01} 
                   aria-labelledby="Zoom" 
                   onChange={(e) => setZoom(Number(e.target.value))} 
                   className="w-full accent-slate-800"
                 />
              </div>
              <div className="flex gap-3 mt-4">
                 <button onClick={() => setCropImage(null)} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors uppercase text-xs tracking-widest">Annulla</button>
                 <button onClick={saveCroppedImage} className="flex-1 py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 transition-colors shadow-lg uppercase text-xs tracking-widest">Salva Foto</button>
              </div>
           </div>
        </div>
      )}

      {showTradeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4 relative">
            <button onClick={() => setShowTradeModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold">✕</button>
            <h2 className="text-xl font-black text-slate-800 text-center flex items-center justify-center gap-2">
               <img src="/commercio.png" alt="trade" className="w-8 h-8 object-contain relative z-10" />
               Commercio
            </h2>
            
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setTradeMode("spesa")} 
                className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${tradeMode === "spesa" ? "bg-red-500 text-white shadow-md scale-105" : "text-slate-500 hover:bg-slate-200"}`}>
                SPESA
              </button>
              <button 
                onClick={() => setTradeMode("guadagno")} 
                className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${tradeMode === "guadagno" ? "bg-green-500 text-white shadow-md scale-105" : "text-slate-500 hover:bg-slate-200"}`}>
                GUADAGNO
              </button>
            </div>

            <div className="flex gap-2">
              <input 
                type="number" 
                placeholder="Quantità" 
                className="flex-1 border-2 border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 focus:outline-none focus:border-dnd-blue" 
                value={tradeAmount} 
                onChange={e => setTradeAmount(e.target.value)} 
              />
              <select 
                className="w-24 border-2 border-slate-200 rounded-xl px-2 py-3 font-bold text-slate-700 focus:outline-none focus:border-dnd-blue bg-white"
                value={tradeCurrency}
                onChange={e => setTradeCurrency(e.target.value as any)}
              >
                <option value="MR">Rame</option>
                <option value="MA">Argento</option>
                <option value="ME">Elettro</option>
                <option value="MO">Oro</option>
                <option value="MP">Platino</option>
              </select>
            </div>

            <button 
              onClick={handleTrade}
              className={`w-full py-3 rounded-xl font-black text-white text-lg transition-all hover:scale-105 shadow-md ${tradeMode === "spesa" ? "bg-red-500 hover:bg-red-600 shadow-red-500/30" : "bg-green-500 hover:bg-green-600 shadow-green-500/30"}`}
            >
              CONFERMA {tradeMode === "spesa" ? "PAGAMENTO" : "INCASSO"}
            </button>

            {tradeMode === "spesa" && <p className="text-[10px] text-slate-500 text-center leading-tight">Nota: il sistema ottimizzerà in automatico il tuo borsello ricalcolando il resto in Oro e Platino, svuotando le monete inutili!</p>}
          </div>
        </div>
      )}

      {showTutorial && (
        <div className="fixed inset-0 z-[2000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="bg-slate-800 text-white p-6 relative">
              <h2 className="text-2xl font-black">
                {t(`tut_title_${tutorialStep}`, lang)}
              </h2>
              <div className="absolute right-4 top-4 text-xs font-bold text-slate-400 bg-slate-700 px-2 py-1 rounded-full">
                {tutorialStep + 1} / 5
              </div>
            </div>
            <div className="p-6 min-h-[120px] flex items-center text-slate-600 font-medium leading-relaxed text-sm">
              {t(`tut_desc_${tutorialStep}`, lang)}
            </div>
            <div className="bg-slate-50 p-4 flex justify-between items-center border-t border-slate-100">
              <button onClick={() => { setShowTutorial(false); localStorage.setItem("dnd_tutorial_seen", "true"); }} className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider">{t("tut_skip", lang)}</button>
              {tutorialStep < 4 ? (
                <button onClick={() => setTutorialStep(s => s + 1)} className="bg-dnd-blue hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg shadow-sm hover:shadow-md transition-all text-sm">{t("tut_next", lang)}</button>
              ) : (
                <button onClick={() => { setShowTutorial(false); localStorage.setItem("dnd_tutorial_seen", "true"); }} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-6 rounded-lg shadow-sm hover:shadow-md transition-all text-sm">{t("tut_finish", lang)}</button>
              )}
            </div>
          </div>
        </div>
      )}

      {showPurchaseModal && (
        <div className="fixed inset-0 z-[3000] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-gradient-to-br from-amber-50 to-orange-100 rounded-3xl border-2 border-amber-500/30 shadow-[0_20px_50px_rgba(245,158,11,0.3)] max-w-4xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-300 relative text-slate-800 my-8">
            
            {/* Top decorative header */}
            <div className="bg-gradient-to-r from-amber-800 to-amber-700 text-amber-100 px-6 py-6 text-center relative border-b border-amber-900/20">
              <button 
                onClick={() => { if (!isUnlocking) setShowPurchaseModal(false); }} 
                className="absolute top-4 right-4 text-amber-200/70 hover:text-amber-100 font-bold bg-amber-900/30 hover:bg-amber-900/50 w-8 h-8 rounded-full flex items-center justify-center transition-colors text-sm"
              >
                ✕
              </button>
              <div className="mx-auto w-12 h-12 bg-amber-500/10 border-2 border-amber-500 rounded-full flex items-center justify-center mb-2 shadow-inner">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-400 animate-pulse"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              </div>
              <h2 className="text-2xl md:text-3xl font-fantasy font-bold uppercase tracking-wider drop-shadow-md">
                {t("unlock_sheets_title", lang)}
              </h2>
              <p className="text-xs text-amber-200/80 font-medium max-w-lg mx-auto mt-1 leading-relaxed">
                {t("unlock_sheets_desc", lang)}
              </p>
            </div>
            
            <div className="p-6 md:p-8 flex flex-col gap-6">
              
              {/* Three premium options grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Tier 1: Extra Character Slot */}
                <div className="bg-white/80 rounded-2xl p-5 border border-amber-500/10 flex flex-col justify-between shadow-md relative hover:shadow-xl hover:-translate-y-1 transition-all">
                  <div>
                    <h3 className="text-lg font-fantasy font-bold text-amber-800 uppercase tracking-wide mb-1">
                      {lang === "en" ? "+1 Character Slot" : "+1 Slot Scheda"}
                    </h3>
                    <p className="text-xs text-slate-500 font-semibold mb-4 leading-relaxed">
                      {lang === "en" ? "Unlock an additional character sheet slot to create a new hero. Unlocked slot-by-slot." : "Sblocca uno slot aggiuntivo per creare un nuovo eroe. Acquistabile singolarmente ogni volta."}
                    </p>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                      <span className="text-amber-500 font-black">✔</span>
                      <span>{lang === "en" ? "+1 Extra character slot" : "+1 Slot scheda extra"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                      <span className="text-amber-500 font-black">✔</span>
                      <span>{lang === "en" ? "Keep existing ads" : "Mantieni pubblicità attiva"}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <div className="text-2xl font-fantasy font-black text-slate-800 text-center mb-3">€1.99</div>
                    <button 
                      onClick={async () => {
                        if (isUnlocking) return;
                        setIsUnlocking(true);
                        setActiveTier("slots");
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        
                        // Increment purchased slots count by 1
                        const purchased = parseInt(localStorage.getItem("dnd_purchased_slots_count") || "0");
                        localStorage.setItem("dnd_purchased_slots_count", (purchased + 1).toString());
                        
                        if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
                        setIsUnlocking(false);
                        setShowPurchaseModal(false);
                        alert(lang === "en" ? "Additional character slot unlocked successfully!" : "Slot scheda aggiuntivo sbloccato con successo!");
                        createNewProfile();
                      }}
                      disabled={isUnlocking}
                      className="w-full py-3 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 text-white font-fantasy font-bold text-xs rounded-xl shadow transition-all uppercase tracking-wider"
                    >
                      {isUnlocking && activeTier === "slots" ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          <span>Elaborazione...</span>
                        </span>
                      ) : (
                        <span>{lang === "en" ? "Unlock Slot" : "Sblocca Slot"}</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tier 2: Ad-Free (Rimozione Pubblicità) */}
                <div className="bg-white/80 rounded-2xl p-5 border border-amber-500/10 flex flex-col justify-between shadow-md relative hover:shadow-xl hover:-translate-y-1 transition-all">
                  <div>
                    <h3 className="text-lg font-fantasy font-bold text-amber-800 uppercase tracking-wide mb-1">
                      {lang === "en" ? "Remove Ads" : "Rimuovi Ads"}
                    </h3>
                    <p className="text-xs text-slate-500 font-semibold mb-4 leading-relaxed">
                      {lang === "en" ? "Remove all advertisements and banners completely. Clean parchment view." : "Rimuovi completamente tutti i banner e pop-up. Vista pergamena pulita."}
                    </p>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                      <span className="text-amber-500 font-black">✔</span>
                      <span>{lang === "en" ? "No banner advertisements" : "Nessun banner pubblicitario"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                      <span className="text-amber-500 font-black">✔</span>
                      <span>{lang === "en" ? "Clean interface layout" : "Interfaccia pulita"}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <div className="text-2xl font-fantasy font-black text-slate-800 text-center mb-3">€2.99</div>
                    <button 
                      onClick={async () => {
                        if (isUnlocking) return;
                        setIsUnlocking(true);
                        setActiveTier("adfree");
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        localStorage.setItem("dnd_ad_free_unlocked", "true");
                        setIsAdFree(true);
                        if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
                        setIsUnlocking(false);
                        setShowPurchaseModal(false);
                        alert(t("ads_removed_success", lang));
                      }}
                      disabled={isUnlocking}
                      className="w-full py-3 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 text-white font-fantasy font-bold text-xs rounded-xl shadow transition-all uppercase tracking-wider"
                    >
                      {isUnlocking && activeTier === "adfree" ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          <span>Elaborazione...</span>
                        </span>
                      ) : (
                        <span>{t("remove_ads_title", lang)}</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tier 3: Ultimate Bundle (🛡️ Pacchetto Supremo) */}
                <div className="bg-gradient-to-b from-amber-600/10 to-amber-500/20 rounded-2xl p-5 border-2 border-amber-500 flex flex-col justify-between shadow-xl relative hover:shadow-2xl hover:-translate-y-1 transition-all md:scale-105 z-10">
                  <div className="absolute -top-3.5 left-1/2 transform -translate-x-1/2 bg-amber-500 text-slate-900 font-fantasy font-bold text-[9px] px-3.5 py-1 rounded-full shadow border border-amber-400 tracking-widest uppercase">
                    {lang === "en" ? "Best Deal - Save 20%" : "Consigliato - Salva 20%"}
                  </div>
                  <div>
                    <h3 className="text-lg font-fantasy font-bold text-amber-900 uppercase tracking-wide mb-1 mt-2">
                      {lang === "en" ? "Ultimate Bundle" : "Pacchetto Supremo"}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold mb-4 leading-relaxed">
                      {lang === "en" ? "Unlock both packages! Unlimited character sheets AND complete ad removal forever." : "Sblocca entrambi i pacchetti! Schede illimitate E rimozione completa della pubblicità per sempre."}
                    </p>
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900 mb-2">
                      <span className="text-amber-600 font-black">✔</span>
                      <span>{lang === "en" ? "Unlimited character slots" : "Slot schede illimitati"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900 mb-2">
                      <span className="text-amber-600 font-black">✔</span>
                      <span>{lang === "en" ? "Complete ad removal forever" : "Rimozione ads completa per sempre"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900 mb-2">
                      <span className="text-amber-600 font-black">✔</span>
                      <span>{lang === "en" ? "Priority update support" : "Supporto aggiornamenti prioritario"}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <div className="text-3xl font-fantasy font-black text-slate-900 text-center mb-3">€3.99</div>
                    <button 
                      onClick={async () => {
                        if (isUnlocking) return;
                        setIsUnlocking(true);
                        setActiveTier("ultimate");
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        localStorage.setItem("dnd_ultimate_pack_unlocked", "true");
                        localStorage.setItem("dnd_unlocked_multiple_slots", "true");
                        localStorage.setItem("dnd_ad_free_unlocked", "true");
                        setIsAdFree(true);
                        if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
                        setIsUnlocking(false);
                        setShowPurchaseModal(false);
                        alert(t("all_unlocked_success", lang));
                        createNewProfile();
                      }}
                      disabled={isUnlocking}
                      className="w-full py-4 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 disabled:from-amber-700 disabled:to-amber-800 text-[#0f172a] font-fantasy font-bold text-sm rounded-xl shadow-[0_4px_10px_rgba(245,158,11,0.3)] hover:scale-[1.02] transition-all uppercase tracking-wider border border-amber-400/20"
                    >
                      {isUnlocking && activeTier === "ultimate" ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4 text-[#0f172a]" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          <span>Elaborazione...</span>
                        </span>
                      ) : (
                        <span>{t("bundle_all_btn", lang)}</span>
                      )}
                    </button>
                  </div>
                </div>

              </div>

              {/* Restore Purchases / Cancel */}
              <div className="flex flex-col md:flex-row gap-3 justify-center items-center mt-2 w-full">
                <button 
                  onClick={() => {
                    localStorage.setItem("dnd_ultimate_pack_unlocked", "true");
                    localStorage.setItem("dnd_unlocked_multiple_slots", "true");
                    localStorage.setItem("dnd_ad_free_unlocked", "true");
                    setIsAdFree(true);
                    alert(t("restore_success", lang));
                    setShowPurchaseModal(false);
                    createNewProfile();
                  }}
                  disabled={isUnlocking}
                  className="px-6 py-2 bg-transparent text-slate-500 hover:text-slate-700 text-xs font-black tracking-widest uppercase transition-colors"
                >
                  {t("restore_purchases", lang)}
                </button>
              </div>

            </div>
            
            {/* Bottom secure payment footer */}
            <div className="bg-amber-900/5 p-4 flex items-center justify-center gap-2 border-t border-amber-500/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">{lang === "en" ? "Secure Checkout via Google Play" : "Pagamento sicuro via Google Play"}</span>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Tab (Linguetta destra) */}
      {!isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 bg-slate-800 text-white w-8 h-20 rounded-l-xl flex items-center justify-center shadow-[-5px_0_15px_rgba(0,0,0,0.2)] z-[1500] hover:bg-slate-700 hover:w-10 transition-all border border-r-0 border-slate-600"
          title="Apri Menu Laterale"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70"><path d="m15 18-6-6 6-6"/></svg>
        </button>
      )}

      {/* Sidebar Overlay & Container */}
      {isSidebarOpen && (
        <>
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[2000]" onClick={() => setIsSidebarOpen(false)} />
          <div className="fixed right-0 top-0 h-full w-80 max-w-[90vw] bg-slate-100 shadow-2xl z-[2001] flex flex-col animate-in slide-in-from-right duration-300">
            <div className="bg-slate-800 text-white p-5 flex justify-between items-center shadow-md">
              <h2 className="font-bold tracking-widest text-lg flex items-center gap-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>
                {lang === "en" ? "OPTIONS" : "OPZIONI"}
              </h2>
              <button onClick={() => setIsSidebarOpen(false)} className="bg-slate-700 hover:bg-slate-600 w-8 h-8 rounded-full flex items-center justify-center transition-colors">
                ✕
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-8">
              
              {/* Sezione Lingua Globale */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-black text-slate-800 tracking-wider uppercase border-b border-slate-300 pb-2">
                  {lang === "en" ? "Language Preference" : "Lingua Preferita"}
                </h3>
                <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm items-center justify-between w-full h-10 select-none">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">EN / IT Toggle</span>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => changeLanguage("en")} 
                      className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${lang === "en" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-700"}`}
                    >
                      EN
                    </button>
                    <button 
                      onClick={() => changeLanguage("it")} 
                      className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${lang === "it" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-700"}`}
                    >
                      IT
                    </button>
                  </div>
                </div>
              </div>

              {/* Sezione Emporio Premium */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-black text-slate-800 tracking-wider uppercase border-b border-slate-300 pb-2">
                  {t("premium_store", lang)}
                </h3>
                <button 
                  onClick={() => {
                    setIsSidebarOpen(false);
                    setShowPurchaseModal(true);
                  }}
                  className="w-full h-11 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-[#0f172a] font-fantasy font-bold text-sm rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 uppercase border border-amber-400/20"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                  {t("premium_store", lang)}
                </button>
              </div>

              {/* Sezione Le Mie Schede */}
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-300 pb-2">
                  <h3 className="text-sm font-black text-slate-800 tracking-wider uppercase">{lang === "en" ? "My Sheets" : "Le mie schede"}</h3>
                  <button onClick={createNewProfile} className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-sm transition-all flex items-center gap-1">
                    <span>+</span> {lang === "en" ? "NEW" : "NUOVA"}
                  </button>
                </div>
                
                <div className="flex flex-col gap-2">
                  {profiles.map(p => (
                    <div key={p.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${p.id === activeProfileId ? 'bg-white border-dnd-blue shadow-md' : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300'}`}>
                      <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => loadProfileData(p.id)}>
                        <div className={`w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border-2 ${p.id === activeProfileId ? 'border-dnd-blue' : 'border-slate-300'}`}>
                          {p.avatar ? <img src={p.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <img src="/dragon.png" className="w-6 h-6 opacity-50" />}
                        </div>
                        <div className="flex flex-col">
                          <span className={`font-bold text-sm ${p.id === activeProfileId ? 'text-dnd-blue' : 'text-slate-700'}`}>{p.name}</span>
                          <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">{p.classLevel || (lang === "en" ? "No Class" : "Senza Classe")}</span>
                        </div>
                      </div>
                      {p.id !== activeProfileId && (
                        <button onClick={() => deleteProfile(p.id)} className="w-8 h-8 bg-rose-100 text-rose-600 hover:bg-rose-500 hover:text-white rounded-lg flex items-center justify-center transition-colors shadow-sm ml-2" title={lang === "en" ? "Delete Sheet" : "Elimina Scheda"}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                        </button>
                      )}
                      {p.id === activeProfileId && (
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2 shadow-sm shadow-green-200" title={lang === "en" ? "Active Sheet" : "Scheda Attiva"} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Sezione Widget Minimizzati */}
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-black text-slate-800 tracking-wider uppercase border-b border-slate-300 pb-2">{lang === "en" ? "Hidden Widgets" : "Widget Minimizzati"}</h3>
                {(!layout.hidden || layout.hidden.length === 0) ? (
                  <div className="text-center p-6 bg-slate-50 rounded-xl border border-slate-200 border-dashed text-slate-500 text-sm italic">
                    {lang === "en" ? "All widgets are visible." : "Tutti i widget sono visibili."}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {layout.hidden.map(id => (
                      <div key={id} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">{id}</span>
                        <button onClick={() => restoreWidget(id)} className="bg-slate-800 hover:bg-dnd-blue text-white text-[10px] font-bold px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-sm">
                          <span>+</span> {lang === "en" ? "RESTORE" : "RIPRISTINA"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
      </div>

      {/* PRINT-ONLY EMBEDDED SHEET FOR PDF EXPORT */}
      <div className="print-sheet-container hidden print:block text-slate-900 bg-white">
        {/* PAGE 1: Core Character Info, Stats, Combat Stats, Attacks */}
        <div className="print-page border-2 border-slate-900 p-6 flex flex-col gap-6">
          {/* Header Row */}
          <div className="flex justify-between items-center border-b-2 border-slate-900 pb-4">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">DUNGEON TOOLKIT - D&D 5E CHARACTER</span>
              <h1 className="text-3xl font-serif font-black tracking-wider text-slate-800 uppercase">{charData.nome || "Hero Name"}</h1>
              <span className="text-sm font-bold text-slate-700 uppercase tracking-widest">{charData.classe || "No Class"}</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-xs font-bold uppercase text-slate-600 bg-slate-50 p-2 border border-slate-200 rounded">
              <div className="flex flex-col text-center"><span className="text-[8px] text-slate-400">{lang === "en" ? "Race" : "Razza"}</span>{charData.razza || "-"}</div>
              <div className="flex flex-col text-center"><span className="text-[8px] text-slate-400">Background</span>{charData.background || "-"}</div>
              <div className="flex flex-col text-center"><span className="text-[8px] text-slate-400">{lang === "en" ? "XP" : "PE"}</span>{xp}</div>
            </div>
          </div>

          {/* Stats and Saving Throws / Skills Grid */}
          <div className="grid grid-cols-3 gap-6">
            {/* Ability Scores */}
            <div className="flex flex-col gap-3">
              <h2 className="text-xs font-bold text-center border-b border-slate-300 pb-1 tracking-wider">ABILITIES</h2>
              {["FOR", "DES", "COS", "INT", "SAG", "CAR"].map(stat => (
                <div key={stat} className="flex justify-between items-center border border-slate-300 p-2 rounded bg-slate-50/50">
                  <span className="font-bold text-sm tracking-wider">{stat}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black">{stats[stat as keyof typeof stats]?.score || "10"}</span>
                    <span className="text-xs bg-slate-200 px-1.5 py-0.5 rounded font-black border border-slate-300">{stats[stat as keyof typeof stats]?.mod || "+0"}</span>
                  </div>
                </div>
              ))}
              <div className="border border-slate-300 p-2 rounded bg-slate-50 text-center mt-2">
                <span className="text-[8px] uppercase font-bold text-slate-400 block">{lang === "en" ? "Passive Wisdom" : "Saggezza Passiva"}</span>
                <span className="text-xl font-black">{passivePerception}</span>
              </div>
            </div>

            {/* Saves and Skills */}
            <div className="col-span-2 flex flex-col gap-4">
              <div className="border border-slate-300 p-3 rounded">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Combat Info</h3>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">ARMOR CLASS</span><span className="text-base font-black">10</span></div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">INITIATIVE</span><span className="text-base font-black">{stats.DES.mod}</span></div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">SPEED</span><span className="text-base font-black">9m</span></div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">MAX HP</span><span className="text-base font-black">{hp.max}</span></div>
                </div>
              </div>

              {/* Weapons & Attacks list */}
              <div className="border border-slate-300 p-4 rounded flex-1">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b pb-1 mb-2">Weapons & Attacks</h3>
                <div className="flex flex-col gap-2">
                  {attacks.map((atk, i) => (
                    <div key={i} className="flex justify-between items-center text-xs border-b pb-1.5 border-slate-100">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">{atk.name || "Weapon"}</span>
                        {atk.notes && <span className="text-[9px] text-slate-500 italic">{atk.notes}</span>}
                      </div>
                      <div className="flex gap-4">
                        <span><strong className="text-[10px] text-slate-400 uppercase mr-1">Atk:</strong>{atk.bonus || "+0"}</span>
                        <span><strong className="text-[10px] text-slate-400 uppercase mr-1">Dmg:</strong>{atk.damage || "1d4"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Spell Slots & Spells (Expanded preview) */}
          <div className="border border-slate-900 p-4 rounded flex-1">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 border-b pb-1 mb-2">Spellcasting & Slots</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[1, 2, 3, 4, 5].map(level => {
                const total = spellSlots[level].base + spellSlots[level].bonus;
                if (total <= 0) return null;
                return (
                  <div key={level} className="border p-2 rounded bg-slate-50/50">
                    <span className="text-[10px] font-bold block border-b pb-0.5 text-slate-500">Level {level} Slots</span>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-xs text-slate-700">Total: {total}</span>
                      <span className="text-xs text-slate-700">Used: {spellSlots[level].used}</span>
                    </div>
                    <div className="mt-1.5 text-[10px] flex flex-col gap-0.5">
                      {spells[level].filter(s => s.name.trim() !== "").map((s, idx) => (
                        <div key={idx} className="truncate">{s.prepared ? "★" : "☆"} {s.name}</div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* PAGE 2: Features, Equipment, Biography, Backstory */}
        <div className="print-page border-2 border-slate-900 p-6 flex flex-col gap-6 mt-6">
          <div className="flex justify-between items-center border-b-2 border-slate-900 pb-2">
            <h2 className="text-xl font-serif font-bold text-slate-800">{charData.nome || "Hero Name"} - BACKGROUND & EQUIPMENT</h2>
            <span className="text-[10px] uppercase font-bold text-slate-400">Page 2</span>
          </div>

          <div className="grid grid-cols-2 gap-6 flex-1">
            {/* Left: Features & Traits */}
            <div className="border border-slate-300 p-4 rounded flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase border-b pb-1 tracking-wider text-slate-700">Features & Traits</h3>
              <div className="flex flex-col gap-2 max-h-[220mm] overflow-hidden">
                {features.filter(f => f.name.trim() !== "").map((f, i) => (
                  <div key={i} className="text-xs">
                    <strong className="text-slate-800 font-bold block">{f.name} (Max: {f.max} | Used: {f.used})</strong>
                    {f.desc && <p className="text-[10px] text-slate-500 italic mt-0.5">{f.desc}</p>}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Equipment, Coins & Backstory */}
            <div className="flex flex-col gap-4">
              {/* Money */}
              <div className="border border-slate-300 p-3 rounded">
                <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-2">Pouch</h3>
                <div className="grid grid-cols-5 gap-2 text-center text-xs font-bold">
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">PP</span>{inventory.coins.MP || "0"}</div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">GP</span>{inventory.coins.MO || "0"}</div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">EP</span>{inventory.coins.ME || "0"}</div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">SP</span>{inventory.coins.MA || "0"}</div>
                  <div className="border p-1 bg-slate-50"><span className="text-[8px] block text-slate-400">CP</span>{inventory.coins.MR || "0"}</div>
                </div>
              </div>

              {/* Biography and Details */}
              <div className="border border-slate-300 p-4 rounded flex-1">
                <h3 className="text-xs font-bold uppercase border-b pb-1 tracking-wider text-slate-700 mb-2">Backstory & Details</h3>
                <div className="grid grid-cols-2 gap-2 text-[10px] mb-3">
                  <div><strong>Age:</strong> {journal.age || "-"}</div>
                  <div><strong>Height:</strong> {journal.height || "-"}</div>
                  <div><strong>Weight:</strong> {journal.weight || "-"}</div>
                  <div><strong>Eyes/Skin:</strong> {journal.eyes || "-"}/{journal.skin || "-"}</div>
                </div>
                {journal.backstory && (
                  <div className="text-xs leading-relaxed text-slate-600">
                    <strong>Backstory:</strong>
                    <p className="mt-1 text-[10px] text-slate-500 italic whitespace-pre-wrap">{journal.backstory.slice(0, 800)}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

