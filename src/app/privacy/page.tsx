"use client";

import { motion } from "framer-motion";
import { useState } from "react";

export default function PrivacyPolicy() {
  const [lang, setLang] = useState<"it" | "en">("it");

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-300 py-12 px-6 font-sans">
      <div className="max-w-4xl mx-auto bg-slate-900/50 backdrop-blur-md rounded-3xl border border-slate-800 p-8 md:p-12 shadow-2xl relative overflow-hidden">
        
        {/* Decorative corner borders */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-amber-500/30 rounded-tl-3xl"></div>
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-amber-500/30 rounded-tr-3xl"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-amber-500/30 rounded-bl-3xl"></div>
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-amber-500/30 rounded-br-3xl"></div>

        {/* Language Selector Pill */}
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
          <h1 className="font-fantasy text-3xl text-amber-500 font-bold uppercase tracking-wider">
            {lang === "it" ? "Informativa sulla Privacy" : "Privacy Policy"}
          </h1>
          <div className="flex bg-slate-800 rounded-full p-1 border border-slate-700 shadow-inner">
            <button 
              onClick={() => setLang("it")} 
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${lang === "it" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"}`}
            >
              ITALIANO
            </button>
            <button 
              onClick={() => setLang("en")} 
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${lang === "en" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"}`}
            >
              ENGLISH
            </button>
          </div>
        </div>

        {lang === "it" ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col gap-6 text-sm md:text-base leading-relaxed text-slate-300 font-medium"
          >
            <p className="text-slate-400 italic">Ultimo aggiornamento: 2 Giugno 2026</p>
            
            <p>
              Benvenuto su **Dungeon Toolkit**. La tua privacy è di fondamentale importanza per noi. Questa Informativa spiega come la nostra applicazione gestisce le tue informazioni, in conformità con le linee guida di Google Play Store e con il Regolamento Generale sulla Protezione dei Dati (GDPR).
            </p>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              1. Trattamento dei Dati Personali (Offline-First)
            </h2>
            <p>
              **Dungeon Toolkit è un'applicazione offline-first.** 
              Tutti i dati relativi alle schede dei personaggi, statistiche, inventario, dadi ed appunti inseriti dall'utente vengono salvati esclusivamente in locale nella memoria interna del dispositivo (tramite `localStorage` e database nativo del browser).
            </p>
            <p>
              Non disponiamo di server esterni di database e **non raccogliamo, non trasmettiamo e non memorizziamo** alcuna informazione personale o di configurazione delle tue schede su server cloud esterni.
            </p>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              2. Autorizzazioni Richieste dall'App
            </h2>
            <p>
              L'applicazione richiede alcune autorizzazioni per abilitare funzionalità specifiche di gioco:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>
                **Registrazione Audio (Microfono)**: Richiesta esclusivamente per consentire la funzione di dettatura vocale degli appunti di gioco (Speech-to-Text). I dati vocali vengono elaborati in tempo reale dall'API nativa del dispositivo e **non vengono mai registrati o inviati a server di nostra proprietà**.
              </li>
              <li>
                **Memoria interna**: Utilizzata per memorizzare lo stato dei personaggi e le immagini/avatar ritagliate in locale sul telefono.
              </li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              3. Servizi di Terze Parti (Monetizzazione ed Ads)
            </h2>
            <p>
              Per supportare lo sviluppo e la monetizzazione, l'app si integra con servizi ufficiali di Google:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>
                **Google Play In-App Billing (Acquisti In-App)**: Gestisce le transazioni monetarie sicure per sbloccare slot schede personaggio o rimuovere la pubblicità. Google raccoglie le informazioni di pagamento in modo sicuro secondo la sua Informativa sulla privacy.
              </li>
              <li>
                **Google AdMob (Pubblicità)**: Mostra annunci sponsorizzati. AdMob può utilizzare identificatori anonimi del dispositivo per mostrare pubblicità non invasive. Puoi rimuovere completamente i banner acquistando l'opzione Ad-Free.
              </li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              4. Diritti dell'Utente
            </h2>
            <p>
              Poiché i tuoi dati rimangono memorizzati esclusivamente sul tuo telefono, hai il pieno ed assoluto controllo su di essi:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>Puoi modificare o eliminare qualsiasi personaggio o dato in qualsiasi momento direttamente dall'interfaccia dell'app.</li>
              <li>Disinstallando l'applicazione dal tuo smartphone, tutti i dati personali e le schede dei personaggi verranno rimossi permanentemente dal dispositivo all'istante.</li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              5. Contatti
            </h2>
            <p>
              Per qualsiasi domanda o chiarimento riguardante la presente Informativa sulla Privacy, puoi contattarci all'indirizzo email di supporto sviluppatore inserito su Google Play Console.
            </p>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col gap-6 text-sm md:text-base leading-relaxed text-slate-300 font-medium"
          >
            <p className="text-slate-400 italic">Last updated: June 2, 2026</p>
            
            <p>
              Welcome to **Dungeon Toolkit**. Your privacy is of fundamental importance to us. This Privacy Policy explains how our application manages your information, in compliance with Google Play Store guidelines and the General Data Protection Regulation (GDPR).
            </p>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              1. Data Processing (Offline-First)
            </h2>
            <p>
              **Dungeon Toolkit is an offline-first application.** 
              All data related to character sheets, stats, inventory, dice rolls, and travel logs entered by the user is saved exclusively on the local storage of the device (via `localStorage` and native browser database).
            </p>
            <p>
              We do not operate external database servers and **we do not collect, transmit, or store** any of your personal data or character sheets on cloud servers.
            </p>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              2. Permissions Requested
            </h2>
            <p>
              The application requires specific permissions to enable in-game tools:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>
                **Audio Recording (Microphone)**: Requested exclusively to enable the speech-to-text dictation feature for travel logs. Voice data is processed locally in real-time by the device's native API and **is never stored or transmitted to our servers**.
              </li>
              <li>
                **Storage Access**: Used to store local character files, stats, and cropped custom profile pictures directly on your phone.
              </li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              3. Third-Party Services (Billing & Ads)
            </h2>
            <p>
              To support development and monetization, the app integrates official Google services:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>
                **Google Play In-App Billing**: Handles secure payment transactions to purchase character sheet slots or remove ads. Google manages payment data securely in accordance with its own Privacy Policy.
              </li>
              <li>
                **Google AdMob**: Displays sponsored banners. AdMob may collect anonymous device identifiers to show non-intrusive ads. You can disable all ads by purchasing the Ad-Free upgrade.
              </li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              4. User Rights
            </h2>
            <p>
              Since all your character sheets remain saved exclusively on your phone, you have absolute control over them:
            </p>
            <ul className="list-disc pl-6 flex flex-col gap-2">
              <li>You can modify or delete any character sheet or local data directly from the app interface.</li>
              <li>Uninstalling the app from your smartphone instantly and permanently clears all characters and local data from your device.</li>
            </ul>

            <h2 className="text-xl font-fantasy text-amber-500 font-bold uppercase tracking-wide mt-4">
              5. Contact Us
            </h2>
            <p>
              If you have any questions or concerns regarding this Privacy Policy, please contact us at the developer support email address registered on Google Play Console.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
