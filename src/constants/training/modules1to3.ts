import { LocalizedText, TrainingModule } from "@/types/models";

const L = (en: string, hi: string, gu: string): LocalizedText => ({
  en,
  hi,
  gu,
});

export const MODULES_1_TO_3: TrainingModule[] = [
  // ==========================================================================
  // MODULE 1: RO PLANT BASICS, CORE DEFINITIONS & WATER FLOW SEQUENCE
  // ==========================================================================
  {
    moduleId: "mod_1",
    order: 1,
    icon: "water-outline",
    accent: "blue",
    badgeLabel: L("Module 1", "मॉड्यूल 1", "મોડ્યુલ 1"),
    title: L(
      "RO Plant Basics, Core Definitions & Water Flow Sequence",
      "RO प्लांट बेसिक्स, मुख्य परिभाषाएँ और पानी का प्रवाह क्रम",
      "RO પ્લાન્ટ બેઝિક્સ, મુખ્ય વ્યાખ્યાઓ અને પાણીનો પ્રવાહ ક્રમ",
    ),
    subtitle: L(
      "12 core terms, 12-stage RWT-to-TWT flow path, membrane limits & gauge reading",
      "12 मुख्य शब्द, RWT से TWT 12-चरण प्रवाह, मेम्ब्रेन सीमाएँ और मीटर पढ़ना",
      "12 મુખ્ય શબ્દો, RWT થી TWT 12-તબક્કાનો પ્રવાહ, મેમ્બ્રેન મર્યાદા અને મીટર વાંચન",
    ),
    sections: [
      {
        sectionId: "m1_safety_golden",
        title: L(
          "How to Use This Guide & Master Safety Rule",
          "इस गाइड का उपयोग और मुख्य सुरक्षा नियम",
          "આ ગાઇડનો ઉપયોગ અને મુખ્ય સુરક્ષા નિયમ",
        ),
        blocks: [
          {
            id: "m1_b1",
            type: "callout",
            tone: "danger",
            title: L(
              "CRITICAL SAFETY GOLDEN RULE",
              "अति आवश्यक सुरक्षा नियम",
              "અત્યંત મહત્વનો સુરક્ષા નિયમ",
            ),
            body: L(
              "NEVER bypass safety protections (Dry Run, Overload, Voltage Trip, SPP, LPS, or HPS) just to keep a tripping plant running. A trip is the LCM panel protecting an expensive motor or RO membrane from permanent damage. Always find and fix the physical root cause first.",
              "ट्रिप हो रहे प्लांट को चलाने के लिए कभी भी सुरक्षा प्रोटेक्शन (Dry Run, Overload, Voltage Trip, SPP, LPS या HPS) बायपास न करें। ट्रिप का मतलब है कि LCM पैनल महंगी मोटर या RO मेम्ब्रेन को बचा रहा है। हमेशा असली कारण खोजकर ठीक करें।",
              "ટ્રિપ થતા પ્લાન્ટને ચલાવવા માટે ક્યારેય સુરક્ષા પ્રોટેક્શન (Dry Run, Overload, Voltage Trip, SPP, LPS કે HPS) બાયપાસ ન કરો. ટ્રિપ એટલે LCM પેનલ મોંઘી મોટર કે RO મેમ્બ્રેનને બચાવી રહ્યું છે. હંમેશા સાચું કારણ શોધીને ઠીક કરો.",
            ),
          },
          {
            id: "m1_b2",
            type: "bullets",
            heading: L(
              "Supervisor & Worker Usage Rules",
              "सुपरवाइज़र और वर्कर के लिए निर्देश",
              "સુપરવાઇઝર અને વર્કર માટે સૂચનાઓ",
            ),
            items: [
              L(
                "Learn every pump, valve, electrical term, and panel option in plain language before touching settings.",
                "सेटिंग छूने से पहले हर पंप, वाल्व, इलेक्ट्रिकल शब्द और पैनल विकल्प का अर्थ समझें।",
                "સેટિંગ અડતા પહેલા દરેક પંપ, વાલ્વ, ઇલેક્ટ્રિકલ શબ્દ અને પેનલ વિકલ્પ સમજો.",
              ),
              L(
                "Never guess motor Amps or Voltage — always use the Motor Nameplate and the Module 5 Universal Formula (or the built-in LCM Calculator) before editing Password 007.",
                "मोटर एम्पीयर या वोल्टेज का अंदाज़ा न लगाएं — Password 007 बदलने से पहले हमेशा मोटर नेमप्लेट और मॉड्यूल 5 फ़ॉर्मूला (या LCM कैलकुलेटर) का उपयोग करें।",
                "મોટર એમ્પીયર કે વોલ્ટેજનો અંદાજ ન લગાવો — Password 007 બદલતા પહેલા હંમેશા મોટર નેમપ્લેટ અને મોડ્યુલ 5 ફોર્મ્યુલા (અથવા LCM કેલ્ક્યુલેટર) વાપરો.",
              ),
              L(
                "Record Amps, Voltage, Pressure, Flow, and TDS every shift using Maintenance Logs or printed Module 10 Logsheets.",
                "हर शिफ्ट में एम्पीयर, वोल्टेज, प्रेशर, फ्लो और TDS को मेंटेनेंस लॉग या प्रिंटेड मॉड्यूल 10 लॉगशीट में दर्ज करें।",
                "દરેક શિફ્ટમાં એમ્પીયર, વોલ્ટેજ, પ્રેશર, ફ્લો અને TDS ને મેન્ટેનન્સ લોગ અથવા પ્રિન્ટેડ મોડ્યુલ 10 લોગશીટમાં નોંધો.",
              ),
            ],
          },
        ],
      },
      {
        sectionId: "m1_terms",
        title: L(
          "1.1 Core RO Plant Terms (12 Plain-Language Definitions)",
          "1.1 RO प्लांट के 12 मुख्य शब्द (सरल परिभाषाएँ)",
          "1.1 RO પ્લાન્ટના 12 મુખ્ય શબ્દો (સરળ વ્યાખ્યાઓ)",
        ),
        blocks: [
          {
            id: "m1_kv_terms",
            type: "kv",
            rows: [
              {
                key: L(
                  "RO (Reverse Osmosis)",
                  "RO (रिवर्स ऑस्मोसिस)",
                  "RO (રિવર્સ ઓસ્મોસિસ)",
                ),
                value: L(
                  "High-pressure filtration forcing salty raw water through microscopic 0.0001-micron pores so pure water passes while dissolved salts, chemicals & bacteria are rejected.",
                  "उच्च दबाव वाली फ़िल्ट्रेशन प्रक्रिया जो खारे पानी को 0.0001 माइक्रोन मेम्ब्रेन से गुज़ारकर शुद्ध पानी अलग करती है और नमक, रसायन व बैक्टीरिया बाहर निकालती है।",
                  "ઊંચા દબાણની ફિલ્ટરેશન પ્રક્રિયા જે ખારા પાણીને 0.0001 માઇક્રોન મેમ્બ્રેનમાંથી પસાર કરી શુદ્ધ પાણી અલગ કરે છે અને ક્ષાર, કેમિકલ તથા બેક્ટેરિયા દૂર કરે છે.",
                ),
              },
              {
                key: L(
                  "Raw Water (Feed Water)",
                  "रॉ वॉटर (फीड वॉटर)",
                  "રો વોટર (ફીડ વોટર)",
                ),
                value: L(
                  "Untreated incoming borewell, tanker, or municipal water stored in the Raw Water Tank (RWT) before purification.",
                  "शुद्धिकरण से पहले रॉ वॉटर टैंक (RWT) में जमा बोरवेल, टैंकर या नगर पालिका का कच्चा पानी।",
                  "શુદ્ધિકરણ પહેલાં રો વોટર ટાંકી (RWT) માં સંગ્રહિત બોરવેલ, ટેન્કર અથવા પાલિકાનું કાચું પાણી.",
                ),
              },
              {
                key: L(
                  "Permeate (Pure / Product)",
                  "परमिएट (प्योर / प्रोडक्ट)",
                  "પરમીએટ (પ્યોર / પ્રોડક્ટ)",
                ),
                value: L(
                  "Clean, low-TDS drinking water passing through the RO membrane into the Treated Water Tank (TWT).",
                  "RO मेम्ब्रेन से निकला साफ, कम TDS वाला पीने योग्य शुद्ध पानी जो ट्रीटेड वॉटर टैंक (TWT) में जाता है।",
                  "RO મેમ્બ્રેનમાંથી નીકળેલું શુદ્ધ, ઓછા TDS વાળું પીવાનું પાણી જે ટ્રીટેડ વોટર ટાંકી (TWT) માં જાય છે.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "Reject (Waste / Brine)",
                  "रिजेक्ट (वेस्ट / ब्राइन)",
                  "રિજેક્ટ (વેસ્ટ / બ્રાઇન)",
                ),
                value: L(
                  "Concentrated salty water carrying rejected salts and dirt out to drain. Essential for membrane life — NEVER block completely.",
                  "खारा अपशिष्ट पानी जो मेम्ब्रेन से अलग हुए नमक और गंदगी को ड्रेन में बहाता है। इसे कभी पूरा बंद न करें।",
                  "ખારું વેસ્ટ પાણી જે મેમ્બ્રેનના ક્ષાર અને કચરાને ડ્રેનમાં બહાર કાઢે છે. તેને ક્યારેય પૂરું બંધ ન કરો.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "TDS (Total Dissolved Solids)",
                  "TDS (कुल घुले हुए लवण)",
                  "TDS (કુલ ઓગળેલા ક્ષાર)",
                ),
                value: L(
                  "Total dissolved salts/minerals measured in ppm. Raw water: 800–3000+ ppm; drinking RO target: 50–120 ppm.",
                  "पानी में घुले कुल नमक व खनिज (ppm में)। कच्चा पानी 800–3000+ ppm; पीने का RO लक्ष्य 50–120 ppm।",
                  "પાણીમાં ઓગળેલા કુલ ક્ષાર અને ખનિજ (ppm માં). કાચું પાણી 800–3000+ ppm; પીવાના RO પાણીનો લક્ષ્યાંક 50–120 ppm.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "Conductivity (µS/cm)",
                  "कंडक्टिविटी (µS/cm)",
                  "કન્ડક્ટિવિટી (µS/cm)",
                ),
                value: L(
                  "Measures how easily electricity passes through water. Roughly TDS (ppm) ≈ 50%–65% of Conductivity (µS/cm). Drinking plants track TDS.",
                  "पानी में बिजली कितनी आसानी से गुजरती है। लगभग TDS (ppm) ≈ कंडक्टिविटी का 50%–65%। पीने के प्लांट TDS दिखाते हैं।",
                  "પાણીમાં વીજળી કેટલી સરળતાથી પસાર થાય છે. આશરે TDS (ppm) ≈ કન્ડક્ટિવિટીના 50%–65%. પીવાના પ્લાન્ટ TDS દર્શાવે છે.",
                ),
              },
              {
                key: L(
                  "Pressure (kg/cm² / Bar / PSI)",
                  "प्रेशर (kg/cm² / Bar / PSI)",
                  "પ્રેશર (kg/cm² / Bar / PSI)",
                ),
                value: L(
                  "Water pushing force in pipes. 1 kg/cm² ≈ 1 Bar ≈ 14.5 PSI. Pre-treatment: 1.5–3 kg/cm²; RO membrane: 8–12 kg/cm².",
                  "पाइप में पानी का दबाव। 1 kg/cm² ≈ 1 Bar ≈ 14.5 PSI। प्री-ट्रीटमेंट: 1.5–3 kg/cm²; RO मेम्ब्रेन: 8–12 kg/cm²।",
                  "પાઇપમાં પાણીનું દબાણ. 1 kg/cm² ≈ 1 Bar ≈ 14.5 PSI. પ્રી-ટ્રીટમેન્ટ: 1.5–3 kg/cm²; RO મેમ્બ્રેન: 8–12 kg/cm².",
                ),
              },
              {
                key: L(
                  "Delta P (ΔP — Pressure Drop)",
                  "डेल्टा P (ΔP — प्रेशर अंतर)",
                  "ડેલ્ટા P (ΔP — પ્રેશર તફાવત)",
                ),
                value: L(
                  "Inlet Gauge minus Reject Gauge. Example: 9.5 - 8.5 = 1.0 kg/cm². If ΔP rises above 1.5–2.0 kg/cm², membrane is choking and needs CIP.",
                  "इनलेट गेज घटाव रिजेक्ट गेज। उदाहरण: 9.5 - 8.5 = 1.0 kg/cm²। यदि ΔP 1.5–2.0 kg/cm² से ऊपर जाए तो CIP वॉश जरूरी है।",
                  "ઇનલેટ ગેજ બાદબાકી રિજેક્ટ ગેજ. ઉદાહરણ: 9.5 - 8.5 = 1.0 kg/cm². જો ΔP 1.5–2.0 kg/cm² થી વધે તો CIP વોશ જરૂરી છે.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "Flow Rate (LPH & LPM)",
                  "फ्लो रेट (LPH और LPM)",
                  "ફ્લો રેટ (LPH અને LPM)",
                ),
                value: L(
                  "Liters Per Hour (LPH) or Liters Per Minute (LPM). Formula: LPH = LPM × 60 (e.g., 10 LPM = 600 LPH).",
                  "प्रति घंटा (LPH) या प्रति मिनट (LPM) पानी का बहाव। सूत्र: LPH = LPM × 60 (जैसे 10 LPM = 600 LPH)।",
                  "પ્રતિ કલાક (LPH) અથવા પ્રતિ મિનિટ (LPM) પાણીનો પ્રવાહ. સૂત્ર: LPH = LPM × 60 (દા.ત. 10 LPM = 600 LPH).",
                ),
              },
              {
                key: L(
                  "Scaling (Hard White Crust)",
                  "स्केलिंग (सफेद कठोर पपड़ी)",
                  "સ્કેલિંગ (સફેદ કઠણ ક્ષાર)",
                ),
                value: L(
                  "Hard Calcium, Magnesium, Silica mineral crust sticking on RO membrane sheets. Prevented by daily Antiscalant dosing & Auto Flush.",
                  "कैल्शियम, मैग्नीशियम और सिलिका की सफेद पपड़ी जो मेम्ब्रेन पर जमती है। रोज़ाना एंटीस्केलेंट डोज़िंग और ऑटो फ्लश से बचाव होता है।",
                  "કેલ્શિયમ, મેગ્નેશિયમ અને સિલિકાના સફેદ ક્ષાર જે મેમ્બ્રેન પર જામે છે. રોજ એન્ટિસ્કેલન્ટ ડોઝિંગ અને ઓટો ફ્લશથી બચાવ થાય છે.",
                ),
              },
              {
                key: L(
                  "Fouling / Biofilm (Slime)",
                  "फाउलिंग / बायोफिल्म (काई)",
                  "ફાઉલિંગ / બાયોફિલ્મ (ચીકાશ)",
                ),
                value: L(
                  "Sticky mud, algae, oil, or bacterial slime blocking filter pores & membranes. Prevented by PSF/ACF backwash, timely PP filter changes & Alkaline CIP.",
                  "चिपचिपी मिट्टी, काई, तेल या बैक्टीरिया की परत जो फिल्टर व मेम्ब्रेन बंद करती है। PSF/ACF बैकवॉश, समय पर PP बदलने और अल्कलाइन CIP से बचाव।",
                  "ચીકણી માટી, લીલ, તેલ કે બેક્ટેરિયાની પરત જે ફિલ્ટર અને મેમ્બ્રેન જામ કરે છે. PSF/ACF બેકવોશ, સમયસર PP બદલવા અને આલ્કલાઇન CIP થી બચાવ.",
                ),
              },
              {
                key: L("Chlorine Damage", "क्लोरीन क्षति", "ક્લોરિન નુકસાન"),
                value: L(
                  "Free chlorine (> 0.1 ppm) permanently burns polyamide RO membrane layers so TDS jumps forever. Healthy Activated Carbon (ACF) prevents this.",
                  "फ्री क्लोरीन (> 0.1 ppm) RO मेम्ब्रेन को हमेशा के लिए जला देता है जिससे TDS बढ़ जाता है। सही कार्बन फिल्टर (ACF) क्लोरीन हटाता है।",
                  "ફ્રી ક્લોરિન (> 0.1 ppm) RO મેમ્બ્રેનને કાયમી બાળી નાખે છે અને TDS વધી જાય છે. સ્વસ્થ કાર્બન ફિલ્ટર (ACF) ક્લોરિન દૂર કરે છે.",
                ),
                highlight: "danger",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m1_flow",
        title: L(
          "1.2 Complete 12-Stage Water Flow Sequence (LCM Mimic Order)",
          "1.2 पानी का पूरा 12-चरण प्रवाह क्रम (LCM पैनल मिमिक अनुसार)",
          "1.2 પાણીનો સંપૂર્ણ 12-તબક્કાનો પ્રવાહ ક્રમ (LCM પેનલ મિમિક મુજબ)",
        ),
        blocks: [
          {
            id: "m1_steps_flow",
            type: "steps",
            steps: [
              {
                title: L(
                  "1. RWT (Raw Water Tank) + Float Switch",
                  "1. RWT (रॉ वॉटर टैंक) + फ्लोट स्विच",
                  "1. RWT (રો વોટર ટાંકી) + ફ્લોટ સ્વિચ",
                ),
                detail: L(
                  "Stores incoming raw water. Cable float switch tells the LCM panel if tank is empty so pumps stop instead of running dry.",
                  "कच्चा पानी जमा करता है। टैंक खाली होने पर फ्लोट स्विच पैनल को सिग्नल देकर पंप बंद कर देता है।",
                  "કાચું પાણી સંગ્રહે છે. ટાંકી ખાલી થાય ત્યારે ફ્લોટ સ્વિચ પેનલને સિગ્નલ આપી પંપ બંધ કરી દે છે.",
                ),
              },
              {
                title: L(
                  '2. Inlet SV (1" Solenoid Valve)',
                  '2. इनलेट SV (1" सोलेनॉइड वाल्व)',
                  '2. ઇનલેટ SV (1" સોલેનોઇડ વાલ્વ)',
                ),
                detail: L(
                  "230V AC normally closed auto valve; opens when plant runs and shuts tight when OFF to stop gravity water wastage.",
                  "230V AC नॉर्मली क्लोज्ड ऑटो वाल्व; प्लांट चलने पर खुलता है और बंद होने पर पानी की बर्बादी रोकता है।",
                  "230V AC નોર્મલી ક્લોઝ્ડ ઓટો વાલ્વ; પ્લાન્ટ ચાલે ત્યારે ખુલે છે અને બંધ હોય ત્યારે પાણીનો બગાડ રોકે છે.",
                ),
              },
              {
                title: L(
                  "3. RWP (Raw Water Pump)",
                  "3. RWP (रॉ वॉटर पंप)",
                  "3. RWP (રો વોટર પંપ)",
                ),
                detail: L(
                  "1-Phase feed pump pushing water at 1.5–3 kg/cm² through Sand, Carbon, and Micron filters.",
                  "1-फेज़ फीड पंप जो 1.5–3 kg/cm² प्रेशर से पानी को सैंड, कार्बन और माइक्रोन फिल्टर से गुज़ारता है।",
                  "1-ફેઝ ફીડ પંપ જે 1.5–3 kg/cm² દબાણથી પાણીને સેન્ડ, કાર્બન અને માઇક્રોન ફિલ્ટરમાંથી પસાર કરે છે.",
                ),
              },
              {
                title: L(
                  "4. PSF (Pressure Sand Filter) + MPV",
                  "4. PSF (प्रेशर सैंड फिल्टर) + MPV",
                  "4. PSF (પ્રેશર સેન્ડ ફિલ્ટર) + MPV",
                ),
                detail: L(
                  "First FRP vessel with silica sand & graded pebbles trapping mud, clay, rust, and suspended dirt.",
                  "पहला FRP वेसल जिसमें सिलिका सैंड व पेबल्स होते हैं, जो मिट्टी, जंग और कचरा रोकते हैं।",
                  "પ્રથમ FRP વેસલ જેમાં સિલિકા સેન્ડ અને પેબલ્સ હોય છે, જે માટી, કાટ અને કચરો રોકે છે.",
                ),
              },
              {
                title: L(
                  "5. ACF (Activated Carbon Filter) + MPV",
                  "5. ACF (एक्टिवेटेड कार्बन फिल्टर) + MPV",
                  "5. ACF (એક્ટિવેટેડ કાર્બન ફિલ્ટર) + MPV",
                ),
                detail: L(
                  "Second FRP vessel with activated carbon removing free chlorine, bad smell, color, and organics.",
                  "दूसरा FRP वेसल जिसमें एक्टिवेटेड कार्बन होता है, जो क्लोरीन, बदबू और रंग हटाता है।",
                  "બીજું FRP વેસલ જેમાં એક્ટિવેટેડ કાર્બન હોય છે, જે ક્લોરિન, દુર્ગંધ અને રંગ દૂર કરે છે.",
                ),
              },
              {
                title: L(
                  "6. DP / DT (Antiscalant Dosing + Injection NRV)",
                  "6. DP / DT (एंटीस्केलेंट डोज़िंग + इंजेक्शन NRV)",
                  "6. DP / DT (એન્ટિસ્કેલન્ટ ડોઝિંગ + ઇન્જેક્શન NRV)",
                ),
                detail: L(
                  "Injects measured liquid Antiscalant drops so calcium/magnesium hardness salts stay dissolved and do not scale the membrane.",
                  "पाइप में एंटीस्केलेंट की सटीक बूंदें मिलाता है ताकि कठोर लवण मेम्ब्रेन पर पपड़ी न बनाएं।",
                  "પાઇપમાં એન્ટિસ્કેલન્ટના માપેલા ટીપાં ઉમેરે છે જેથી ક્ષાર મેમ્બ્રેન પર જામે નહીં.",
                ),
              },
              {
                title: L(
                  '7. MF (20" Big Blue 5-Micron Filter)',
                  '7. MF (20" बिग ब्लू 5-माइक्रोन फिल्टर)',
                  '7. MF (20" બિગ બ્લુ 5-માઇક્રોન ફિલ્ટર)',
                ),
                detail: L(
                  "Final 5-micron PP spun cartridge catching fine dust before HPP. If choked (brown/black), feed pressure drops and LPS trips.",
                  "HPP से पहले बारीक 5-माइक्रोन कचरा रोकता है। चोक (भूरा/काला) होने पर प्रेशर गिरता है और LPS ट्रिप करता है।",
                  "HPP પહેલાં બારીક 5-માઇક્રોન ધૂળ રોકે છે. ચોક (ભૂરો/કાળો) થાય તો પ્રેશર ઘટે છે અને LPS ટ્રિપ થાય છે.",
                ),
              },
              {
                title: L(
                  "8. LPS (Low Pressure Switch)",
                  "8. LPS (लो प्रेशर स्विच)",
                  "8. LPS (લો પ્રેશર સ્વિચ)",
                ),
                detail: L(
                  "Safety guard before HPP. Stops HPP immediately if inlet pressure drops below ~0.5–1.0 kg/cm² so HPP never runs dry.",
                  "HPP से पहले सुरक्षा स्विच। इनलेट प्रेशर ~0.5–1.0 kg/cm² से नीचे गिरने पर HPP को तुरंत बंद कर देता है।",
                  "HPP પહેલાં સુરક્ષા સ્વિચ. ઇનલેટ પ્રેશર ~0.5–1.0 kg/cm² થી નીચે જાય તો HPP ને તરત બંધ કરે છે.",
                ),
              },
              {
                title: L(
                  "9. HPP (High Pressure Pump)",
                  "9. HPP (हाई प्रेशर पंप)",
                  "9. HPP (હાઇ પ્રેશર પંપ)",
                ),
                detail: L(
                  "Vertical stainless steel multistage pump boosting pressure to 8–12 kg/cm² to push water through RO membranes.",
                  "वर्टिकल SS मल्टीस्टेज पंप जो RO मेम्ब्रेन से पानी निकालने के लिए 8–12 kg/cm² उच्च प्रेशर बनाता है।",
                  "વર્ટિકલ SS મલ્ટિસ્ટેજ પંપ જે RO મેમ્બ્રેનમાંથી પાણી પસાર કરવા 8–12 kg/cm² ઊંચું દબાણ બનાવે છે.",
                ),
              },
              {
                title: L(
                  "10. HPS (High Pressure Switch)",
                  "10. HPS (हाई प्रेशर स्विच)",
                  "10. HPS (હાઇ પ્રેશર સ્વિચ)",
                ),
                detail: L(
                  "Over-pressure guard on SS pipe after HPP. Trips plant immediately above ~15–16 kg/cm² to prevent bursting vessels or membranes.",
                  "HPP के बाद SS पाइप पर ओवर-प्रेशर गार्ड। ~15–16 kg/cm² से ऊपर जाते ही पंप बंद कर फटने से बचाता है।",
                  "HPP પછી SS પાઇપ પર ઓવર-પ્રેશર ગાર્ડ. ~15–16 kg/cm² થી ઉપર જતા તરત પંપ બંધ કરી ફાટતા બચાવે છે.",
                ),
              },
              {
                title: L(
                  "11. RO Module (4040 / 8040 Vessel & Membrane)",
                  "11. RO मॉड्यूल (4040 / 8040 वेसल और मेम्ब्रेन)",
                  "11. RO મોડ્યુલ (4040 / 8040 વેસલ અને મેમ્બ્રેન)",
                ),
                detail: L(
                  "Heart of the plant: separates pressurized water into Pure Permeate (center tube) and Salty Reject (outer flow).",
                  "प्लांट का मुख्य हिस्सा: पानी को प्योर परमिएट (सेंटर ट्यूब) और खारे रिजेक्ट (बाहरी बहाव) में बाँटता है।",
                  "પ્લાન્ટનું હૃદય: પાણીને પ્યોર પરમીએટ (સેન્ટર ટ્યુબ) અને ખારા રિજેક્ટ (બહારના પ્રવાહ) માં અલગ કરે છે.",
                ),
              },
              {
                title: L(
                  "12. Pure Line (TWT) & Reject / Flush Line (Drain)",
                  "12. प्योर लाइन (TWT) और रिजेक्ट / फ्लश लाइन (ड्रेन)",
                  "12. પ્યોર લાઇન (TWT) અને રિજેક્ટ / ફ્લશ લાઇન (ડ્રેન)",
                ),
                detail: L(
                  "Pure water passes Online TDS Probe, TDS Blending Valve, and Product Rotameter to TWT (with Full Float Switch). Reject passes Pressure Gauges, SS Reject Valve, FSV Auto-Flush bypass, and Reject Rotameter to drain.",
                  "प्योर पानी ऑनलाइन TDS सेंसर, TDS मिक्सिंग वाल्व व प्रोडक्ट रोटामीटर से TWT (फुल फ्लोट स्विच) में जाता है। रिजेक्ट पानी प्रेशर गेज, SS रिजेक्ट वाल्व, FSV और रिजेक्ट रोटामीटर से ड्रेन में जाता है।",
                  "પ્યોર પાણી ઓનલાઇન TDS સેન્સર, TDS મિક્સિંગ વાલ્વ અને પ્રોડક્ટ રોટામીટરથી TWT (ફુલ ફ્લોટ સ્વિચ) માં જાય છે. રિજેક્ટ પાણી પ્રેશર ગેજ, SS રિજેક્ટ વાલ્વ, FSV અને રિજેક્ટ રોટામીટરથી ડ્રેનમાં જાય છે.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m1_membrane_meters",
        title: L(
          "1.3 RO Membrane Limits & 1.4 Reading Rotameters / Gauges",
          "1.3 RO मेम्ब्रेन सीमाएँ और 1.4 रोटामीटर / प्रेशर गेज पढ़ना",
          "1.3 RO મેમ્બ્રેન મર્યાદા અને 1.4 રોટામીટર / પ્રેશર ગેજ વાંચન",
        ),
        blocks: [
          {
            id: "m1_mem_callout",
            type: "callout",
            tone: "info",
            title: L(
              "Membrane Protection Conditions (LCM Standard Limits)",
              "मेम्ब्रेन सुरक्षा मानक सीमाएँ",
              "મેમ્બ્રેન સુરક્ષા ધોરણ મર્યાદા",
            ),
            body: L(
              "• Free Chlorine: Must stay < 0.1 ppm (keep ACF healthy).\n• Water Temperature: Must stay < 45°C (FRP vessel max 49°C).\n• Safe Operating Pressure: 8–12 kg/cm² (never exceed 14 kg/cm² routinely; vessel max 300 PSI / 20.68 Bar).\n• Continuous Protection: Keep Antiscalant Dosing & FSV Auto Flush active daily.",
              "• फ्री क्लोरीन: हमेशा < 0.1 ppm (ACF स्वस्थ रखें)।\n• पानी का तापमान: हमेशा < 45°C (वेसल सीमा 49°C)।\n• सुरक्षित ऑपरेटिंग प्रेशर: 8–12 kg/cm² (सामान्य रूप से 14 kg/cm² से ऊपर न ले जाएं; वेसल मैक्स 300 PSI / 20.68 Bar)।\n• नियमित सुरक्षा: रोज़ाना एंटीस्केलेंट डोज़िंग और FSV ऑटो फ्लश चालू रखें।",
              "• ફ્રી ક્લોરિન: હંમેશા < 0.1 ppm (ACF સ્વસ્થ રાખો).\n• પાણીનું તાપમાન: હંમેશા < 45°C (વેસલ મર્યાદા 49°C).\n• સુરક્ષિત ઓપરેટિંગ પ્રેશર: 8–12 kg/cm² (સામાન્ય રીતે 14 kg/cm² થી ઉપર ન લઈ જાઓ; વેસલ મેક્સ 300 PSI / 20.68 Bar).\n• સતત સુરક્ષા: રોજ એન્ટિસ્કેલન્ટ ડોઝિંગ અને FSV ઓટો ફ્લશ ચાલુ રાખો.",
            ),
          },
          {
            id: "m1_meters_kv",
            type: "kv",
            heading: L(
              "How to Read Meters Accurately",
              "मीटर सही तरीके से कैसे पढ़ें",
              "મીટર ચોક્કસ રીતે કેવી રીતે વાંચવા",
            ),
            rows: [
              {
                key: L(
                  "Product (RO) Rotameter",
                  "प्रोडक्ट (RO) रोटामीटर",
                  "પ્રોડક્ટ (RO) રોટામીટર",
                ),
                value: L(
                  "Measures pure water LPH/LPM (~500 LPH on 500 LPH plant; ~1800 LPH on 2000 LPH plant). Always read eye-level along the TOP flat edge of the float. Clean green algae inside acrylic tube periodically.",
                  "शुद्ध पानी का LPH/LPM दिखाता है। हमेशा फ्लोट के ऊपरी समतल किनारे (TOP edge) से पढ़ें। ट्यूब के अंदर हरी काई समय-समय पर साफ करें।",
                  "શુદ્ધ પાણીનો LPH/LPM બતાવે છે. હંમેશા ફ્લોટની ઉપરની સપાટ ધાર (TOP edge) થી વાંચો. ટ્યુબની અંદરની લીલ સમયાંતરે સાફ કરો.",
                ),
              },
              {
                key: L(
                  "Reject Rotameter",
                  "रिजेक्ट रोटामीटर",
                  "રિજેક્ટ રોટામીટર",
                ),
                value: L(
                  "Measures drain flow (e.g., up to 1200 LPH on 500 LPH plant or ~3700–3800 LPH on 2000 LPH plant). Never choke reject too low just to save water — low reject causes rapid membrane scaling.",
                  "ड्रेन में जाने वाला वेस्ट फ्लो दिखाता है। पानी बचाने के चक्कर में रिजेक्ट बहुत कम न करें — इससे मेम्ब्रेन जल्दी खराब होती है।",
                  "ડ્રેનમાં જતું વેસ્ટ પાણી બતાવે છે. પાણી બચાવવા માટે રિજેક્ટ ખૂબ ઓછું ન કરો — તેનાથી મેમ્બ્રેન ઝડપથી ખરાબ થાય છે.",
                ),
              },
              {
                key: L(
                  "Pre-Membrane (Inlet) Gauge",
                  "प्री-मेम्ब्रेन (इनलेट) गेज",
                  "પ્રી-મેમ્બ્રેન (ઇનલેટ) ગેજ",
                ),
                value: L(
                  "0–21 kg/cm² (0–300 PSI) glycerin dial gauge showing pressure entering RO membrane (~9–11 kg/cm²). Sudden +15–20% jump means reject valve too tight or membrane choking.",
                  "0–21 kg/cm² ग्लिसरीन गेज जो मेम्ब्रेन में जाने वाला प्रेशर (~9–11 kg/cm²) दिखाता है। अचानक 15–20% बढ़ोतरी चोकिंग या टाइट वाल्व का संकेत है।",
                  "0–21 kg/cm² ગ્લિસરીન ગેજ જે મેમ્બ્રેનમાં પ્રવેશતું દબાણ (~9–11 kg/cm²) બતાવે છે. અચાનક 15–20% વધારો ચોકિંગ કે ટાઇટ વાલ્વનો સંકેત છે.",
                ),
              },
              {
                key: L(
                  "Post-Membrane (Reject) Gauge",
                  "पोस्ट-मेम्ब्रेन (रिजेक्ट) गेज",
                  "પોસ્ટ-મેમ્બ્રેન (રિજેક્ટ) ગેજ",
                ),
                value: L(
                  "0–21 kg/cm² gauge showing pressure exiting membrane (~8–10 kg/cm²). Subtract Reject from Inlet = Delta P (ΔP). Schedule CIP if ΔP > 1.5–2.0 kg/cm².",
                  "मेम्ब्रेन से बाहर निकलने वाला प्रेशर (~8–10 kg/cm²) दिखाता है। इनलेट - रिजेक्ट = Delta P। यदि ΔP > 1.5–2.0 kg/cm² हो तो CIP करें।",
                  "મેમ્બ્રેનમાંથી બહાર નીકળતું દબાણ (~8–10 kg/cm²) બતાવે છે. ઇનલેટ - રિજેક્ટ = Delta P. જો ΔP > 1.5–2.0 kg/cm² હોય તો CIP કરો.",
                ),
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 2: COMPLETE DEVICE, VALVE & SPARE-PART DIRECTORY
  // ==========================================================================
  {
    moduleId: "mod_2",
    order: 2,
    icon: "hardware-chip-outline",
    accent: "teal",
    badgeLabel: L("Module 2", "मॉड्यूल 2", "મોડ્યુલ 2"),
    title: L(
      "Complete Device, Valve & Spare-Part Directory",
      "संपूर्ण डिवाइस, वाल्व और स्पेयर-पार्ट निर्देशिका",
      "સંપૂર્ણ ડિવાઇસ, વાલ્વ અને સ્પેર-પાર્ટ ડિરેક્ટરી",
    ),
    subtitle: L(
      "All 22 commercial RO components, 4 store consumables & 4 domestic RO stages",
      "सभी 22 कमर्शियल RO पार्ट्स, 4 स्टोर कंज्यूमेबल और 4 डोमेस्टिक स्टेज",
      "બધા 22 કોમર્શિયલ RO પાર્ટ્સ, 4 સ્ટોર કન્ઝ્યુમેબલ અને 4 ડોમેસ્ટિક સ્ટેજ",
    ),
    sections: [
      {
        sectionId: "m2_comm_1_11",
        title: L(
          "2.1 Commercial RO Devices (Parts 1 to 11 — Intake to Switches)",
          "2.1 कमर्शियल RO डिवाइस (भाग 1 से 11 — पैनल से स्विच तक)",
          "2.1 કોમર્શિયલ RO ડિવાઇસ (ભાગ 1 થી 11 — પેનલથી સ્વિચ સુધી)",
        ),
        blocks: [
          {
            id: "m2_kv_1",
            type: "kv",
            rows: [
              {
                key: L(
                  "1. Automatic RO Control Panel (RO Board)",
                  "1. ऑटोमैटिक RO कंट्रोल पैनल (RO बोर्ड)",
                  "1. ઓટોમેટિક RO કંટ્રોલ પેનલ (RO બોર્ડ)",
                ),
                value: L(
                  "LCM Intelligent RO Controller (1:3 & 1:1). 16×2 LCD + 7 LEDs. Manages auto start/stop, flushing, amps, voltage, SPP & floats. Always run in AUTO; keep water off face.",
                  "LCM इंटेलिजेंट कंट्रोलर (1:3 व 1:1)। 16×2 LCD + 7 LED। ऑटो स्टार्ट/स्टॉप, फ्लश, एम्प, वोल्टेज, SPP व फ्लोट नियंत्रित करता है। हमेशा AUTO में चलाएं; पानी के छींटों से बचाएं।",
                  "LCM ઇન્ટેલિજન્ટ કંટ્રોલર (1:3 અને 1:1). 16×2 LCD + 7 LED. ઓટો સ્ટાર્ટ/સ્ટોપ, ફ્લશ, એમ્પ, વોલ્ટેજ, SPP અને ફ્લોટ સંભાળે છે. હંમેશા AUTO માં ચલાવો; પાણીના છાંટાથી બચાવો.",
                ),
              },
              {
                key: L(
                  "2. Raw Water Pump — RWP (Feed Pump)",
                  "2. रॉ वॉटर पंप — RWP (फीड पंप)",
                  "2. રો વોટર પંપ — RWP (ફીડ પંપ)",
                ),
                value: L(
                  "C.R.I. DORA 50 (0.5 HP 1-Ph, 240V, Max 2.5A) / ALGO / 1 HP. Pushes water at 2–3 kg/cm² through PSF/ACF/MF. Consumables: seal, capacitor. Check leaks, suction air & heat daily.",
                  "C.R.I. DORA 50 (0.5 HP 1-Ph, 240V, Max 2.5A) / ALGO / 1 HP। 2–3 kg/cm² पर पानी फिल्टर से गुज़ारता है। रोज़ लीकेज, एयर लीक और हीट जांचें।",
                  "C.R.I. DORA 50 (0.5 HP 1-Ph, 240V, Max 2.5A) / ALGO / 1 HP. 2–3 kg/cm² પર પાણી ફિલ્ટરમાંથી પસાર કરે છે. રોજ લીકેજ, એર લીક અને ગરમી તપાસો.",
                ),
              },
              {
                key: L(
                  "3. FRP Pressure Sand Filter — PSF",
                  "3. FRP प्रेशर सैंड फिल्टर — PSF",
                  "3. FRP પ્રેશર સેન્ડ ફિલ્ટર — PSF",
                ),
                value: L(
                  "LCM FRP Vessel 1248/1354 (Max 10 Bar). Filled with silica sand & graded pebbles to trap mud & silt. Backwash & Rinse daily or every 8–10 running hours.",
                  "LCM FRP वेसल 1248/1354 (मैक्स 10 Bar)। सिलिका सैंड व पेबल्स से मिट्टी-गाद रोकता है। रोज़ या हर 8–10 घंटे पर बैकवॉश व रिंस करें।",
                  "LCM FRP વેસલ 1248/1354 (મેક્સ 10 Bar). સિલિકા સેન્ડ અને પેબલ્સથી માટી-કાદવ રોકે છે. રોજ અથવા દર 8–10 કલાકે બેકવોશ અને રિન્સ કરો.",
                ),
              },
              {
                key: L(
                  "4. FRP Activated Carbon Filter — ACF",
                  "4. FRP एक्टिवेटेड कार्बन फिल्टर — ACF",
                  "4. FRP એક્ટિવેટેડ કાર્બન ફિલ્ટર — ACF",
                ),
                value: L(
                  "LCM FRP Vessel 1248/1354 (Max 10 Bar). Activated carbon removes chlorine, odor, color & organics. Exhausted carbon lets chlorine burn RO membranes.",
                  "LCM FRP वेसल 1248/1354। एक्टिवेटेड कार्बन क्लोरीन, गंध व रंग हटाता है। खराब कार्बन से क्लोरीन मेम्ब्रेन जला देता है।",
                  "LCM FRP વેસલ 1248/1354. એક્ટિવેટેડ કાર્બન ક્લોરિન, દુર્ગંધ અને રંગ દૂર કરે છે. ખરાબ કાર્બનથી ક્લોરિન મેમ્બ્રેન બાળી નાખે છે.",
                ),
              },
              {
                key: L(
                  "5. Automatic Multiport Valve — Auto MPV",
                  "5. ऑटोमैटिक मल्टीपोर्ट वाल्व — Auto MPV",
                  "5. ઓટોમેટિક મલ્ટિપોર્ટ વાલ્વ — Auto MPV",
                ),
                value: L(
                  "RX DICOM (Runxin New F204Q2/F204Q4). Auto Service, Backwash & Fast Rinse timer (H = Hours, O = Min). Hold ▲+▼ 5s to unlock. Interlock with LCM Pwd 123 ON.",
                  "RX DICOM (Runxin New F204Q2/F204Q4)। ऑटो सर्विस, बैकवॉश व रिंस टाइमर। अनलॉक हेतु ▲+▼ 5 सेकंड दबाएं। LCM Pwd 123 ON रखें।",
                  "RX DICOM (Runxin New F204Q2/F204Q4). ઓટો સર્વિસ, બેકવોશ અને રિન્સ ટાઇમર. અનલોક માટે ▲+▼ 5 સેકન્ડ દબાવો. LCM Pwd 123 ON રાખો.",
                ),
              },
              {
                key: L(
                  "6. Manual Multiport Valve — Manual MPV",
                  "6. मैनुअल मल्टीपोर्ट वाल्व — Manual MPV",
                  "6. મેન્યુઅલ મલ્ટિપોર્ટ વાલ્વ — Manual MPV",
                ),
                value: L(
                  "LEXCRU Front-Facing 3-Way ABS Valve (FILTER, BACKWASH, RINSE). Consumable: Spider Gasket. GOLDEN RULE: ALWAYS switch OFF RWP before turning blue lever.",
                  "LEXCRU 3-वे वाल्व (FILTER, BACKWASH, RINSE)। स्वर्णिम नियम: नीला लीवर घुमाने से पहले हमेशा RWP बंद करें।",
                  "LEXCRU 3-વે વાલ્વ (FILTER, BACKWASH, RINSE). સુવર્ણ નિયમ: બ્લુ લીવર ફેરવતા પહેલા હંમેશા RWP બંધ કરો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "7. Electronic Dosing Pump (DP) & Tank (DT)",
                  "7. इलेक्ट्रॉनिक डोज़िंग पंप (DP) व टैंक (DT)",
                  "7. ઇલેક્ટ્રોનિક ડોઝિંગ પંપ (DP) અને ટાંકી (DT)",
                ),
                value: L(
                  "Initiative e-dose (30W, IP65, Max 4 kg/cm², 1.5–10 LPH, 0–100% dial). Injects RO Antiscalant. Never run DT dry; confirm steady 'tick-tick' & red pulse LED.",
                  "Initiative e-dose (30W, IP65, 0–100% डायल)। एंटीस्केलेंट मिलाता है। DT कभी खाली न होने दें; 'टिक-टिक' आवाज़ व लाल पल्स LED जांचें।",
                  "Initiative e-dose (30W, IP65, 0–100% ડાયલ). એન્ટિસ્કેલન્ટ ઉમેરે છે. DT ક્યારેય ખાલી ન થવા દો; 'ટિક-ટિક' અવાજ અને લાલ પલ્સ LED તપાસો.",
                ),
              },
              {
                key: L(
                  "8. Dosing Injection Check Valve (NRV)",
                  "8. डोज़िंग इंजेक्शन चेक वाल्व (NRV)",
                  "8. ડોઝિંગ ઇન્જેક્શન ચેક વાલ્વ (NRV)",
                ),
                value: L(
                  "PP/PVC Hex Compression NRV (4×6 / 6×8 mm tube in UPVC Tee). Stops feed water backflow. If pump clicks but chemical doesn't move, soak NRV in warm water. Hand-tighten only.",
                  "PP/PVC वन-वे वाल्व जो फीड पानी को डोज़िंग टैंक में वापस जाने से रोकता है। चोक होने पर गुनगुने पानी में भिगोकर साफ करें। केवल हाथ से कसें।",
                  "PP/PVC વન-વે વાલ્વ જે ફીડ પાણીને ડોઝિંગ ટાંકીમાં પાછું જતા રોકે છે. ચોક થાય તો હુંફાળા પાણીમાં પલાળીને સાફ કરો. ફક્ત હાથથી જ કસો.",
                ),
              },
              {
                key: L(
                  '9. 20" Big Blue Micron Filter Housing (MF)',
                  '9. 20" बिग ब्लू माइक्रोन फिल्टर हाउसिंग (MF)',
                  '9. 20" બિગ બ્લુ માઇક્રોન ફિલ્ટર હાઉસિંગ (MF)',
                ),
                value: L(
                  'Holds 20"×4.5" 5-Micron PP Spun cartridge. Press red air-release button after cartridge change. Replace when brown/black — NEVER wash and reuse.',
                  '20"×4.5" 5-माइक्रोन PP स्पन कार्ट्रिज रखता है। बदलने के बाद लाल बटन दबाकर हवा निकालें। भूरा/काला होने पर नया लगाएं — धोकर दोबारा न लगाएं।',
                  '20"×4.5" 5-માઇક્રોન PP સ્પન કાર્ટ્રિજ રાખે છે. બદલ્યા પછી લાલ બટન દબાવી હવા કાઢો. ભૂરો/કાળો થાય તો નવો લગાવો — ધોઈને ફરી ન વાપરો.',
                ),
              },
              {
                key: L(
                  "10. Low Pressure Switch (LPS)",
                  "10. लो प्रेशर स्विच (LPS)",
                  "10. લો પ્રેશર સ્વિચ (LPS)",
                ),
                value: L(
                  "LEFOO LF5508 white box on HPP inlet. Trips HPP if feed pressure < ~0.5–1.0 kg/cm². Never bypass in Pwd 234; internal screw is technician-only.",
                  "LEFOO LF5508 स्विच। इनलेट प्रेशर ~0.5–1.0 kg/cm² से कम होने पर HPP रोकता है। Pwd 234 में कभी बंद न करें।",
                  "LEFOO LF5508 સ્વિચ. ઇનલેટ પ્રેશર ~0.5–1.0 kg/cm² થી ઓછું થાય તો HPP બંધ કરે છે. Pwd 234 માં ક્યારેય બંધ ન કરો.",
                ),
              },
              {
                key: L(
                  "11. High Pressure Switch (HPS)",
                  "11. हाई प्रेशर स्विच (HPS)",
                  "11. હાઇ પ્રેશર સ્વિચ (HPS)",
                ),
                value: L(
                  "LEFOO High Pressure Control on SS pipe after HPP. Trips HPP above ~15–16 kg/cm² so pipes & FRP vessels never burst. Never turn OFF in Pwd 234.",
                  "HPP के बाद SS पाइप पर लगा स्विच। ~15–16 kg/cm² से अधिक प्रेशर पर तुरंत HPP रोकता है। Pwd 234 में कभी बंद न करें।",
                  "HPP પછી SS પાઇપ પર લાગેલ સ્વિચ. ~15–16 kg/cm² થી વધુ દબાણ પર તરત HPP બંધ કરે છે. Pwd 234 માં ક્યારેય બંધ ન કરો.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m2_comm_12_22",
        title: L(
          "2.1 Commercial RO Devices (Parts 12 to 22 — HPP to Sensors)",
          "2.1 कमर्शियल RO डिवाइस (भाग 12 से 22 — HPP से सेंसर तक)",
          "2.1 કોમર્શિયલ RO ડિવાઇસ (ભાગ 12 થી 22 — HPP થી સેન્સર સુધી)",
        ),
        blocks: [
          {
            id: "m2_kv_2",
            type: "kv",
            rows: [
              {
                key: L(
                  "12. Industrial Cable Float Switch (Floaty)",
                  "12. इंडस्ट्रियल केबल फ्लोट स्विच (फ्लोटी)",
                  "12. ઇન્ડસ્ટ્રિયલ કેબલ ફ્લોટ સ્વિચ (ફ્લોટી)",
                ),
                value: L(
                  "LEXCRU Sealed PP Float (NO/NC + Black Counterweight). Stops pumps on RWT empty & stops plant on TWT full. Set counterweight 15–30 cm from bulb; keep cable untangled.",
                  "LEXCRU वॉटरप्रूफ फ्लोट स्विच। RWT खाली होने और TWT भरने पर पंप बंद करता है। वेट को फ्लोट से 15–30 सेमी दूर सेट करें।",
                  "LEXCRU વોટરપ્રૂફ ફ્લોટ સ્વિચ. RWT ખાલી થાય અને TWT ભરાય ત્યારે પંપ બંધ કરે છે. વેઇટને ફ્લોટથી 15–30 સેમી દૂર સેટ કરો.",
                ),
              },
              {
                key: L(
                  "13. High Pressure Pump — HPP (Vertical Pump)",
                  "13. हाई प्रेशर पंप — HPP (वर्टिकल पंप)",
                  "13. હાઇ પ્રેશર પંપ — HPP (વર્ટિકલ પંપ)",
                ),
                value: L(
                  "C.R.I. 2 HP 3-Ph / Lubi LCR-4 / Lubi LCR500152211 (1.5 HP 1-Ph) / Grundfos. Generates 8–14 kg/cm². NEVER run dry; monitor amps, vibration, seal drips & 3-Ph rotation arrow.",
                  "C.R.I. 2 HP 3-Ph / Lubi LCR-4 / Lubi 1.5 HP 1-Ph। 8–14 kg/cm² प्रेशर बनाता है। कभी सूखा न चलाएं; एम्प, कंपन, सील लीकेज व 3-फेज़ दिशा जांचें।",
                  "C.R.I. 2 HP 3-Ph / Lubi LCR-4 / Lubi 1.5 HP 1-Ph. 8–14 kg/cm² દબાણ બનાવે છે. ક્યારેય સૂકો ન ચલાવો; એમ્પ, વાઇબ્રેશન, સીલ લીકેજ અને 3-ફેઝ દિશા તપાસો.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "14. Industrial FRP RO Vessel — 8040",
                  "14. इंडस्ट्रियल FRP RO वेसल — 8040",
                  "14. ઇન્ડસ્ટ્રિયલ FRP RO વેસલ — 8040",
                ),
                value: L(
                  "LCM Industrial FRP 8040 Side-Port (300 PSI / 20.68 Bar, -7°C to 49°C, SS Victaulic couplings). For 1000–2000+ LPH plants. DANGER: Never open end-caps under pressure; use food-grade silicone on O-rings.",
                  "LCM FRP 8040 वेसल (300 PSI, 1000–2000+ LPH)। खतरा: प्रेशर रहते कभी एंड-कैप न खोलें; O-रिंग पर केवल फूड-ग्रेड सिलिकॉन लगाएं।",
                  "LCM FRP 8040 વેસલ (300 PSI, 1000–2000+ LPH). જોખમ: દબાણ હોય ત્યારે ક્યારેય એન્ડ-કેપ ન ખોલો; O-રિંગ પર ફક્ત ફૂડ-ગ્રેડ સિલિકોન લગાવો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "15. Commercial FRP RO Housing — 4040",
                  "15. कमर्शियल FRP RO हाउसिंग — 4040",
                  "15. કોમર્શિયલ FRP RO હાઉસિંગ — 4040",
                ),
                value: L(
                  "UKL / LCM FRP 4040 End-Port (300 PSI) for 250–500 LPH commercial plants. Inspect end-caps weekly for weeping drips or white salt crust.",
                  "UKL / LCM FRP 4040 हाउसिंग (250–500 LPH प्लांट)। हर सप्ताह एंड-कैप पर पानी टपकने या सफेद नमक जमने की जांच करें।",
                  "UKL / LCM FRP 4040 હાઉસિંગ (250–500 LPH પ્લાન્ટ). દર અઠવાડિયે એન્ડ-કેપ પર ટપકતું પાણી કે સફેદ ક્ષાર તપાસો.",
                ),
              },
              {
                key: L(
                  '16. 1" Solenoid Valve — Inlet SV & FSV',
                  '16. 1" सोलेनॉइड वाल्व — इनलेट SV व FSV',
                  '16. 1" સોલેનોઇડ વાલ્વ — ઇનલેટ SV અને FSV',
                ),
                value: L(
                  'LCM / Uflow 1" 230V AC, 8W, IP65, NC (0–7 Bar). Inlet SV stops raw waste when OFF; FSV auto-flushes membrane. Disconnect 230V power before opening 4 bolts to clean grit under diaphragm.',
                  'LCM / Uflow 1" 230V AC NC वाल्व। इनलेट SV पानी बर्बादी रोकता है; FSV ऑटो फ्लश करता है। साफ करने के लिए 4 बोल्ट खोलने से पहले 230V पावर बंद करें।',
                  'LCM / Uflow 1" 230V AC NC વાલ્વ. ઇનલેટ SV પાણીનો બગાડ રોકે છે; FSV ઓટો ફ્લશ કરે છે. સાફ કરવા 4 બોલ્ટ ખોલતા પહેલા 230V પાવર બંધ કરો.',
                ),
              },
              {
                key: L(
                  "17. SS Reject Pressure Control Valve (Wheel Valve)",
                  "17. SS रिजेक्ट प्रेशर कंट्रोल वाल्व (व्हील वाल्व)",
                  "17. SS રિજેક્ટ પ્રેશર કંટ્રોલ વાલ્વ (વ્હીલ વાલ્વ)",
                ),
                value: L(
                  "SS 304/316 Blue-Handwheel Globe/Needle Valve on Reject line. Sets 8–12 kg/cm² pressure & Product/Reject balance. NEVER close fully while HPP runs; NEVER throttle pure Product line.",
                  "SS नीले व्हील वाला रिजेक्ट वाल्व। 8–12 kg/cm² प्रेशर सेट करता है। HPP चलते समय पूरा बंद न करें और कभी प्योर पानी की लाइन न दबाएं।",
                  "SS બ્લુ વ્હીલ વાળો રિજેક્ટ વાલ્વ. 8–12 kg/cm² પ્રેશર સેટ કરે છે. HPP ચાલુ હોય ત્યારે પૂરો બંધ ન કરો અને ક્યારેય પ્યોર પાણીની લાઇન દબાવો નહીં.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "18. TDS Blending / Mixing Valve",
                  "18. TDS ब्लेंडिंग / मिक्सिंग वाल्व",
                  "18. TDS બ્લેન્ડિંગ / મિક્સિંગ વાલ્વ",
                ),
                value: L(
                  "Brass Tee + Push-Fit Elbows + Blue-Knob Needle Valve. Tunes drinking TDS (50–120 ppm). Adjust slowly & check with handheld TDS meter. Keep CLOSED if raw water has bacteria/heavy metals.",
                  "पीने का TDS (50–120 ppm) सेट करने का नीला नॉब। धीरे घुमाएं और हैंडहेल्ड TDS मीटर से जांचें। दूषित पानी होने पर पूरा बंद रखें।",
                  "પીવાનો TDS (50–120 ppm) સેટ કરવાનો બ્લુ નોબ. ધીમે ફેરવો અને હેન્ડહેલ્ડ TDS મીટરથી તપાસો. દૂષિત પાણી હોય તો પૂરો બંધ રાખો.",
                ),
              },
              {
                key: L(
                  '19. 3/4" Metal Lever Ball Valve',
                  '19. 3/4" मेटल लीवर बॉल वाल्व',
                  '19. 3/4" મેટલ લીવર બોલ વાલ્વ',
                ),
                value: L(
                  'SS/Brass DN20 (3/4") Quarter-Turn Valve (PTFE Seat). Fast isolation or CIP bypass. Keep ONLY fully OPEN or fully CLOSED — never half-open for high-pressure throttling.',
                  "DN20 क्वार्टर-टर्न ऑन-ऑफ वाल्व। केवल पूरा खुला या पूरा बंद रखें — आधा खुला रखने से टेफ्लॉन सीट खराब हो जाती है।",
                  "DN20 ક્વાર્ટર-ટર્ન ઓન-ઓફ વાલ્વ. ફક્ત પૂરો ખુલ્લો અથવા પૂરો બંધ રાખો — અડધો ખુલ્લો રાખવાથી ટેફલોન સીટ ખરાબ થાય છે.",
                ),
              },
              {
                key: L(
                  "20. Acrylic Panel-Mount Rotameters",
                  "20. एक्रिलिक पैनल रोटामीटर (फ्लो मीटर)",
                  "20. એક્રેલિક પેનલ રોટામીટર (ફ્લો મીટર)",
                ),
                value: L(
                  "LEXCRU / LCM 15P10 (600 LPH) & 15P20 (1200 LPH) / 500–5000 LPH. Displays live Pure & Reject LPH/LPM. Read TOP flat edge of float; clean green algae periodically.",
                  "लाइव प्योर और रिजेक्ट LPH/LPM दिखाता है। फ्लोट के ऊपरी समतल किनारे से पढ़ें और अंदर जमी काई साफ करते रहें।",
                  "લાઇવ પ્યોર અને રિજેક્ટ LPH/LPM બતાવે છે. ફ્લોટની ઉપરની ધારથી વાંચો અને અંદરની લીલ સાફ કરતા રહો.",
                ),
              },
              {
                key: L(
                  "21. Glycerin-Filled Pressure Gauges",
                  "21. ग्लिसरीन-भरे प्रेशर गेज",
                  "21. ગ્લિસરીન-ભરેલા પ્રેશર ગેજ",
                ),
                value: L(
                  "SS 304 Dual-Scale (0–21 kg/cm² Membrane & 0–7 kg/cm² Pre-Filter). Compare Inlet vs. Reject gauge daily — schedule CIP if ΔP > 1.5–2.0 kg/cm².",
                  "0–21 kg/cm² मेम्ब्रेन व 0–7 kg/cm² प्री-फिल्टर डायल गेज। रोज़ इनलेट व रिजेक्ट का अंतर (ΔP) जांचें — 1.5–2.0 kg/cm² से ज्यादा होने पर CIP करें।",
                  "0–21 kg/cm² મેમ્બ્રેન અને 0–7 kg/cm² પ્રી-ફિલ્ટર ડાયલ ગેજ. રોજ ઇનલેટ અને રિજેક્ટનો તફાવત (ΔP) જુઓ — 1.5–2.0 kg/cm² થી વધુ હોય તો CIP કરો.",
                ),
              },
              {
                key: L(
                  "22. Online TDS / Conductivity Probe",
                  "22. ऑनलाइन TDS / कंडक्टिविटी सेंसर",
                  "22. ઓનલાઇન TDS / કન્ડક્ટિવિટી સેન્સર",
                ),
                value: L(
                  '1/2" BSP 2-Electrode probe in UPVC SCH-80 Tee wired to LCM LCD. Gently wipe metal pins every 3–6 months with mild citric acid (never scrape). Cross-check with handheld meter.',
                  "UPVC टी में लगा ऑनलाइन TDS सेंसर। हर 3–6 महीने में मेटल पिन को हल्के सिट्रिक एसिड से साफ करें (चाकू से न खुरचें)। हैंडहेल्ड मीटर से मिलान करें।",
                  "UPVC ટી માં લાગેલ ઓનલાઇન TDS સેન્સર. દર 3–6 મહિને મેટલ પિનને હળવા સાઇટ્રિક એસિડથી સાફ કરો (ચપ્પુથી ન ખોતરો). હેન્ડહેલ્ડ મીટરથી સરખાવો.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m2_consumables_domestic",
        title: L(
          "2.2 Store Consumables (4) & Domestic RO Stages (4)",
          "2.2 स्टोर कंज्यूमेबल्स (4) और डोमेस्टिक RO स्टेज (4)",
          "2.2 સ્ટોર કન્ઝ્યુમેબલ્સ (4) અને ડોમેસ્ટિક RO સ્ટેજ (4)",
        ),
        blocks: [
          {
            id: "m2_kv_cons",
            type: "kv",
            rows: [
              {
                key: L(
                  '20" Big Blue 5-Micron PP Spun (Min Stock: 10 Pcs)',
                  '20" बिग ब्लू 5-माइक्रोन PP स्पन (मिन स्टॉक: 10)',
                  '20" બિગ બ્લુ 5-માઇક્રોન PP સ્પન (મિન સ્ટોક: 10)',
                ),
                value: L(
                  '20"×4.5" food-grade polypropylene. Replace every 15–30 days or immediately when brown/choked/LP trips.',
                  '20"×4.5" फूड-ग्रेड PP। हर 15–30 दिन में या भूरा/चोक/LP ट्रिप होने पर तुरंत बदलें।',
                  '20"×4.5" ફૂડ-ગ્રેડ PP. દર 15–30 દિવસે અથવા ભૂરો/ચોક/LP ટ્રિપ થાય ત્યારે તરત બદલો.',
                ),
              },
              {
                key: L(
                  "4040 Commercial RO Membrane (Min Stock: 2 Pcs)",
                  "4040 कमर्शियल RO मेम्ब्रेन (मिन स्टॉक: 2)",
                  "4040 કોમર્શિયલ RO મેમ્બ્રેન (મિન સ્ટોક: 2)",
                ),
                value: L(
                  '4"×40" BW-4040, 250 LPH per element, 99% salt rejection. Used in 250–500 LPH commercial plants.',
                  '4"×40" BW-4040, 250 LPH प्रति एलिमेंट, 99% सॉल्ट रिजेक्शन (250–500 LPH प्लांट)।',
                  '4"×40" BW-4040, 250 LPH પ્રતિ એલિમેન્ટ, 99% સોલ્ટ રિજેક્શન (250–500 LPH પ્લાન્ટ).',
                ),
              },
              {
                key: L(
                  "8040 Industrial RO Membrane (Min Stock: 2 Pcs)",
                  "8040 इंडस्ट्रियल RO मेम्ब्रेन (मिन स्टॉक: 2)",
                  "8040 ઇન્ડસ્ટ્રિયલ RO મેમ્બ્રેન (મિન સ્ટોક: 2)",
                ),
                value: L(
                  '8"×40" BW-8040, 1000 LPH per element, Max 300 PSI. Used in 1000–2000+ LPH commercial/industrial plants.',
                  '8"×40" BW-8040, 1000 LPH प्रति एलिमेंट, मैक्स 300 PSI (1000–2000+ LPH प्लांट)।',
                  '8"×40" BW-8040, 1000 LPH પ્રતિ એલિમેન્ટ, મેક્સ 300 PSI (1000–2000+ LPH પ્લાન્ટ).',
                ),
              },
              {
                key: L(
                  "RO Antiscalant Chemical (Min Stock: 20 Liters)",
                  "RO एंटीस्केलेंट केमिकल (मिन स्टॉक: 20 लीटर)",
                  "RO એન્ટિસ્કેલન્ટ કેમિકલ (મિન સ્ટોક: 20 લિટર)",
                ),
                value: L(
                  "Food-grade liquid diluted in DT and dosed via e-dose pump to prevent Ca/Mg/Silica scaling. Never let DT empty.",
                  "फूड-ग्रेड लिक्विड, DT में घोलकर e-dose पंप से दिया जाता है। DT कभी खाली न होने दें।",
                  "ફૂડ-ગ્રેડ લિક્વિડ, DT માં ભેળવીને e-dose પંપથી અપાય છે. DT ક્યારેય ખાલી ન થવા દો.",
                ),
              },
              {
                key: L(
                  '[Domestic] 10" Inline Sediment (Min: 5 Pcs)',
                  '[डोमेस्टिक] 10" इनलाइन सेडिमेंट (मिन: 5)',
                  '[ડોમેસ્ટિક] 10" ઇનલાઇન સેડિમેન્ટ (મિન: 5)',
                ),
                value: L(
                  "5-Micron push-fit cartridge removing dust, rust & fine mud. Replace every 6–12 months.",
                  "5-माइक्रोन पुश-फिट फिल्टर जो धूल, जंग व मिट्टी हटाता है। हर 6–12 महीने में बदलें।",
                  "5-માઇક્રોન પુશ-ફિટ ફિલ્ટર જે ધૂળ, કાટ અને માટી દૂર કરે છે. દર 6–12 મહિને બદલો.",
                ),
              },
              {
                key: L(
                  '[Domestic] 10" Inline Pre-Carbon (Min: 5 Pcs)',
                  '[डोमेस्टिक] 10" इनलाइन प्री-कार्बन (मिन: 5)',
                  '[ડોમેસ્ટિક] 10" ઇનલાઇન પ્રી-કાર્બન (મિન: 5)',
                ),
                value: L(
                  'Coconut shell carbon (1/4" push-fit) removing chlorine & odor. Flush 2–3 minutes when installing new cartridge.',
                  "क्लोरीन व बदबू हटाने वाला नारियल शेल कार्बन। नया लगाने पर 2–3 मिनट फ्लश करें।",
                  "ક્લોરિન અને દુર્ગંધ દૂર કરતો કોકોનટ શેલ કાર્બન. નવો લગાવ્યા પછી 2–3 મિનિટ ફ્લશ કરો.",
                ),
              },
              {
                key: L(
                  "[Domestic] 80 GPD RO Membrane (Min: 4 Pcs)",
                  "[डोमेस्टिक] 80 GPD RO मेम्ब्रेन (मिन: 4)",
                  "[ડોમેસ્ટિક] 80 GPD RO મેમ્બ્રેન (મિન: 4)",
                ),
                value: L(
                  "75/80 GPD (12–15 LPH) for standard 1812 housing; reduces TDS by 90–95%. Replace if product TDS rises sharply.",
                  "12–15 LPH क्षमता, 1812 हाउसिंग के लिए; 90–95% TDS कम करता है। प्योर TDS बढ़ने पर बदलें।",
                  "12–15 LPH ક્ષમતા, 1812 હાઉસિંગ માટે; 90–95% TDS ઘટાડે છે. પ્યોર TDS વધે ત્યારે બદલો.",
                ),
              },
              {
                key: L(
                  "[Domestic] Post-Carbon / Mineral (Min: 5 Pcs)",
                  "[डोमेस्टिक] पोस्ट-कार्बन / मिनरल (मिन: 5)",
                  "[ડોમેસ્ટિક] પોસ્ટ-કાર્બન / મિનરલ (મિન: 5)",
                ),
                value: L(
                  '1/4" quick-connect final polishing cartridge improving drinking taste and balancing pH/minerals.',
                  "अंतिम पॉलिशिंग कार्ट्रिज जो पानी का स्वाद और pH/मिनरल्स संतुलित करता है।",
                  "અંતિમ પોલિશિંગ કાર્ટ્રિજ જે પાણીનો સ્વાદ અને pH/મિનરલ્સ સંતુલિત કરે છે.",
                ),
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 3: LCM INTELLIGENT RO CONTROLLER — BUTTONS, MODES & 7 LEDS
  // ==========================================================================
  {
    moduleId: "mod_3",
    order: 3,
    icon: "speedometer-outline",
    accent: "indigo",
    badgeLabel: L("Module 3", "मॉड्यूल 3", "મોડ્યુલ 3"),
    title: L(
      "LCM Controller — Buttons, Modes & 7 Status LEDs",
      "LCM कंट्रोलर — बटन, मोड और 7 स्टेटस LED",
      "LCM કંટ્રોલર — બટનો, મોડ અને 7 સ્ટેટસ LED",
    ),
    subtitle: L(
      "Main switch, SET / ► / ▲ dual functions, AUTO vs. MANUAL & 3-tier pressure safety",
      "मेन स्विच, SET / ► / ▲ के कार्य, AUTO बनाम MANUAL और 3-स्तरीय प्रेशर सुरक्षा",
      "મેઇન સ્વિચ, SET / ► / ▲ ના કાર્યો, AUTO વિરુદ્ધ MANUAL અને 3-સ્તરીય પ્રેશર સુરક્ષા",
    ),
    sections: [
      {
        sectionId: "m3_buttons",
        title: L(
          "3.1 Main Switch, 3 Control Buttons & AUTO vs. MANUAL",
          "3.1 मेन स्विच, 3 बटन और AUTO बनाम MANUAL मोड",
          "3.1 મેઇન સ્વિચ, 3 બટનો અને AUTO વિરુદ્ધ MANUAL મોડ",
        ),
        blocks: [
          {
            id: "m3_kv_btn",
            type: "kv",
            rows: [
              {
                key: L(
                  "Main Power Switch (0 / 1)",
                  "मेन पावर स्विच (0 / 1)",
                  "મેઇન પાવર સ્વિચ (0 / 1)",
                ),
                value: L(
                  "Black rocker switch at bottom. Press '1' for ON, '0' for OFF. Always stop plant here before cutting wall MCB.",
                  "नीचे लगा काला स्विच। '1' से ON और '0' से OFF। दीवार का MCB बंद करने से पहले हमेशा यहाँ से प्लांट बंद करें।",
                  "નીચેની કાળી સ્વિચ. '1' થી ON અને '0' થી OFF. દિવાલની MCB બંધ કરતા પહેલા હંમેશા અહીંથી પ્લાન્ટ બંધ કરો.",
                ),
              },
              {
                key: L(
                  "SET (AUTO / MANUAL) — Left",
                  "SET (AUTO / MANUAL) — बायाँ बटन",
                  "SET (AUTO / MANUAL) — ડાબું બટન",
                ),
                value: L(
                  "Short Press (1s): Switch AUTO ↔ MANUAL. Long Press (3–5s): Opens ENTER PASSWORD menu. Inside Menu: Confirms/Saves & moves next.",
                  "छोटा प्रेस (1s): AUTO ↔ MANUAL बदलें। लंबा प्रेस (3–5s): पासवर्ड मेनू खोलें। मेनू के अंदर: सेव कर अगले स्क्रीन पर जाएं।",
                  "ટૂંકું પ્રેસ (1s): AUTO ↔ MANUAL બદલો. લાંબું પ્રેસ (3–5s): પાસવર્ડ મેનુ ખોલો. મેનુની અંદર: સેવ કરી આગળ જાઓ.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "► (RWP / Cursor Right) — Middle",
                  "► (RWP / दायाँ कर्सर) — बीच का बटन",
                  "► (RWP / જમણું કર્સર) — વચ્ચેનું બટન",
                ),
                value: L(
                  "In MANUAL Mode: Turns ONLY RWP ON/OFF (used for manual PSF/ACF backwash). Inside Menu: Moves blinking cursor right.",
                  "MANUAL मोड में: केवल RWP चालू/बंद करता है (मैनुअल बैकवॉश हेतु)। मेनू में: ब्लिंकिंग कर्सर दाईं ओर ले जाता है।",
                  "MANUAL મોડમાં: ફક્ત RWP ચાલુ/બંધ કરે છે (મેન્યુઅલ બેકવોશ માટે). મેનુમાં: બ્લિંકિંગ કર્સર જમણી બાજુ લઈ જાય છે.",
                ),
              },
              {
                key: L(
                  "▲ (HPP / Value Up) — Right",
                  "▲ (HPP / वैल्यू बढ़ाएं) — दायाँ बटन",
                  "▲ (HPP / વેલ્યુ વધારો) — જમણું બટન",
                ),
                value: L(
                  "In MANUAL Mode: Turns ONLY HPP ON/OFF (NEVER run HPP without RWP & open valves!). Inside Menu: Increases digit (0–9) or toggles ON/OFF/WORKING/BYPASS.",
                  "MANUAL मोड में: केवल HPP चालू/बंद (बिना RWP व खुले वाल्व के HPP कभी न चलाएं!)। मेनू में: अंक (0–9) या ON/OFF बदलता है।",
                  "MANUAL મોડમાં: ફક્ત HPP ચાલુ/બંધ (RWP અને ખુલ્લા વાલ્વ વગર HPP ક્યારેય ન ચલાવો!). મેનુમાં: અંક (0–9) કે ON/OFF બદલે છે.",
                ),
                highlight: "warning",
              },
            ],
          },
          {
            id: "m3_mode_callout",
            type: "callout",
            tone: "info",
            title: L(
              "AUTO Mode vs. MANUAL Mode",
              "AUTO मोड बनाम MANUAL मोड",
              "AUTO મોડ વિરુદ્ધ MANUAL મોડ",
            ),
            body: L(
              "• AUTO Mode (Normal Daily Production): Panel automatically checks floats, voltage, SPP, runs Slow Flush, delays HPP, monitors Amps & Pressure, and stops when TWT is full.\n• MANUAL Mode (Backwash & Testing ONLY): Used strictly for manual PSF/ACF backwash (RWP only) or technician tests. NEVER leave plant unattended in MANUAL mode.",
              "• AUTO मोड (रोज़ाना उत्पादन): पैनल खुद फ्लोट, वोल्टेज, SPP, स्लो फ्लश, HPP डिले, एम्पीयर व प्रेशर संभालता है और TWT भरने पर बंद हो जाता है।\n• MANUAL मोड (केवल बैकवॉश व टेस्टिंग): केवल मैनुअल बैकवॉश (सिर्फ RWP) हेतु। प्लांट को कभी MANUAL मोड में अकेला न छोड़ें।",
              "• AUTO મોડ (રોજિંદા ઉત્પાદન): પેનલ જાતે ફ્લોટ, વોલ્ટેજ, SPP, સ્લો ફ્લશ, HPP ડિલે, એમ્પીયર અને પ્રેશર સંભાળે છે અને TWT ભરાતા બંધ થઈ જાય છે.\n• MANUAL મોડ (ફક્ત બેકવોશ અને ટેસ્ટિંગ): ફક્ત મેન્યુઅલ બેકવોશ (માત્ર RWP) માટે. પ્લાન્ટને ક્યારેય MANUAL મોડમાં એકલો ન છોડો.",
            ),
          },
        ],
      },
      {
        sectionId: "m3_leds",
        title: L(
          "3.2 All 7 Front-Panel Status LEDs (Left to Right)",
          "3.2 फ्रंट पैनल की सभी 7 स्टेटस LED का अर्थ",
          "3.2 ફ્રન્ટ પેનલની બધી 7 સ્ટેટસ LED નો અર્થ",
        ),
        blocks: [
          {
            id: "m3_kv_leds",
            type: "kv",
            rows: [
              {
                key: L(
                  "1. RWT — Raw Water Tank Empty",
                  "1. RWT — रॉ वॉटर टैंक खाली",
                  "1. RWT — રો વોટર ટાંકી ખાલી",
                ),
                value: L(
                  "Raw tank is EMPTY (or float wire loose). Plant stops automatically to protect pumps from dry running.",
                  "रॉ वॉटर टैंक खाली है (या फ्लोट तार ढीला है)। सूखा चलने से बचाने हेतु प्लांट स्वतः बंद हो जाता है।",
                  "રો વોટર ટાંકી ખાલી છે (અથવા ફ્લોટ વાયર ઢીલો છે). સૂકા ચાલતા બચાવવા પ્લાન્ટ આપમેળે બંધ થાય છે.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "2. RWP — Raw Water Pump",
                  "2. RWP — रॉ वॉटर पंप",
                  "2. RWP — રો વોટર પંપ",
                ),
                value: L(
                  "Raw Water Pump is RUNNING (normal during production, flushing, and backwash).",
                  "रॉ वॉटर पंप चालू है (सामान्य उत्पादन, फ्लशिंग व बैकवॉश के दौरान)।",
                  "રો વોટર પંપ ચાલુ છે (સામાન્ય ઉત્પાદન, ફ્લશિંગ અને બેકવોશ દરમિયાન).",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "3. LPS — Low Pressure Switch",
                  "3. LPS — लो प्रेशर स्विच",
                  "3. LPS — લો પ્રેશર સ્વિચ",
                ),
                value: L(
                  "ALARM: Feed pressure before HPP < 0.5–1 kg/cm². Check RWT level, RWP, inlet valve, or choked 5-micron PP filter.",
                  "अलार्म: HPP से पहले प्रेशर < 0.5–1 kg/cm²। RWT पानी, RWP, इनलेट वाल्व या चोक PP फिल्टर जांचें।",
                  "એલાર્મ: HPP પહેલાં પ્રેશર < 0.5–1 kg/cm². RWT પાણી, RWP, ઇનલેટ વાલ્વ કે ચોક PP ફિલ્ટર તપાસો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "4. HPP — High Pressure Pump",
                  "4. HPP — हाई प्रेशर पंप",
                  "4. HPP — હાઇ પ્રેશર પંપ",
                ),
                value: L(
                  "Vertical SS High Pressure Pump is RUNNING and producing RO water.",
                  "हाई प्रेशर पंप चालू है और RO शुद्ध पानी बना रहा है।",
                  "હાઇ પ્રેશર પંપ ચાલુ છે અને RO શુદ્ધ પાણી બનાવી રહ્યો છે.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "5. HPS — High Pressure Switch",
                  "5. HPS — हाई प्रेशर स्विच",
                  "5. HPS — હાઇ પ્રેશર સ્વિચ",
                ),
                value: L(
                  "ALARM: Pressure before membrane exceeded > 15–16 kg/cm². Open SS Reject Valve slightly or check choked membrane.",
                  "अलार्म: मेम्ब्रेन प्रेशर > 15–16 kg/cm²। तुरंत SS रिजेक्ट वाल्व थोड़ा खोलें या चोक मेम्ब्रेन जांचें।",
                  "એલાર્મ: મેમ્બ્રેન પ્રેશર > 15–16 kg/cm². તરત SS રિજેક્ટ વાલ્વ થોડો ખોલો અથવા ચોક મેમ્બ્રેન તપાસો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "6. FSV — Flushing Solenoid Valve",
                  "6. FSV — फ्लशिंग सोलेनॉइड वाल्व",
                  "6. FSV — ફ્લશિંગ સોલેનોઇડ વાલ્વ",
                ),
                value: L(
                  "Auto membrane flushing active — FSV valve is open and sweeping salty water out to drain.",
                  "ऑटो मेम्ब्रेन फ्लशिंग चालू है — FSV खुला है और खारा पानी ड्रेन में निकाल रहा है।",
                  "ઓટો મેમ્બ્રેન ફ્લશિંગ ચાલુ છે — FSV ખુલ્લો છે અને ખારું પાણી ડ્રેનમાં કાઢી રહ્યો છે.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "7. TWT — Treated Water Tank Full",
                  "7. TWT — प्योर वॉटर टैंक फुल",
                  "7. TWT — પ્યોર વોટર ટાંકી ફુલ",
                ),
                value: L(
                  "Pure water tank is FULL. Plant stops cleanly on standby until water is consumed (normal, not a fault).",
                  "प्योर वॉटर टैंक भर चुका है। प्लांट सुरक्षित स्टैंडबाय पर है (यह कोई खराबी नहीं है)।",
                  "પ્યોર વોટર ટાંકી ભરાઈ ગઈ છે. પ્લાન્ટ સુરક્ષિત સ્ટેન્ડબાય પર છે (આ કોઈ ખામી નથી).",
                ),
                highlight: "success",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m3_pressure_tiers",
        title: L(
          "3.3 Three Levels of Pressure Safety",
          "3.3 प्रेशर सुरक्षा के 3 स्तर",
          "3.3 પ્રેશર સુરક્ષાના 3 સ્તર",
        ),
        blocks: [
          {
            id: "m3_steps_tiers",
            type: "steps",
            steps: [
              {
                title: L(
                  "Level 1 — Physical Pipe Switches (LEFOO LPS & HPS)",
                  "स्तर 1 — पाइप पर लगे भौतिक स्विच (LEFOO LPS व HPS)",
                  "સ્તર 1 — પાઇપ પરના ભૌતિક સ્વિચ (LEFOO LPS અને HPS)",
                ),
                detail: L(
                  "LPS after Micron Filter stops HPP below 0.5–1 Bar; HPS after HPP stops HPP above 15–16 Bar. Calibration screws are technician-only.",
                  "LPS < 0.5–1 Bar पर और HPS > 15–16 Bar पर HPP रोकते हैं। इनके अंदरूनी स्क्रू केवल टेक्नीशियन ही छेड़ें।",
                  "LPS < 0.5–1 Bar પર અને HPS > 15–16 Bar પર HPP રોકે છે. તેના અંદરના સ્ક્રુ ફક્ત ટેકનિશિયન જ સેટ કરે.",
                ),
              },
              {
                title: L(
                  "Level 2 — Panel Delay Timers (Password 007)",
                  "स्तर 2 — पैनल डिले टाइमर (पासवर्ड 007)",
                  "સ્તર 2 — પેનલ ડિલે ટાઇમર (પાસવર્ડ 007)",
                ),
                detail: L(
                  "Password 007 → LOW/HI PRESSURE SETTINGS sets how many seconds the board waits before stopping pumps (LP: 10–15s, HP: 0–2s, RWP Stop: 15–20s).",
                  "Password 007 तय करता है कि LPS/HPS ट्रिगर होने पर बोर्ड कितने सेकंड रुककर पंप बंद करेगा (LP: 10–15s, HP: 0–2s, RWP: 15–20s)।",
                  "Password 007 નક્કી કરે છે કે LPS/HPS ટ્રિગર થતા બોર્ડ કેટલી સેકન્ડ રાહ જોઈને પંપ બંધ કરશે (LP: 10–15s, HP: 0–2s, RWP: 15–20s).",
                ),
              },
              {
                title: L(
                  "Level 3 — Software Switch Enable (Password 234)",
                  "स्तर 3 — सॉफ्टवेयर स्विच इनेबल (पासवर्ड 234)",
                  "સ્તર 3 — સોફ્ટવેર સ્વિચ ઇનેબલ (પાસવર્ડ 234)",
                ),
                detail: L(
                  "Password 234 enables/disables LPS, HPS, RWT, TWT & DT in software. If LPS or HPS is mistakenly OFF here, the physical pipe switch stops protecting the plant!",
                  "Password 234 में LPS या HPS को गलती से OFF कर दिया जाए, तो पाइप पर लगा असली स्विच भी प्लांट को नहीं बचा पाएगा!",
                  "Password 234 માં LPS કે HPS ભૂલથી OFF કરી દેવાય, તો પાઇપ પર લાગેલ અસલી સ્વિચ પણ પ્લાન્ટને બચાવી શકશે નહીં!",
                ),
              },
            ],
          },
        ],
      },
    ],
  },
];
