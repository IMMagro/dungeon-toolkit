"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { t, translateRace, translateClass, Language } from "../../utils/translations";

export default function Config() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>("en");
  const [formData, setFormData] = useState({
    nome: "",
    cognome: "",
    razza: "",
    classe: ""
  });

  const [races, setRaces] = useState<{index: string, name: string}[]>([]);
  const [classes, setClasses] = useState<{index: string, name: string}[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    // Load language preference
    const savedLang = localStorage.getItem("dnd_language") as Language;
    if (savedLang) {
      setLang(savedLang);
    } else {
      localStorage.setItem("dnd_language", "en");
    }

    // Caricamento simultaneo di Razze e Classi dalla D&D 5e API ufficiale
    Promise.all([
      fetch("https://www.dnd5eapi.co/api/races").then(res => res.json()),
      fetch("https://www.dnd5eapi.co/api/classes").then(res => res.json())
    ])
    .then(([racesData, classesData]) => {
      setRaces(racesData.results || []);
      setClasses(classesData.results || []);
      setLoadingOptions(false);
    })
    .catch(err => {
      console.error("Errore nel caricamento delle API", err);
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
          router.push("/");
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
  }, [router]);


  const changeLanguage = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem("dnd_language", newLang);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const razzaNome = races.find(r => r.index === formData.razza)?.name || formData.razza;
    const classeNome = classes.find(c => c.index === formData.classe)?.name || formData.classe;
    
    const characterData = {
      nome: formData.nome + (formData.cognome ? " " + formData.cognome : ""),
      razza: translateRace(razzaNome, lang),
      classe: translateClass(classeNome, lang)
    };
    
    localStorage.setItem("dnd_character", JSON.stringify(characterData));
    router.push("/dashboard");
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-parchment p-6 relative overflow-hidden">
      
      {/* Premium Language Selector Switch */}
      <div className="absolute top-6 right-6 z-50 flex bg-white/60 backdrop-blur-md rounded-full p-1 border border-dnd-blue/20 shadow-md">
        <button 
          onClick={() => changeLanguage("en")} 
          className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider transition-all ${lang === "en" ? "bg-slate-800 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
        >
          EN
        </button>
        <button 
          onClick={() => changeLanguage("it")} 
          className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider transition-all ${lang === "it" ? "bg-slate-800 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
        >
          IT
        </button>
      </div>

      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="mb-10 text-center"
      >
        <h1 className="font-fantasy text-4xl md:text-5xl text-dnd-blue font-bold leading-tight drop-shadow-sm tracking-wide whitespace-pre-line">
          {t("what_makes_you_hero", lang)}
        </h1>
      </motion.div>

      <motion.form 
        onSubmit={handleSubmit}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="w-full max-w-sm flex flex-col gap-5 z-10"
      >
        <div className="relative">
          <input 
            type="text" 
            placeholder={t("name", lang)} 
            value={formData.nome}
            onChange={(e) => setFormData({...formData, nome: e.target.value})}
            className="w-full bg-input-bg text-gray-800 placeholder-gray-600 rounded-full px-6 py-3 shadow-inner focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] transition-all font-sans font-medium text-lg"
            required
          />
        </div>
        <div className="relative">
          <input 
            type="text" 
            placeholder={t("surname", lang)} 
            value={formData.cognome}
            onChange={(e) => setFormData({...formData, cognome: e.target.value})}
            className="w-full bg-input-bg text-gray-800 placeholder-gray-600 rounded-full px-6 py-3 shadow-inner focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] transition-all font-sans font-medium text-lg"
          />
        </div>
        <div className="relative">
          <select 
            value={formData.razza}
            onChange={(e) => setFormData({...formData, razza: e.target.value})}
            className="w-full bg-input-bg text-gray-600 rounded-full px-6 py-3 shadow-inner appearance-none focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] transition-all font-sans font-medium text-lg"
            required
          >
            <option value="" disabled>{loadingOptions ? t("loading_races", lang) : t("race", lang)}</option>
            {races.map((r) => (
              <option key={r.index} value={r.index}>{translateRace(r.name, lang)}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-600">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
          </div>
        </div>
        <div className="relative">
          <select 
            value={formData.classe}
            onChange={(e) => setFormData({...formData, classe: e.target.value})}
            className="w-full bg-input-bg text-gray-600 rounded-full px-6 py-3 shadow-inner appearance-none focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] transition-all font-sans font-medium text-lg"
            required
          >
            <option value="" disabled>{loadingOptions ? t("loading_classes", lang) : t("class", lang)}</option>
            {classes.map((c) => (
              <option key={c.index} value={c.index}>{translateClass(c.name, lang)}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-600">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
          </div>
        </div>

        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          type="submit"
          className="mt-6 mx-auto bg-[#0ea5e9] text-[#0f172a] font-fantasy font-bold text-3xl px-16 py-3 rounded-full shadow-[0_8px_15px_rgba(14,165,233,0.5)] hover:shadow-[0_12px_20px_rgba(14,165,233,0.6)] transition-all tracking-wide"
        >
          {t("play", lang)}
        </motion.button>
      </motion.form>
    </div>
  );
}

