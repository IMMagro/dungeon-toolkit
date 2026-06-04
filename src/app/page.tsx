"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { t, Language } from "../utils/translations";

export default function Splash() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>("en");
  const [hasProfiles, setHasProfiles] = useState(false);

  useEffect(() => {
    const savedLang = localStorage.getItem("dnd_language") as Language;
    if (savedLang) {
      setLang(savedLang);
    } else {
      localStorage.setItem("dnd_language", "en");
    }

    // Check if there are profiles already configured
    const savedProfiles = localStorage.getItem("dnd_profiles_list");
    if (savedProfiles) {
      try {
        const list = JSON.parse(savedProfiles);
        if (list && list.length > 0) {
          setHasProfiles(true);
        }
      } catch (e) {}
    }
  }, []);

  return (
    <div 
      className="flex-1 flex flex-col items-center justify-center bg-dnd-blue cursor-pointer overflow-hidden relative"
      onClick={() => router.push(hasProfiles ? "/dashboard" : "/config")}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="relative flex flex-col items-center justify-center w-full py-16 z-10"
      >
        {/* Placeholder Drago posizionato in background (dietro la scritta) */}
        <div className="absolute inset-0 flex items-center justify-center z-0 pointer-events-none">
           <img 
             src="/dragon.png" 
             alt="Dragon Logo" 
             className="w-80 h-80 object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.5)] opacity-90"
           />
         </div>
        
        <motion.h1 
          className="relative z-10 font-fantasy text-4xl md:text-5xl lg:text-6xl text-dnd-gold text-center leading-snug drop-shadow-[0_5px_5px_rgba(0,0,0,0.5)] font-bold tracking-wider whitespace-pre-line"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          {t("welcome", lang)}
        </motion.h1>
      </motion.div>
      
      {/* Suggerimento per l'interazione */}
      <motion.div 
        className="absolute bottom-10 text-white/60 text-sm font-sans tracking-widest"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ delay: 2, duration: 2, repeat: Infinity }}
      >
        {t("tap_to_start", lang)}
      </motion.div>
    </div>
  );
}

