# Release Notes / Note di Rilascio

## [English Version]

### What's New

#### 1. Gothic RPG Character Creator Redesign (`/config`)
* **Immersive Visuals**: Rewrote the entire character creation screen to feel like a premium dark fantasy RPG. High-resolution illustrations fade in the background corresponding to the active class or race.
* **Fire Wizard & Phoenix Background**: Set your custom fire wizard illustration (`stregone_bg.jpg`) as the dedicated background for the **Sorcerer** class.
* **Gothic Plaque Headers**: Designed a chiseled metal-stone title plaque at the top, bordered in gold and featuring glowing inlaid gems (**Sapphire Blue** on the left, **Topaz Orange** on the right) matching your mockup.
* **Interactive Navigation**: Cycle through races and classes using horizontal swipe gestures (using `framer-motion` touch dragging) or by clicking the gilded chevrons on the header.
* **Quick Navigation Icon Dock**: Added a scrollable row of round golden buttons at the bottom of the card showing race/class icons, allowing you to jump directly to any option.
* **Chiseled Prev/Prox Buttons**: The bottom navigation buttons are shaped as medieval stone arrows with glowing gem accents.

#### 2. Complete Avatar Icons Library (13 Custom Icons)
Generated 13 high-quality, cartoon vector-style avatar icons (matching the existing `elfo.png` and `orco.png` styles with bold black outlines and flat colors) and saved them locally in `public/`:
* **Races**: Dwarf (`nano.png`), Human (`umano.png`), Gnome (`gnomo.png`), Halfling (`halfling.png`), Tiefling (`tiefling.png`).
* **Classes**: Bard (`bardo.png`), Cleric (`chierico.png`), Druid (`druido.png`), Monk (`monaco.png`), Paladin (`paladino.png`), Ranger (`ranger_icon.png`), Rogue (`ladro.png`), Warlock (`warlock_icon.png`).
* **Party Selection**: Expanded the Party Manager dropdown in the Dashboard (`/dashboard`) so you can assign any of these new icons to your companions.
* **Dynamic Profile Avatar**: Creating a character now automatically assigns their selected class icon as their profile avatar across the dashboard and Combat Tracker.

#### 3. Android Native PDF Export Fix
* **Bridge Integration**: Fixed the "Export to PDF" button on smartphones by detecting and invoking the custom native Java interface `window.NativePrint` defined in `MainActivity.java`. This bypasses external plugin limitations and opens the native Android Print Manager immediately.

#### 4. Mobile Compilation & Gradle Optimization
* **SDK Compatibility**: Set `compileSdkVersion` and `targetSdkVersion` to `35` (Android 15) in `variables.gradle` to compile using your local SDK.
* **Dependency Adjustment**: Downgraded `androidx.activity` and `androidx.core` versions to versions compatible with SDK 35, preventing Gradle compilation metadata checks from failing.
* **Java 17 Compatibility**: Set Java compatibility compile options to Java 17 globally in all modules (`capacitor-android`, `capacitor-app`, `capgo-capacitor-printer`, `capacitor-cordova-android-plugins`) to compile successfully with the OpenJDK 17 installed on your machine.
* **Capacitor Override**: Added a `compileOptions` Java 17 override block at the very bottom of `android/app/build.gradle` to prevent Capacitor CLI sync operations from overwriting Java compilation configurations.

---

## [Versione Italiana]

### Novità di Rilascio

#### 1. Riprogettazione Schermata di Creazione RPG Gotico (`/config`)
* **Visual Immersivo**: Riscritto il layout di creazione del personaggio in chiave dark fantasy. Le illustrazioni ad alta risoluzione sfumano sullo sfondo in base alla classe o razza attiva.
* **Sfondo Stregone e Fenice**: Integrato il tuo mago del fuoco con fenice (`stregone_bg.jpg`) come sfondo dedicato alla classe **Stregone**.
* **Intestazioni in Pietra e Gemme**: Implementata la targa superiore in stile pietra cesellata con bordi dorati e gemme luminescenti (**Zaffiro Blu** a sinistra, **Topazio Arancio** a destra) come da mockup.
* **Navigazione Interattiva**: Aggiunto lo scorrimento orizzontale (swipe tramite trascinamento dito/mouse con `framer-motion`) e frecce dorate ai lati della targa per scorrere classi e razze.
* **Dock di Selezione Rapida**: Inserito un dock di scorrimento con icone circolari dorate per saltare direttamente a qualsiasi razza/classe con un singolo tocco.
* **Pulsanti Prev/Prox Medievali**: I pulsanti in basso sono piastre ottagonali in pietra con gemme incorporate e retroazione visiva al tocco.

#### 2. Libreria Completa di Icone Avatar (13 Nuovi Asset)
Generate 13 icone avatar vettoriali in stile cartone animato (coerenti con `elfo.png` e `orco.png` con contorni neri marcati e colori piatti) salvate in `/public`:
* **Razze**: Nano (`nano.png`), Umano (`umano.png`), Gnomo (`gnomo.png`), Halfling (`halfling.png`), Tiefling (`tiefling.png`).
* **Classi**: Bardo (`bardo.png`), Chierico (`chierico.png`), Druido (`druido.png`), Monaco (`monaco.png`), Paladino (`paladino.png`), Ranger (`ranger_icon.png`), Ladro (`ladro.png`), Warlock (`warlock_icon.png`).
* **Selezione del Party**: Esteso il menu a discesa nel gestore dei compagni della Dashboard (`/dashboard`) per assegnare le nuove icone ai membri del party.
* **Avatar Profilo Dinamico**: La creazione della scheda salva ora l'icona della classe scelta come avatar del profilo nel Combat Tracker e nell'intestazione.

#### 3. Correzione Esportazione PDF su Smartphone
* **Integrazione Bridge Nativo**: Risolto il malfunzionamento del tasto "Esporta PDF" su smartphone. Il codice ora intercetta e invoca l'interfaccia Java nativa `window.NativePrint` (configurata in `MainActivity.java`), aprendo all'istante la stampante nativa di Android.

#### 4. Ottimizzazione Compilazione Mobile & Gradle
* **Compatibilità SDK**: Configurate `compileSdkVersion` e `targetSdkVersion` a `35` (Android 15) in `variables.gradle` per compilare usando il tuo SDK locale.
* **Allineamento Librerie**: Adeguate le dipendenze `androidx.activity` e `androidx.core` per supportare l'SDK 35 ed evitare blocchi di compilazione AAR.
* **Compatibilità Java 17**: Allineata la compilazione di tutti i moduli a Java 17 per utilizzare l'OpenJDK 17 installato sul tuo PC.
* **Override Capacitor**: Inserito un blocco di override a fondo pagina in `android/app/build.gradle` per impedire a Capacitor CLI di sovrascrivere le configurazioni del compilatore Java ad ogni sincronizzazione.
