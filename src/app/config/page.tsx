"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { t, translateRace, translateClass, Language } from "../../utils/translations";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ApiItem {
  index: string;
  name: string;
}

// Background illustrations for each class
const CLASS_BACKGROUNDS: Record<string, string> = {
  barbarian: "/barbarian_bg.png",
  bard: "/bard_bg.png",
  cleric: "/cleric_bg.png",
  druid: "/druid_bg.png",
  fighter: "/fighter_bg.png",
  monk: "/monk_bg.png",
  paladin: "/paladin_bg.png",
  ranger: "/ranger_bg.png",
  rogue: "/rogue_bg.png",
  sorcerer: "/stregone_bg.jpg",
  warlock: "/warlock_bg.png",
  wizard: "/wizard_bg.png"
};

// Fallback background image
const DEFAULT_BACKGROUND = "/fighter_bg.png";

// Background illustrations for each race
const RACE_BACKGROUNDS: Record<string, string> = {
  dragonborn: "/warlock_bg.png",
  dwarf: "/fighter_bg.png",
  elf: "/druid_bg.png",
  gnome: "/wizard_bg.png",
  "half-elf": "/druid_bg.png",
  "half-orc": "/barbarian_bg.png",
  halfling: "/ranger_bg.png",
  human: "/fighter_bg.png",
  tiefling: "/warlock_bg.png"
};

const RACE_DESC: Record<string, Record<Language, string>> = {
  human: { en: "Versatile and ambitious, adaptable to any path.", it: "Versatili e ambiziosi, si adattano a qualsiasi cammino." },
  elf: { en: "Graceful and long-lived, attuned to magic and nature.", it: "Gracili e longevi, legati alla magia e alla natura selvaggia." },
  dwarf: { en: "Stout and resilient, master artisans and warriors.", it: "Forti e resistenti, maestri artigiani e fieri guerrieri." },
  halfling: { en: "Quick and lucky, lovers of peace and simple life.", it: "Agili e fortunati, amano la pace e la vita tranquilla." },
  dragonborn: { en: "Proud draconic warriors, breathing elemental energy.", it: "Fieri guerrieri draconici, soffiano energia elementale." },
  gnome: { en: "Enthusiastic inventors, curious and full of magic.", it: "Inventori entusiasti, curiosi e ricchi di magia ingegnosa." },
  "half-elf": { en: "Walking between two worlds, charismatic and flexible.", it: "In bilico tra due mondi, carismatici e flessibili." },
  "half-orc": { en: "Strong and relentless, driven by raw primal power.", it: "Forti e inarrestabili, guidati da una potenza ancestrale." },
  tiefling: { en: "Touched by a fiendish legacy, cunning and mysterious.", it: "Segnati da un retaggio infernale, astuti e misteriosi." }
};

const CLASS_DESC: Record<string, Record<Language, string>> = {
  barbarian: { en: "A fierce warrior who enters a battle rage.", it: "Un fiero combattente che entra in una furia distruttiva." },
  bard: { en: "An inspiring magician whose music weaves magic.", it: "Un mago ispiratore la cui musica tesse trame magiche." },
  cleric: { en: "A priestly champion who wields divine light.", it: "Un campione sacerdotale che incanala la luce divina." },
  druid: { en: "A priest of the Old Faith, shaping nature's forces.", it: "Un sacerdote della Vecchia Fede che plasma la natura." },
  fighter: { en: "A master of martial combat and weapons.", it: "Un maestro del combattimento marziale e delle armi." },
  monk: { en: "A master of martial arts, channeling inner energy.", it: "Un maestro di arti marziali che incanala l'energia interiore." },
  paladin: { en: "A holy warrior bound by a sacred oath.", it: "Un guerriero sacro vincolato da un giuramento solenne." },
  ranger: { en: "A hunter and scout of the wilderness.", it: "Un cacciatore ed esploratore delle terre selvagge." },
  rogue: { en: "A scoundrel who uses stealth and trickery.", it: "Un furfante che usa l'inganno, la furtività e l'astuzia." },
  sorcerer: { en: "A spellcaster with innate, raw magical power.", it: "Un incantatore dotato di magia innata e selvaggia." },
  warlock: { en: "A seeker of knowledge, bound by a patron bargain.", it: "Un ricercatore legato da un patto con un patrono ultraterreno." },
  wizard: { en: "A scholarly magic-user, studying ancient spells.", it: "Uno studioso che apprende incantesimi tramite antichi tomi." }
};

const getRaceIcon = (index: string) => {
  switch (index) {
    case "elf":
    case "half-elf":
      return "/elfo.png";
    case "dwarf":
      return "/nano.png";
    case "half-orc":
      return "/orco.png";
    case "dragonborn":
      return "/dragon.png";
    case "human":
      return "/umano.png";
    case "gnome":
      return "/gnomo.png";
    case "halfling":
      return "/halfling.png";
    case "tiefling":
      return "/tiefling.png";
    default:
      return "/umano.png";
  }
};

const getClassIcon = (index: string) => {
  switch (index) {
    case "barbarian":
      return "/barbaro.png";
    case "wizard":
    case "sorcerer":
      return "/magician.png";
    case "warlock":
      return "/warlock_icon.png";
    case "rogue":
      return "/ladro.png";
    case "ranger":
      return "/ranger_icon.png";
    case "fighter":
      return "/spada.png";
    case "paladin":
      return "/paladino.png";
    case "cleric":
      return "/chierico.png";
    case "bard":
      return "/bardo.png";
    case "druid":
      return "/druido.png";
    case "monk":
      return "/monaco.png";
    default:
      return "/spada.png";
  }
};

const FALLBACK_RACES = [
  { index: "human", name: "Human" },
  { index: "elf", name: "Elf" },
  { index: "dwarf", name: "Dwarf" },
  { index: "halfling", name: "Halfling" },
  { index: "dragonborn", name: "Dragonborn" },
  { index: "gnome", name: "Gnome" },
  { index: "half-elf", name: "Half-Elf" },
  { index: "half-orc", name: "Half-Orc" },
  { index: "tiefling", name: "Tiefling" }
];

const FALLBACK_CLASSES = [
  { index: "fighter", name: "Fighter" },
  { index: "barbarian", name: "Barbarian" },
  { index: "bard", name: "Bard" },
  { index: "cleric", name: "Cleric" },
  { index: "druid", name: "Druid" },
  { index: "monk", name: "Monk" },
  { index: "paladin", name: "Paladin" },
  { index: "ranger", name: "Ranger" },
  { index: "rogue", name: "Rogue" },
  { index: "sorcerer", name: "Sorcerer" },
  { index: "warlock", name: "Warlock" },
  { index: "wizard", name: "Wizard" }
];

// Reusable SVG Plaque Header in Gothic/RPG style
function TitlePlaque({ title, onPrev, onNext, showArrows = true }: { title: string; onPrev?: () => void; onNext?: () => void; showArrows?: boolean }) {
  return (
    <div className="relative w-full max-w-[380px] h-[75px] flex items-center justify-center select-none filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)] mx-auto">
      {/* SVG Background Plaque */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 80" fill="none" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        {/* Shadow and outer metallic border */}
        <path d="M 35 15 L 365 15 L 380 30 L 380 50 L 365 65 L 35 65 L 20 50 L 20 30 Z" fill="url(#plaqueBg)" stroke="url(#goldBorder)" strokeWidth="2.5" />
        {/* Inner thin highlight border */}
        <path d="M 38 18 L 362 18 L 375 31 L 375 49 L 362 62 L 38 62 L 25 49 L 25 31 Z" stroke="#c5a880" strokeWidth="1" opacity="0.3" />
        
        {/* Left Gem - Sapphire */}
        <path d="M 12 40 L 20 30 L 28 40 L 20 50 Z" fill="url(#blueGem)" filter="url(#glowBlue)" />
        <path d="M 20 33 L 25 40 L 20 47 L 15 40 Z" fill="#93c5fd" opacity="0.5" />
        <circle cx="20" cy="40" r="1" fill="white" />
        
        {/* Right Gem - Topaz */}
        <path d="M 372 40 L 380 30 L 388 40 L 380 50 Z" fill="url(#orangeGem)" filter="url(#glowOrange)" />
        <path d="M 380 33 L 385 40 L 380 47 L 375 40 Z" fill="#fde047" opacity="0.5" />
        <circle cx="380" cy="40" r="1" fill="white" />
        
        <defs>
          <linearGradient id="plaqueBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="60%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8a6d3b" />
            <stop offset="30%" stopColor="#e5c158" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="70%" stopColor="#e5c158" />
            <stop offset="100%" stopColor="#8a6d3b" />
          </linearGradient>
          <linearGradient id="blueGem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="50%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id="orangeGem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="50%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
          
          <filter id="glowBlue" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glowOrange" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
      </svg>
      
      {/* Title Text with Golden font & Shadow */}
      <div className="absolute inset-0 flex items-center justify-between px-10">
        {showArrows && onPrev ? (
          <button 
            onClick={onPrev}
            className="w-8 h-8 rounded-full flex items-center justify-center text-amber-400 hover:text-amber-200 active:scale-90 hover:bg-white/5 transition-all cursor-pointer z-20"
          >
            <ChevronLeft size={24} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
          </button>
        ) : (
          <div className="w-8" />
        )}
        
        <span className="flex-1 text-center font-serif text-base md:text-lg text-amber-100 font-bold tracking-wider drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] uppercase truncate max-w-[220px]">
          {title}
        </span>
        
        {showArrows && onNext ? (
          <button 
            onClick={onNext}
            className="w-8 h-8 rounded-full flex items-center justify-center text-amber-400 hover:text-amber-200 active:scale-90 hover:bg-white/5 transition-all cursor-pointer z-20"
          >
            <ChevronRight size={24} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
          </button>
        ) : (
          <div className="w-8" />
        )}
      </div>
    </div>
  );
}

// Reusable SVG Navigation Button in Gothic/RPG style
function NavigationButton({ 
  direction, 
  onClick, 
  disabled, 
  label 
}: { 
  direction: "left" | "right"; 
  onClick: () => void; 
  disabled?: boolean; 
  label: string;
}) {
  const isLeft = direction === "left";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative w-[140px] h-[50px] flex items-center justify-center select-none active:scale-95 disabled:opacity-40 transition-all cursor-pointer ${
        disabled ? "pointer-events-none" : "hover:brightness-125"
      }`}
    >
      <svg className="absolute inset-0 w-full h-full filter drop-shadow-[0_3px_5px_rgba(0,0,0,0.5)]" viewBox="0 0 140 50" fill="none" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        {/* Octagon shape with tip pointing out */}
        {isLeft ? (
          // Points Left
          <path 
            d="M 25 10 L 125 10 L 135 20 L 135 30 L 125 40 L 25 40 L 10 25 Z" 
            fill="url(#btnBg)" 
            stroke="url(#goldBorderBtn)" 
            strokeWidth="2" 
          />
        ) : (
          // Points Right
          <path 
            d="M 15 10 L 115 10 L 130 25 L 115 40 L 15 40 L 5 30 L 5 20 Z" 
            fill="url(#btnBg)" 
            stroke="url(#goldBorderBtn)" 
            strokeWidth="2" 
          />
        )}
        
        {/* Inner thin highlight border */}
        {isLeft ? (
          <path d="M 26 13 L 122 13 L 131 21 L 131 29 L 122 37 L 26 37 L 13 25 Z" stroke="#c5a880" strokeWidth="1" opacity="0.3" />
        ) : (
          <path d="M 18 13 L 114 13 L 127 25 L 114 37 L 18 37 L 8 29 L 8 21 Z" stroke="#c5a880" strokeWidth="1" opacity="0.3" />
        )}

        {/* Gem */}
        {isLeft ? (
          // Blue Gem on Left tip
          <path d="M 7 25 L 13 19 L 19 25 L 13 31 Z" fill="url(#blueGemBtn)" />
        ) : (
          // Orange Gem on Right tip
          <path d="M 121 25 L 127 19 L 133 25 L 127 31 Z" fill="url(#orangeGemBtn)" />
        )}
        
        {/* Glowing highlight point on gem */}
        {isLeft ? (
          <circle cx="13" cy="25" r="0.8" fill="white" />
        ) : (
          <circle cx="127" cy="25" r="0.8" fill="white" />
        )}

        <defs>
          <linearGradient id="btnBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="goldBorderBtn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e5c158" />
            <stop offset="100%" stopColor="#8a6d3b" />
          </linearGradient>
          <linearGradient id="blueGemBtn" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <linearGradient id="orangeGemBtn" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
        </defs>
      </svg>
      
      {/* Button Text */}
      <span className="absolute text-xs font-serif text-amber-100/90 font-bold uppercase tracking-wider drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)]">
        {label}
      </span>
    </button>
  );
}

export default function Config() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>("en");
  const [step, setStep] = useState<number>(0);
  const [formData, setFormData] = useState({
    nome: "",
    cognome: "",
    razza: "human",
    classe: "fighter"
  });

  const [races, setRaces] = useState<ApiItem[]>(FALLBACK_RACES);
  const [classes, setClasses] = useState<ApiItem[]>(FALLBACK_CLASSES);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    // Load language preference
    const savedLang = localStorage.getItem("dnd_language") as Language;
    if (savedLang) {
      setLang(savedLang);
    }

    // Caricamento simultaneo di Razze e Classi dalla D&D 5e API ufficiale
    Promise.all([
      fetch("https://www.dnd5eapi.co/api/races").then(res => res.json()),
      fetch("https://www.dnd5eapi.co/api/classes").then(res => res.json())
    ])
    .then(([racesData, classesData]) => {
      if (racesData.results && racesData.results.length > 0) {
        setRaces(racesData.results);
      }
      if (classesData.results && classesData.results.length > 0) {
        setClasses(classesData.results);
      }
      setLoadingOptions(false);
    })
    .catch(err => {
      console.error("Errore nel caricamento delle API", err);
      // Mantieni i fallback in caso di errore offline
      setLoadingOptions(false);
    });
  }, []);

  useEffect(() => {
    let active = true;
    let backListener: any = null;
    
    const setupBackButton = async () => {
      try {
        const { App } = await import('@capacitor/app');
        const listener = await App.addListener('backButton', () => {
          if (step > 0) {
            setStep(s => s - 1);
          } else {
            router.push("/");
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
  }, [router, step]);

  // Determine current background image
  let bgImage = DEFAULT_BACKGROUND;
  if (step === 0) {
    bgImage = "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1200"; // General epic backdrop
  } else if (step === 1) {
    bgImage = RACE_BACKGROUNDS[formData.razza] || DEFAULT_BACKGROUND;
  } else {
    bgImage = CLASS_BACKGROUNDS[formData.classe] || CLASS_BACKGROUNDS.wizard;
  }

  const handleNext = () => {
    if (step === 0 && !formData.nome.trim()) return;
    if (step === 1 && !formData.razza) return;
    if (step === 2 && !formData.classe) return;
    
    if (step < 3) {
      setStep(s => s + 1);
    }
  };

  const handlePrev = () => {
    if (step > 0) {
      setStep(s => s - 1);
    } else {
      router.push("/");
    }
  };

  // Cycling race selectors
  const currentRaceIdx = races.findIndex(r => r.index === formData.razza);
  const handlePrevRace = () => {
    if (races.length === 0) return;
    const newIdx = (currentRaceIdx - 1 + races.length) % races.length;
    setFormData({ ...formData, razza: races[newIdx].index });
  };
  const handleNextRace = () => {
    if (races.length === 0) return;
    const newIdx = (currentRaceIdx + 1) % races.length;
    setFormData({ ...formData, razza: races[newIdx].index });
  };

  // Cycling class selectors
  const currentClassIdx = classes.findIndex(c => c.index === formData.classe);
  const handlePrevClass = () => {
    if (classes.length === 0) return;
    const newIdx = (currentClassIdx - 1 + classes.length) % classes.length;
    setFormData({ ...formData, classe: classes[newIdx].index });
  };
  const handleNextClass = () => {
    if (classes.length === 0) return;
    const newIdx = (currentClassIdx + 1) % classes.length;
    setFormData({ ...formData, classe: classes[newIdx].index });
  };

  // Drag/Swipe handler on screen
  const handleDragEnd = (event: any, info: any) => {
    const threshold = 50; // swipe offset threshold
    if (info.offset.x < -threshold) {
      // Swipe left -> next item
      if (step === 1) handleNextRace();
      if (step === 2) handleNextClass();
    } else if (info.offset.x > threshold) {
      // Swipe right -> prev item
      if (step === 1) handlePrevRace();
      if (step === 2) handlePrevClass();
    }
  };

  const handlePlay = () => {
    const razzaNome = races.find(r => r.index === formData.razza)?.name || formData.razza;
    const classeNome = classes.find(c => c.index === formData.classe)?.name || formData.classe;
    
    const characterData = {
      nome: formData.nome + (formData.cognome ? " " + formData.cognome : ""),
      razza: translateRace(razzaNome, lang),
      classe: translateClass(classeNome, lang)
    };
    
    // Support dynamic profiles listing creation
    const profilesStr = localStorage.getItem("dnd_profiles_list");
    let profiles = [];
    if (profilesStr) {
      try {
        profiles = JSON.parse(profilesStr);
      } catch (err) {
        profiles = [];
      }
    }

    const newProfileId = "profile_" + Date.now();
    const newProfile = {
      id: newProfileId,
      name: characterData.nome || "Hero Name",
      avatar: getClassIcon(formData.classe),
      classLevel: `${characterData.classe} 1`
    };

    profiles.push(newProfile);
    localStorage.setItem("dnd_profiles_list", JSON.stringify(profiles));
    localStorage.setItem("dnd_active_profile", newProfileId);
    
    localStorage.setItem("dnd_character", JSON.stringify(characterData));
    router.push("/dashboard");
  };

  const getStepTitle = (): string => {
    if (lang === "it") {
      switch (step) {
        case 0: return "Nome dell'Eroe";
        case 1: return `Razza: ${translateRace(races[currentRaceIdx]?.name || "", "it")}`;
        case 2: return `Classe: ${translateClass(classes[currentClassIdx]?.name || "", "it")}`;
        case 3: return "Pronto all'Avventura!";
        default: return "";
      }
    } else {
      switch (step) {
        case 0: return "Hero's Name";
        case 1: return `Race: ${translateRace(races[currentRaceIdx]?.name || "", "en")}`;
        case 2: return `Class: ${translateClass(classes[currentClassIdx]?.name || "", "en")}`;
        case 3: return "Ready for Adventure!";
        default: return "";
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 relative overflow-hidden min-h-screen font-sans select-none text-white bg-slate-950">
      
      {/* Smooth Cross-Fading Backgrounds */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={bgImage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${bgImage})` }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px]" />
      </div>

      {/* Main Container stacked vertically to fit any mobile screen */}
      <div className="relative z-10 w-full max-w-[420px] flex-1 flex flex-col justify-between py-4 gap-4 h-full">
        
        {/* Step Plaque Header */}
        <div className="w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={step + "_" + (step === 1 ? formData.razza : step === 2 ? formData.classe : "static")}
              initial={{ y: -15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 15, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <TitlePlaque 
                title={getStepTitle()} 
                onPrev={step === 1 ? handlePrevRace : step === 2 ? handlePrevClass : undefined}
                onNext={step === 1 ? handleNextRace : step === 2 ? handleNextClass : undefined}
                showArrows={step === 1 || step === 2}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Central Display Window - Drag gesture works here */}
        <motion.div 
          className="flex-1 flex items-center justify-center py-2"
          drag={step === 1 || step === 2 ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          onDragEnd={handleDragEnd}
        >
          <AnimatePresence mode="wait">
            
            {/* STEP 0: NAME INPUT */}
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="w-full bg-slate-950/75 backdrop-blur-md border border-amber-600/30 rounded-3xl p-5 shadow-2xl flex flex-col justify-between relative min-h-[300px]"
              >
                {/* Celtic corner ornaments */}
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/50 rounded-tl-md" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/50 rounded-tr-md" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500/50 rounded-bl-md" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500/50 rounded-br-md" />

                <div className="space-y-5 pt-2">
                  <h3 className="text-center font-serif text-xs text-amber-400/80 font-bold uppercase tracking-widest border-b border-amber-600/20 pb-2">
                    {lang === "it" ? "Cosa ti rende un eroe?" : "What makes you a hero?"}
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-serif uppercase tracking-widest text-amber-200/60 block pl-1">
                        {lang === "it" ? "Nome:" : "Name:"}
                      </label>
                      <input 
                        type="text" 
                        placeholder={t("name", lang)} 
                        value={formData.nome}
                        onChange={(e) => setFormData({...formData, nome: e.target.value})}
                        className="w-full bg-slate-900/60 border border-amber-600/20 text-white placeholder-white/30 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500/50 focus:border-amber-500 transition-all font-semibold font-serif text-sm"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-serif uppercase tracking-widest text-amber-200/60 block pl-1">
                        {lang === "it" ? "Cognome (Opzionale):" : "Surname (Optional):"}
                      </label>
                      <input 
                        type="text" 
                        placeholder={t("surname", lang)} 
                        value={formData.cognome}
                        onChange={(e) => setFormData({...formData, cognome: e.target.value})}
                        className="w-full bg-slate-900/60 border border-amber-600/20 text-white placeholder-white/30 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500/50 focus:border-amber-500 transition-all font-semibold font-serif text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-center text-[10px] text-amber-200/40 italic leading-relaxed pt-4">
                  {lang === "it" ? "Inserisci il nome del tuo eroe per dare inizio alla leggenda." : "Enter your hero's name to begin the legend."}
                </div>
              </motion.div>
            )}

            {/* STEP 1: CHOOSE RACE */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="w-full bg-slate-950/75 backdrop-blur-md border border-amber-600/30 rounded-3xl p-5 shadow-2xl flex flex-col justify-between relative min-h-[300px]"
              >
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/50 rounded-tl-md" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/50 rounded-tr-md" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500/50 rounded-bl-md" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500/50 rounded-br-md" />

                <div className="flex flex-col h-full space-y-4 justify-between">
                  <div className="space-y-2">
                    <h3 className="text-center font-serif text-xs text-amber-400/80 font-bold uppercase tracking-widest border-b border-amber-600/20 pb-2">
                      {lang === "it" ? "Descrizione:" : "Description:"}
                    </h3>
                    
                    {/* Selected Description */}
                    <div className="text-xs md:text-sm text-amber-100/90 leading-relaxed italic px-2 py-1 max-h-[100px] overflow-y-auto font-serif min-h-[50px]">
                      {RACE_DESC[formData.razza]?.[lang] || (lang === "it" ? "Una razza fiera e leggendaria." : "A proud and legendary race.")}
                    </div>
                  </div>

                  {/* Horizontal Scroll Selector Dock with Icons */}
                  <div className="space-y-2">
                    <div className="text-center text-[9px] font-serif uppercase tracking-widest text-amber-200/40">
                      {lang === "it" ? "Navigazione Rapida o Trascina" : "Quick Navigation or Swipe"}
                    </div>
                    
                    <div className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto py-1 px-1 scrollbar-none">
                      {races.map((r) => {
                        const isSelected = r.index === formData.razza;
                        return (
                          <button
                            key={r.index}
                            onClick={() => setFormData({...formData, razza: r.index})}
                            className={`flex-shrink-0 w-10 h-10 rounded-full border flex items-center justify-center p-2 transition-all relative cursor-pointer ${
                              isSelected 
                                ? "bg-amber-500/20 border-amber-400 ring-2 ring-amber-500/30 scale-105" 
                                : "bg-slate-900/80 border-amber-700/40 hover:bg-slate-800"
                            }`}
                          >
                            <img src={getRaceIcon(r.index)} alt={r.name} className={`w-full h-full object-contain ${isSelected ? "brightness-125" : "opacity-75"}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: CHOOSE CLASS */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="w-full bg-slate-950/75 backdrop-blur-md border border-amber-600/30 rounded-3xl p-5 shadow-2xl flex flex-col justify-between relative min-h-[300px]"
              >
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/50 rounded-tl-md" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/50 rounded-tr-md" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500/50 rounded-bl-md" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500/50 rounded-br-md" />

                <div className="flex flex-col h-full space-y-4 justify-between">
                  <div className="space-y-2">
                    <h3 className="text-center font-serif text-xs text-amber-400/80 font-bold uppercase tracking-widest border-b border-amber-600/20 pb-2">
                      {lang === "it" ? "Caratteristiche:" : "Features:"}
                    </h3>
                    
                    {/* Selected Description */}
                    <div className="text-xs md:text-sm text-amber-100/90 leading-relaxed italic px-2 py-1 max-h-[100px] overflow-y-auto font-serif min-h-[50px]">
                      {CLASS_DESC[formData.classe]?.[lang] || (lang === "it" ? "Un temibile eroe combattente." : "A formidable combatant hero.")}
                    </div>
                  </div>

                  {/* Horizontal Scroll Selector Dock with Icons */}
                  <div className="space-y-2">
                    <div className="text-center text-[9px] font-serif uppercase tracking-widest text-amber-200/40">
                      {lang === "it" ? "Navigazione Rapida o Trascina" : "Quick Navigation or Swipe"}
                    </div>
                    
                    <div className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto py-1 px-1 scrollbar-none">
                      {classes.map((c) => {
                        const isSelected = c.index === formData.classe;
                        return (
                          <button
                            key={c.index}
                            onClick={() => setFormData({...formData, classe: c.index})}
                            className={`flex-shrink-0 w-10 h-10 rounded-full border flex items-center justify-center p-2 transition-all relative cursor-pointer ${
                              isSelected 
                                ? "bg-amber-500/20 border-amber-400 ring-2 ring-amber-500/30 scale-105" 
                                : "bg-slate-900/80 border-amber-700/40 hover:bg-slate-800"
                            }`}
                          >
                            <img src={getClassIcon(c.index)} alt={c.name} className={`w-full h-full object-contain ${isSelected ? "brightness-125" : "opacity-75"}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 3: SUMMARY */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ x: 30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -30, opacity: 0 }}
                className="w-full bg-slate-950/75 backdrop-blur-md border border-amber-600/30 rounded-3xl p-5 shadow-2xl flex flex-col justify-between relative min-h-[300px]"
              >
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/50 rounded-tl-md" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/50 rounded-tr-md" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500/50 rounded-bl-md" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500/50 rounded-br-md" />

                <div className="space-y-5 flex flex-col h-full justify-between">
                  <div className="space-y-3">
                    <h3 className="text-center font-serif text-xs text-amber-400/80 font-bold uppercase tracking-widest border-b border-amber-600/20 pb-2">
                      {lang === "it" ? "Sei pronto all'Avventura?" : "Are you ready for adventure?"}
                    </h3>

                    {/* Summary slate box */}
                    <div className="bg-slate-900/60 rounded-2xl p-4 border border-amber-600/20 space-y-3 shadow-inner relative">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-slate-950 border border-amber-500/40 flex items-center justify-center overflow-hidden">
                          <img src="/dragon.png" alt="Dragon" className="w-8 h-8 opacity-80 object-contain" />
                        </div>
                        <div>
                          <h4 className="font-serif text-base text-amber-100 font-bold tracking-wide leading-tight">
                            {formData.nome} {formData.cognome}
                          </h4>
                          <p className="text-[8px] text-amber-400 font-bold uppercase tracking-widest mt-0.5 font-serif">
                            {lang === "it" ? "Eroe di Livello 1" : "Level 1 Hero"}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] font-serif pt-1">
                        <div className="bg-slate-950/50 rounded-xl p-2 border border-amber-600/10">
                          <span className="text-[7px] text-amber-200/40 uppercase block mb-0.5">Race</span>
                          <span className="text-white font-bold truncate block">
                            {translateRace(races.find(r => r.index === formData.razza)?.name || "", lang)}
                          </span>
                        </div>
                        <div className="bg-slate-950/50 rounded-xl p-2 border border-amber-600/10">
                          <span className="text-[7px] text-amber-200/40 uppercase block mb-0.5">Class</span>
                          <span className="text-white font-bold truncate block">
                            {translateClass(classes.find(c => c.index === formData.classe)?.name || "", lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Big Gold Glowing Play Button */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handlePlay}
                    className="relative w-full h-[50px] flex items-center justify-center cursor-pointer active:brightness-110 mt-3"
                  >
                    <svg className="absolute inset-0 w-full h-full filter drop-shadow-[0_4px_12px_rgba(245,158,11,0.25)]" viewBox="0 0 300 50" fill="none" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M 15 5 L 285 5 L 295 25 L 285 45 L 15 45 L 5 25 Z" fill="url(#playBg)" stroke="url(#playBorder)" strokeWidth="2.5" />
                      <path d="M 17 8 L 283 8 L 292 25 L 283 42 L 17 42 L 8 25 Z" stroke="#fff" strokeWidth="1" opacity="0.15" />
                      <defs>
                        <linearGradient id="playBg" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fbbf24" />
                          <stop offset="50%" stopColor="#d97706" />
                          <stop offset="100%" stopColor="#92400e" />
                        </linearGradient>
                        <linearGradient id="playBorder" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#fef08a" />
                          <stop offset="50%" stopColor="#ffffff" />
                          <stop offset="100%" stopColor="#fbbf24" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="absolute font-serif text-sm text-amber-955 font-black uppercase tracking-widest drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]">
                      {t("play", lang)}
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>

        {/* Bottom Navigation Buttons (Prev & Prox) */}
        <div className="w-full flex items-center justify-between gap-4 px-2">
          <NavigationButton direction="left" onClick={handlePrev} label="Prev" />
          
          {step < 3 ? (
            <NavigationButton
              direction="right"
              onClick={handleNext}
              disabled={
                (step === 0 && !formData.nome.trim()) ||
                (step === 1 && !formData.razza) ||
                (step === 2 && !formData.classe)
              }
              label="Prox"
            />
          ) : (
            <div className="w-[140px] h-[50px]" /> // Spacer to keep layout balanced on last step
          )}
        </div>

      </div>
    </div>
  );
}
