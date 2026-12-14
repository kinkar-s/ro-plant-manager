import { LocalizedText, TrainingModule } from "@/types/models";

const L = (en: string, hi: string, gu: string): LocalizedText => ({
  en,
  hi,
  gu,
});

export const MODULES_4_TO_5: TrainingModule[] = [
  // ==========================================================================
  // MODULE 4: COMPLETE LCM SETTINGS REFERENCE (PASSWORDS 007, 123 & 234)
  // ==========================================================================
  {
    moduleId: "mod_4",
    order: 4,
    icon: "settings-outline",
    accent: "amber",
    badgeLabel: L("Module 4", "मॉड्यूल 4", "મોડ્યુલ 4"),
    title: L(
      "Complete LCM Settings Reference (Passwords 007, 123 & 234)",
      "LCM पैनल सेटिंग्स संपूर्ण गाइड (पासवर्ड 007, 123 व 234)",
      "LCM પેનલ સેટિંગ્સ સંપૂર્ણ ગાઇડ (પાસવર્ડ 007, 123 અને 234)",
    ),
    subtitle: L(
      "Company safe baseline, every 007/123/234 screen, ON vs. OFF impact & audit red flags",
      "कंपनी सुरक्षित मानक, 007/123/234 की हर स्क्रीन, ON/OFF प्रभाव व ऑडिट रेड फ्लैग",
      "કંપની સુરક્ષિત ધોરણ, 007/123/234 ની દરેક સ્ક્રીન, ON/OFF અસર અને ઓડિટ રેડ ફ્લેગ",
    ),
    sections: [
      {
        sectionId: "m4_enter_baseline",
        title: L(
          "How to Enter/Save Menus & Company Safe Baseline",
          "मेनू खोलना/सेव करना और कंपनी का सुरक्षित मानक",
          "મેનુ ખોલવા/સેવ કરવા અને કંપનીનું સુરક્ષિત ધોરણ",
        ),
        blocks: [
          {
            id: "m4_steps_enter",
            type: "steps",
            steps: [
              {
                title: L(
                  "Step 1 — Open Password Screen",
                  "चरण 1 — पासवर्ड स्क्रीन खोलें",
                  "પગલું 1 — પાસવર્ડ સ્ક્રીન ખોલો",
                ),
                detail: L(
                  "Press and hold SET for 3–5 seconds until the blue LCD shows 'ENTER PASSWARD: 000'.",
                  "SET बटन 3–5 सेकंड दबाए रखें जब तक नीली LCD पर 'ENTER PASSWARD: 000' न दिखे।",
                  "SET બટન 3–5 સેકન્ડ દબાવી રાખો જ્યાં સુધી બ્લુ LCD પર 'ENTER PASSWARD: 000' ન દેખાય.",
                ),
              },
              {
                title: L(
                  "Step 2 — Enter Password",
                  "चरण 2 — पासवर्ड डालें",
                  "પગલું 2 — પાસવર્ડ નાખો",
                ),
                detail: L(
                  "Use ▲ to change digit and ► to move right, then press SET: 007 = User Settings | 123 = Auto MPV | 234 = Advance Switches.",
                  "अंक बदलने के लिए ▲ और दाईं ओर जाने के लिए ► दबाएं, फिर SET दबाएं: 007 = यूज़र सेटिंग | 123 = ऑटो MPV | 234 = एडवांस स्विच।",
                  "અંક બદલવા ▲ અને જમણે જવા ► દબાવો, પછી SET દબાવો: 007 = યુઝર સેટિંગ | 123 = ઓટો MPV | 234 = એડવાન્સ સ્વિચ.",
                ),
              },
              {
                title: L(
                  "Step 3 — Save Properly via EXIT! → QUIT",
                  "चरण 3 — EXIT! और QUIT से सेव करें",
                  "પગલું 3 — EXIT! અને QUIT થી સેવ કરો",
                ),
                detail: L(
                  "Always scroll to 'EXIT!' at the end of each sub-menu and press SET on 'QUIT' so changes save permanently. Never cut power inside a menu.",
                  "हर सब-मेनू के अंत में 'EXIT!' और अंत में 'QUIT' पर SET दबाएं ताकि सेटिंग सेव हो जाए। मेनू के बीच पावर कभी न काटें।",
                  "દરેક સબ-મેનુના અંતે 'EXIT!' અને છેલ્લે 'QUIT' પર SET દબાવો જેથી સેટિંગ સેવ થાય. મેનુ વચ્ચે પાવર ક્યારેય બંધ ન કરો.",
                ),
              },
            ],
          },
          {
            id: "m4_kv_baseline",
            type: "kv",
            heading: L(
              "Standardized Company Baseline (All Commercial Sites)",
              "सभी कमर्शियल साइट्स के लिए एकसमान सुरक्षित मानक",
              "બધી કોમર્શિયલ સાઇટ્સ માટે એકસમાન સુરક્ષિત ધોરણ",
            ),
            rows: [
              {
                key: L(
                  "Low Voltage Trip",
                  "Low Voltage Trip (कम वोल्टेज)",
                  "Low Voltage Trip (ઓછું વોલ્ટેજ)",
                ),
                value: L(
                  "185 V (Safe: 185–190 V P-N)",
                  "185 V (सुरक्षित: 185–190 V P-N)",
                  "185 V (સુરક્ષિત: 185–190 V P-N)",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "High Voltage Trip",
                  "High Voltage Trip (उच्च वोल्टेज)",
                  "High Voltage Trip (ઊંચું વોલ્ટેજ)",
                ),
                value: L(
                  "265 V (Safe: 260–270 V P-N)",
                  "265 V (सुरक्षित: 260–270 V P-N)",
                  "265 V (સુરક્ષિત: 260–270 V P-N)",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "After LP Trip Delay",
                  "After LP Trip Delay",
                  "After LP Trip Delay",
                ),
                value: L(
                  "010–015 sec (Max 020 sec)",
                  "010–015 सेकंड (अधिकतम 020 सेकंड)",
                  "010–015 સેકન્ડ (મહત્તમ 020 સેકન્ડ)",
                ),
              },
              {
                key: L(
                  "After HP Trip Delay",
                  "After HP Trip Delay",
                  "After HP Trip Delay",
                ),
                value: L(
                  "000–002 sec (Max 005 sec)",
                  "000–002 सेकंड (अधिकतम 005 सेकंड)",
                  "000–002 સેકન્ડ (મહત્તમ 005 સેકન્ડ)",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "RWP Stop After LP Delay",
                  "RWP Stop After LP Delay",
                  "RWP Stop After LP Delay",
                ),
                value: L(
                  "015–020 S (NEVER 130 S!)",
                  "015–020 सेकंड (कभी 130 S नहीं!)",
                  "015–020 સેકન્ડ (ક્યારેય 130 S નહીં!)",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "Auto MPV Type (Pwd 123)",
                  "Auto MPV Type (Pwd 123)",
                  "Auto MPV Type (Pwd 123)",
                ),
                value: L(
                  "RUNXIN NEW (for RX DICOM F204Q2/Q4)",
                  "RUNXIN NEW (RX DICOM F204Q2/Q4 हेतु)",
                  "RUNXIN NEW (RX DICOM F204Q2/Q4 માટે)",
                ),
              },
              {
                key: L(
                  "Operating Pressure",
                  "ऑपरेटिंग प्रेशर",
                  "ઓપરેટિંગ પ્રેશર",
                ),
                value: L(
                  "8–12 kg/cm² (Max 14; HPS cut-off 15–16)",
                  "8–12 kg/cm² (मैक्स 14; HPS कट-ऑफ 15–16)",
                  "8–12 kg/cm² (મેક્સ 14; HPS કટ-ઓફ 15–16)",
                ),
                highlight: "success",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m4_007_flush",
        title: L(
          "4.1 Password 007 — Menu 1: FLUSHING SETTINGS",
          "4.1 पासवर्ड 007 — मेनू 1: FLUSHING SETTINGS",
          "4.1 પાસવર્ડ 007 — મેનુ 1: FLUSHING SETTINGS",
        ),
        blocks: [
          {
            id: "m4_kv_flush",
            type: "kv",
            rows: [
              {
                key: L("SLOW FLUSHING", "SLOW FLUSHING", "SLOW FLUSHING"),
                value: L(
                  "Safe: ON (if FSV fitted). Opens FSV with RWP before HPP starts to clear stale salty brine & trapped air. OFF lets membrane start with concentrated brine.",
                  "सुरक्षित: ON (यदि FSV लगा है)। HPP चलने से पहले RWP व FSV से बासी खारा पानी व हवा बाहर निकालता है।",
                  "સુરક્ષિત: ON (જો FSV હોય). HPP ચાલુ થતા પહેલા RWP અને FSV થી વાસી ખારું પાણી અને હવા બહાર કાઢે છે.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "SLOW FLUSHING TIME",
                  "SLOW FLUSHING TIME",
                  "SLOW FLUSHING TIME",
                ),
                value: L(
                  "Safe: 020–030 sec (Min 15s on 500 LPH). 0–5s won't clear air; >60s wastes water.",
                  "सुरक्षित: 020–030 सेकंड (500 LPH पर कम से कम 15s)। 0–5s बहुत कम है; >60s पानी बर्बाद करता है।",
                  "સુરક્ષિત: 020–030 સેકન્ડ (500 LPH પર ઓછામાં ઓછું 15s). 0–5s ઓછું છે; >60s પાણી બગાડે છે.",
                ),
              },
              {
                key: L(
                  "HPP ON DELAY TIME",
                  "HPP ON DELAY TIME",
                  "HPP ON DELAY TIME",
                ),
                value: L(
                  "Safe: 005–010 sec (1-Ph: 005s; Heavy 3-Ph: 008–010s). Lets RWP fill pipes first. 0 sec causes dry start shock & seal wear.",
                  "सुरक्षित: 005–010 सेकंड (1-Ph: 005s; बड़ा 3-Ph: 008–010s)। 0 सेकंड रखने से HPP सूखा चालू होकर सील खराब करता है।",
                  "સુરક્ષિત: 005–010 સેકન્ડ (1-Ph: 005s; મોટો 3-Ph: 008–010s). 0 સેકન્ડ રાખવાથી HPP સૂકો ચાલુ થઈ સીલ બગાડે છે.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "FAST FLUSHING & TIME",
                  "FAST FLUSHING व TIME",
                  "FAST FLUSHING અને TIME",
                ),
                value: L(
                  "Safe: OFF (Standard). Enable ON (010–015 sec) ONLY for very high raw water TDS (>2500 ppm); otherwise wastes power & water.",
                  "सुरक्षित: OFF। केवल बहुत अधिक खारे पानी (>2500 ppm TDS) पर ही ON (010–015 सेकंड) करें।",
                  "સુરક્ષિત: OFF. ફક્ત ખૂબ વધારે ખારા પાણી (>2500 ppm TDS) પર જ ON (010–015 સેકન્ડ) કરો.",
                ),
              },
              {
                key: L(
                  "FLUSING INTERVAL OPRATION & TIME",
                  "FLUSING INTERVAL OPRATION व TIME",
                  "FLUSING INTERVAL OPRATION અને TIME",
                ),
                value: L(
                  "Safe: ON (if FSV works) | 002–004 Hours (002 Hr high TDS; 004 Hr normal). Keep OFF only if physical FSV is missing/broken.",
                  "सुरक्षित: ON (यदि FSV काम करता है) | 002–004 घंटे। यदि FSV खराब या नहीं लगा है तो OFF रखें।",
                  "સુરક્ષિત: ON (જો FSV ચાલતો હોય) | 002–004 કલાક. જો FSV ખરાબ કે ન હોય તો OFF રાખો.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m4_007_amps",
        title: L(
          "4.2 & 4.3 Password 007 — Menus 2 & 3: OVER AMP & DRY RUN",
          "4.2 व 4.3 पासवर्ड 007 — मेनू 2 व 3: ओवर एम्प और ड्राई रन",
          "4.2 અને 4.3 પાસવર્ડ 007 — મેનુ 2 અને 3: ઓવર એમ્પ અને ડ્રાય રન",
        ),
        blocks: [
          {
            id: "m4_kv_amps",
            type: "kv",
            rows: [
              {
                key: L(
                  "RWP HIGH AMP LIM SET",
                  "RWP HIGH AMP LIM SET",
                  "RWP HIGH AMP LIM SET",
                ),
                value: L(
                  "Formula: Running Amp + 20–25% (e.g., 0.5HP 1-Ph → 3.0 A; 1HP 1-Ph → 6.5–7.0 A). Too high lets motor burn; too low causes startup trips.",
                  "सूत्र: रनिंग एम्प + 20–25% (0.5HP 1-Ph → 3.0 A; 1HP → 6.5–7.0 A)। बहुत ज्यादा रखने पर मोटर जल सकती है।",
                  "સૂત્ર: રનિંગ એમ્પ + 20–25% (0.5HP 1-Ph → 3.0 A; 1HP → 6.5–7.0 A). ખૂબ વધારે રાખવાથી મોટર બળી શકે છે.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "HPP HIGH AMP LIM SET",
                  "HPP HIGH AMP LIM SET",
                  "HPP HIGH AMP LIM SET",
                ),
                value: L(
                  "Formula: Running Amp + 20–25% (e.g., 2HP 3-Ph → 4.8–5.0 A; 1.5HP 1-Ph → 9.5–10.0 A). Protects vertical SS pump from jam, low V, or capacitor failure.",
                  "सूत्र: रनिंग एम्प + 20–25% (2HP 3-Ph → 4.8–5.0 A; 1.5HP 1-Ph → 9.5–10.0 A)। जाम या ओवर-प्रेशर में HPP बचाता है।",
                  "સૂત્ર: રનિંગ એમ્પ + 20–25% (2HP 3-Ph → 4.8–5.0 A; 1.5HP 1-Ph → 9.5–10.0 A). જામ કે ઓવર-પ્રેશરમાં HPP બચાવે છે.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "RW PUMP DRY RUN OPRATION & AMP",
                  "RW PUMP DRY RUN OPRATION व AMP",
                  "RW PUMP DRY RUN OPRATION અને AMP",
                ),
                value: L(
                  "Operation: ALWAYS ON. Amp Set: 50%–60% of Running Amp (MUST be lower than High Amp). Saves RWP if tank empties or suction sucks air.",
                  "ऑपरेशन: हमेशा ON। एम्प: रनिंग एम्प का 50%–60% (High Amp से कम होना अनिवार्य)। पानी खत्म होने पर RWP बचाता है।",
                  "ઓપરેશન: હંમેશા ON. એમ્પ: રનિંગ એમ્પના 50%–60% (High Amp થી ઓછું ફરજિયાત). પાણી ખૂટે ત્યારે RWP બચાવે છે.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "HP PUMP DRY RUN OPRATION & AMP",
                  "HP PUMP DRY RUN OPRATION व AMP",
                  "HP PUMP DRY RUN OPRATION અને AMP",
                ),
                value: L(
                  "Operation: ALWAYS ON. Amp Set: 50%–60% of Running Amp (2HP 3-Ph → 1.8–2.0 A; 1.5HP 1-Ph → 3.5–4.0 A). Too low (e.g., 1A on 9A pump) will NEVER trip when dry!",
                  "ऑपरेशन: हमेशा ON। एम्प: रनिंग एम्प का 50%–60% (2HP 3-Ph → 1.8–2.0 A; 1.5HP 1-Ph → 3.5–4.0 A)। बहुत कम रखने पर सूखा चलने पर ट्रिप नहीं होगा!",
                  "ઓપરેશન: હંમેશા ON. એમ્પ: રનિંગ એમ્પના 50%–60% (2HP 3-Ph → 1.8–2.0 A; 1.5HP 1-Ph → 3.5–4.0 A). ખૂબ ઓછું રાખવાથી સૂકા ચાલવા પર ટ્રિપ નહીં થાય!",
                ),
                highlight: "danger",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m4_007_press_disp_volt",
        title: L(
          "4.4, 4.5 & 4.6 Password 007 — Pressure, Display & Voltage",
          "4.4, 4.5 व 4.6 पासवर्ड 007 — प्रेशर, डिस्प्ले और वोल्टेज",
          "4.4, 4.5 અને 4.6 પાસવર્ડ 007 — પ્રેશર, ડિસ્પ્લે અને વોલ્ટેજ",
        ),
        blocks: [
          {
            id: "m4_kv_pdv",
            type: "kv",
            rows: [
              {
                key: L(
                  "AFTER LP TRIP DELAY",
                  "AFTER LP TRIP DELAY",
                  "AFTER LP TRIP DELAY",
                ),
                value: L(
                  "Safe: 010–015 sec (Max 020s). 000s causes nuisance trips on small ripples; >30s starves HPP too long.",
                  "सुरक्षित: 010–015 सेकंड (मैक्स 020s)। 000s पर बार-बार फाल्स ट्रिप; >30s HPP के लिए खतरनाक।",
                  "સુરક્ષિત: 010–015 સેકન્ડ (મેક્સ 020s). 000s પર વારંવાર ફોલ્સ ટ્રિપ; >30s HPP માટે જોખમી.",
                ),
              },
              {
                key: L(
                  "AFTER HP TRIP DELAY",
                  "AFTER HP TRIP DELAY",
                  "AFTER HP TRIP DELAY",
                ),
                value: L(
                  "Safe: 000–002 sec (Never >005s). Extreme high pressure (>16 Bar) can burst vessels or RO membranes in seconds.",
                  "सुरक्षित: 000–002 सेकंड (कभी 005s से अधिक नहीं)। ज्यादा प्रेशर सेकंडों में पाइप या मेम्ब्रेन फाड़ सकता है।",
                  "સુરક્ષિત: 000–002 સેકન્ડ (ક્યારેય 005s થી વધુ નહીં). વધુ દબાણ સેકન્ડોમાં પાઇપ કે મેમ્બ્રેન ફાડી શકે છે.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "RWP STOP AFTR LP TRIP DELAY",
                  "RWP STOP AFTR LP TRIP DELAY",
                  "RWP STOP AFTR LP TRIP DELAY",
                ),
                value: L(
                  "Safe: 015–020 S (Acceptable 010–020 S). NEVER 130 S — RWP overheats churning against a choked PP filter.",
                  "सुरक्षित: 015–020 सेकंड। कभी 130 S न रखें — चोक फिल्टर पर RWP गर्म हो जाता है।",
                  "સુરક્ષિત: 015–020 સેકન્ડ. ક્યારેય 130 S ન રાખો — ચોક ફિલ્ટર સામે RWP ગરમ થઈ જાય છે.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "DISPLAY SCROLLING / COND / TDS",
                  "DISPLAY SCROLLING / COND / TDS",
                  "DISPLAY SCROLLING / COND / TDS",
                ),
                value: L(
                  "Scrolling: ON. Conductivity: OFF (drinking plants). TDS Display: ON (if probe fitted; OFF if no probe). Keep TDS & COND Offsets at 000 unless calibrated vs. handheld meter.",
                  "Scrolling: ON। Conductivity: OFF। TDS Display: सेंसर होने पर ON। सभी Offset 000 रखें जब तक हैंडहेल्ड मीटर से कैलिब्रेट न करें।",
                  "Scrolling: ON. Conductivity: OFF. TDS Display: સેન્સર હોય તો ON. હેન્ડહેલ્ડ મીટરથી કેલિબ્રેટ ન કરો ત્યાં સુધી બધા Offset 000 રાખો.",
                ),
              },
              {
                key: L(
                  "VOLTAGE TRIPING OPERATION",
                  "VOLTAGE TRIPING OPERATION",
                  "VOLTAGE TRIPING OPERATION",
                ),
                value: L(
                  "ALWAYS ON! Low (<170V) burns motors; high (>280V) blows LCM board, solenoid coils & dosing pump.",
                  "हमेशा ON रखें! कम वोल्टेज मोटर और ज्यादा वोल्टेज LCM बोर्ड व डोज़िंग पंप जला देता है।",
                  "હંમેશા ON રાખો! ઓછું વોલ્ટેજ મોટર અને વધુ વોલ્ટેજ LCM બોર્ડ તથા ડોઝિંગ પંપ બાળી નાખે છે.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "LOW / HIGH VOLTAGE TRIP",
                  "LOW / HIGH VOLTAGE TRIP",
                  "LOW / HIGH VOLTAGE TRIP",
                ),
                value: L(
                  "Safe Standard (Phase-to-Neutral): Low = 185 V (185–190 V) | High = 265 V (260–270 V). Voltage (+/-) Offset = 000.",
                  "सुरक्षित मानक: Low = 185 V (185–190 V) | High = 265 V (260–270 V)। Voltage Offset हमेशा 000 रखें।",
                  "સુરક્ષિત ધોરણ: Low = 185 V (185–190 V) | High = 265 V (260–270 V). Voltage Offset હંમેશા 000 રાખો.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "SPP TRIPING (Single Phase Preventer)",
                  "SPP TRIPING (सिंगल फेज़ प्रिवेंटर)",
                  "SPP TRIPING (સિંગલ ફેઝ પ્રિવેન્ટર)",
                ),
                value: L(
                  "3-Phase (1:3) Sites: WORKING (STRICTLY MANDATORY — stops burnout on missing phase or reverse rotation). Pure 1-Phase (1:1) Sites ONLY: BYPASS / OFF.",
                  "3-फेज़ (1:3) साइट: WORKING (अनिवार्य — फेज़ गायब होने या उल्टा घूमने पर मोटर बचाता है)। केवल 1-फेज़ (1:1) साइट पर BYPASS/OFF।",
                  "3-ફેઝ (1:3) સાઇટ: WORKING (ફરજિયાત — ફેઝ જવા પર કે ઊંધી દિશામાં મોટર બચાવે છે). ફક્ત 1-ફેઝ (1:1) સાઇટ પર જ BYPASS/OFF.",
                ),
                highlight: "danger",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m4_123_234_audit",
        title: L(
          "4.7 Passwords 123 (Auto MPV), 234 (Switches) & Audit Red Flags",
          "4.7 पासवर्ड 123 (ऑटो MPV), 234 (स्विच) और ऑडिट रेड फ्लैग",
          "4.7 પાસવર્ડ 123 (ઓટો MPV), 234 (સ્વિચ) અને ઓડિટ રેડ ફ્લેગ",
        ),
        blocks: [
          {
            id: "m4_kv_123_234",
            type: "kv",
            rows: [
              {
                key: L(
                  "Pwd 123: MPV OPERATION",
                  "Pwd 123: MPV OPERATION",
                  "Pwd 123: MPV OPERATION",
                ),
                value: L(
                  "Auto MPV Site: ON (stops HPP & runs RWP during auto-backwash). Manual MPV Site: MUST be OFF.",
                  "ऑटो MPV साइट: ON (बैकवॉश में HPP बंद व RWP चालू)। मैनुअल MPV साइट: OFF होना अनिवार्य।",
                  "ઓટો MPV સાઇટ: ON (બેકવોશમાં HPP બંધ અને RWP ચાલુ). મેન્યુઅલ MPV સાઇટ: OFF ફરજિયાત.",
                ),
              },
              {
                key: L(
                  "Pwd 123: MPV TYPE & NUMBER OF MPV",
                  "Pwd 123: MPV TYPE व संख्या",
                  "Pwd 123: MPV TYPE અને સંખ્યા",
                ),
                value: L(
                  "Type: RUNXIN NEW for RX DICOM F204Q2/Q4 (or RUNXIN / INITIATIVE). Count: 1 or 2 matching physical Auto MPVs.",
                  "प्रकार: RX DICOM F204Q2/Q4 के लिए RUNXIN NEW। संख्या: प्लांट में लगे ऑटो MPV के अनुसार 1 या 2।",
                  "પ્રકાર: RX DICOM F204Q2/Q4 માટે RUNXIN NEW. સંખ્યા: પ્લાન્ટમાં લાગેલા ઓટો MPV મુજબ 1 અથવા 2.",
                ),
              },
              {
                key: L(
                  "Pwd 234: RWT & TWT SWITCH",
                  "Pwd 234: RWT व TWT स्विच",
                  "Pwd 234: RWT અને TWT સ્વિચ",
                ),
                value: L(
                  "BOTH ALWAYS ON — prevents dry-run when raw tank empties and overflow when pure tank fills.",
                  "दोनों हमेशा ON — RWT खाली होने पर पंप और TWT भरने पर ओवरफ्लो से बचाव।",
                  "બંને હંમેશા ON — RWT ખાલી થાય ત્યારે પંપ અને TWT ભરાતા ઓવરફ્લોથી બચાવ.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "Pwd 234: DOSING TANK SWITCH",
                  "Pwd 234: DOSING TANK SWITCH",
                  "Pwd 234: DOSING TANK SWITCH",
                ),
                value: L(
                  "ON if Dosing Tank low-level float sensor is wired; OFF only if site has no DT float wired.",
                  "यदि डोज़िंग टैंक फ्लोट जुड़ा है तो ON; फ्लोट न होने पर OFF।",
                  "જો ડોઝિંગ ટાંકી ફ્લોટ જોડાયેલ હોય તો ON; ફ્લોટ ન હોય તો OFF.",
                ),
              },
              {
                key: L(
                  "Pwd 234: LPS & HPS SWITCH",
                  "Pwd 234: LPS व HPS स्विच",
                  "Pwd 234: LPS અને HPS સ્વિચ",
                ),
                value: L(
                  "BOTH STRICTLY MANDATORY ON! If OFF here, physical LEFOO switches stop protecting HPP and FRP vessels!",
                  "दोनों ON होना सख्त अनिवार्य है! यहाँ OFF होने पर पाइप के असली स्विच भी प्लांट को नहीं बचा पाएंगे!",
                  "બંને ON હોવું સખત ફરજિયાત છે! અહીં OFF હશે તો પાઇપના અસલી સ્વિચ પણ પ્લાન્ટને બચાવી શકશે નહીં!",
                ),
                highlight: "danger",
              },
            ],
          },
          {
            id: "m4_audit_callout",
            type: "callout",
            tone: "warning",
            title: L(
              "Audit Red Flags & Firmware Checks",
              "सेटिंग ऑडिट रेड फ्लैग और फर्मवेयर जांच",
              "સેટિંગ ઓડિટ રેડ ફ્લેગ અને ફર્મવેર તપાસ",
            ),
            body: L(
              "• Red Flag 1: High Amp equal to Dry Run Amp (e.g., 1.0 A / 1.0 A) — High Amp MUST stay well above Running Amp, Dry Run below.\n• Red Flag 2: High Voltage equal to Low Voltage (e.g., 180 V / 180 V) — always verify 185 V / 265 V.\n• Red Flag 3: HP Dry Run, Voltage Trip, or Pwd 234 LPS/HPS left OFF.\n• Firmware Extras: Newer LCM panels may also include High TDS Trip, Tank Float Delay, 1-Ph/3-Ph Select, CT Ratio, Run-Hour Reminder, or Factory Reset.",
              "• रेड फ्लैग 1: High Amp और Dry Run Amp बराबर (जैसे 1.0A/1.0A)।\n• रेड फ्लैग 2: High व Low वोल्टेज बराबर (180V/180V) — हमेशा 185V/265V जांचें।\n• रेड फ्लैग 3: HP Dry Run, Voltage Trip या Pwd 234 LPS/HPS बंद छोड़ना।\n• फर्मवेयर जांच: नए पैनलों में High TDS Trip, Float Delay, CT Ratio या Run-Hour Reminder भी हो सकते हैं।",
              "• રેડ ફ્લેગ 1: High Amp અને Dry Run Amp સરખા (જેમ કે 1.0A/1.0A).\n• રેડ ફ્લેગ 2: High અને Low વોલ્ટેજ સરખા (180V/180V) — હંમેશા 185V/265V ચકાસો.\n• રેડ ફ્લેગ 3: HP Dry Run, Voltage Trip કે Pwd 234 LPS/HPS બંધ છોડવા.\n• ફર્મવેર તપાસ: નવા પેનલમાં High TDS Trip, Float Delay, CT Ratio કે Run-Hour Reminder પણ હોઈ શકે છે.",
            ),
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 5: MOTOR PHASE & AMPERE SETUP GUIDE (1:1 & 1:3)
  // ==========================================================================
  {
    moduleId: "mod_5",
    order: 5,
    icon: "flash-outline",
    accent: "rose",
    badgeLabel: L("Module 5", "मॉड्यूल 5", "મોડ્યુલ 5"),
    title: L(
      "Motor Phase & Ampere Setup (1:1 Single-Phase & 1:3 Three-Phase)",
      "मोटर फेज़ और एम्पीयर सेटअप (1:1 सिंगल-फेज़ व 1:3 थ्री-फेज़)",
      "મોટર ફેઝ અને એમ્પીયર સેટઅપ (1:1 સિંગલ-ફેઝ અને 1:3 થ્રી-ફેઝ)",
    ),
    subtitle: L(
      "Electrical glossary, Universal Amp formula, HP tables, 3 real site audits & capacitor rules",
      "इलेक्ट्रिकल शब्दकोश, यूनिवर्सल एम्प सूत्र, HP टेबल, 3 साइट ऑडिट और कैपेसिटर नियम",
      "ઇલેક્ટ્રિકલ શબ્દકોશ, યુનિવર્સલ એમ્પ સૂત્ર, HP ટેબલ, 3 સાઇટ ઓડિટ અને કેપેસિટર નિયમો",
    ),
    sections: [
      {
        sectionId: "m5_elec_terms",
        title: L(
          "5.1 Electrical Terms & 5.2 What Changes With Phase",
          "5.1 इलेक्ट्रिकल परिभाषाएँ और 5.2 फेज़ बदलने पर क्या बदलता है",
          "5.1 ઇલેક્ટ્રિકલ વ્યાખ્યાઓ અને 5.2 ફેઝ બદલાતા શું બદલાય છે",
        ),
        blocks: [
          {
            id: "m5_kv_terms",
            type: "kv",
            rows: [
              {
                key: L("Voltage (V)", "वोल्टेज (V)", "વોલ્ટેજ (V)"),
                value: L(
                  "Electrical push: 1-Phase = 220–240 V (Phase + Neutral). 3-Phase = 415 V (R, Y, B + Neutral).",
                  "बिजली का दबाव: 1-फेज़ = 220–240 V; 3-फेज़ = 415 V (R, Y, B + न्यूट्रल)।",
                  "વીજળીનું દબાણ: 1-ફેઝ = 220–240 V; 3-ફેઝ = 415 V (R, Y, B + ન્યુટ્રલ).",
                ),
              },
              {
                key: L(
                  "Ampere (A — Current)",
                  "एम्पीयर (A — करंट)",
                  "એમ્પીયર (A — કરંટ)",
                ),
                value: L(
                  "Motor load: higher pressure, jam, or low voltage pulls MORE Amps; running dry pulls FEWER Amps.",
                  "मोटर का लोड: जाम, ज्यादा प्रेशर या कम वोल्टेज में ज्यादा एम्प; बिना पानी चलने पर कम एम्प।",
                  "મોટરનો લોડ: જામ, વધુ પ્રેશર કે ઓછા વોલ્ટેજમાં વધુ એમ્પ; પાણી વગર ચાલતા ઓછા એમ્પ.",
                ),
              },
              {
                key: L(
                  "HP, kW & Nameplate FLA",
                  "HP, kW और नेमप्लेट FLA",
                  "HP, kW અને નેમપ્લેટ FLA",
                ),
                value: L(
                  "1 HP = 0.746 kW (e.g., 1.50 HP = 1.10 kW). FLA (Full Load Amps) stamped on motor plate is max safe continuous current.",
                  "1 HP = 0.746 kW। मोटर की धातु प्लेट पर लिखा FLA अधिकतम सुरक्षित निरंतर करंट होता है।",
                  "1 HP = 0.746 kW. મોટરની પ્લેટ પર લખેલ FLA મહત્તમ સુરક્ષિત સતત કરંટ છે.",
                ),
              },
              {
                key: L(
                  "1:1 vs. 1:3 Panel & Why 1-Ph Amps Are 2.5–3× Higher",
                  "1:1 बनाम 1:3 पैनल और 1-फेज़ एम्प 2.5–3 गुना क्यों",
                  "1:1 વિરુદ્ધ 1:3 પેનલ અને 1-ફેઝ એમ્પ 2.5–3 ગણા કેમ",
                ),
                value: L(
                  "1:1 = both RWP & HPP 1-Phase (230V). 1:3 = RWP 1-Phase + HPP 3-Phase (415V). Same 2 HP motor pulls ~3.5 A on 3-Ph vs. ~10 A on 1-Ph!",
                  "1:1 में दोनों पंप 1-फेज़; 1:3 में RWP 1-फेज़ और HPP 3-फेज़। समान 2 HP मोटर 3-फेज़ पर ~3.5 A और 1-फेज़ पर ~10 A लेती है!",
                  "1:1 માં બંને પંપ 1-ફેઝ; 1:3 માં RWP 1-ફેઝ અને HPP 3-ફેઝ. સરખી 2 HP મોટર 3-ફેઝ પર ~3.5 A અને 1-ફેઝ પર ~10 A ખેંચે છે!",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "Capacitors (1-Ph) vs. SPP (3-Ph)",
                  "कैपेसिटर (1-Ph) बनाम SPP (3-Ph)",
                  "કેપેસિટર (1-Ph) વિરુદ્ધ SPP (3-Ph)",
                ),
                value: L(
                  "1-Phase motors use Start/Run capacitors (weak cap = humming & high Amps). 3-Phase panels use SPP to trip on missing phase or reversed R-Y-B wires.",
                  "1-फेज़ मोटर में स्टार्ट/रन कैपेसिटर होते हैं (खराब होने पर हम्मिंग आवाज़)। 3-फेज़ में SPP फेज़ फेल या उल्टे तारों से बचाता है।",
                  "1-ફેઝ મોટરમાં સ્ટાર્ટ/રન કેપેસિટર હોય છે (ખરાબ થાય તો હમિંગ અવાજ). 3-ફેઝમાં SPP ફેઝ ફેઇલ કે ઊંધા વાયરથી બચાવે છે.",
                ),
              },
              {
                key: L(
                  "Changes vs. Stays Same With Phase",
                  "फेज़ से क्या बदलता है और क्या नहीं",
                  "ફેઝથી શું બદલાય અને શું ન બદલાય",
                ),
                value: L(
                  "CHANGES: High Amp, Dry Run Amp, SPP (WORKING on 3-Ph / BYPASS on 1-Ph). STAYS SAME: Flushing, Operating Pressure (8–12 kg/cm²), LP/HP Delays, Voltage Limits (185V/265V).",
                  "बदलता है: High/Dry Run Amp, SPP। वही रहता है: फ्लशिंग, प्रेशर (8–12 kg/cm²), LP/HP डिले और वोल्टेज (185V/265V)।",
                  "બદલાય છે: High/Dry Run Amp, SPP. સરખું રહે છે: ફ્લશિંગ, પ્રેશર (8–12 kg/cm²), LP/HP ડિલે અને વોલ્ટેજ (185V/265V).",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m5_formula_tables",
        title: L(
          "5.3 Universal 3-Step Formula & 5.4 HP Lookup Tables",
          "5.3 यूनिवर्सल 3-स्टेप सूत्र और 5.4 HP-वार एम्पीयर टेबल",
          "5.3 યુનિવર્સલ 3-સ્ટેપ સૂત્ર અને 5.4 HP-મુજબ એમ્પીયર ટેબલ",
        ),
        blocks: [
          {
            id: "m5_formula_callout",
            type: "callout",
            tone: "info",
            title: L(
              "GOLDEN AMPERE FORMULA (Works for Any RWP or HPP)",
              "गोल्डन एम्पीयर सूत्र (किसी भी RWP या HPP हेतु)",
              "ગોલ્ડન એમ્પીયર સૂત્ર (કોઈપણ RWP કે HPP માટે)",
            ),
            body: L(
              "1. Measure Live Running Amp at normal pressure (8–12 kg/cm²) on LCD (must not exceed Nameplate FLA).\n2. HIGH AMP LIM SET = Running Amp × 1.25 (+20% to +25%). Example: 4.0 A → 5.0 A.\n3. DRY RUN AMP SET = Running Amp × 0.55 (50% to 60%). Example: 4.0 A → 2.0–2.2 A.",
              "1. सामान्य प्रेशर (8–12 kg/cm²) पर LCD से लाइव रनिंग एम्प पढ़ें।\n2. HIGH AMP LIM SET = रनिंग एम्प × 1.25 (+20% से +25%)। उदाहरण: 4.0 A → 5.0 A।\n3. DRY RUN AMP SET = रनिंग एम्प × 0.55 (50% से 60%)। उदाहरण: 4.0 A → 2.0–2.2 A।",
              "1. સામાન્ય પ્રેશર (8–12 kg/cm²) પર LCD પરથી લાઇવ રનિંગ એમ્પ વાંચો.\n2. HIGH AMP LIM SET = રનિંગ એમ્પ × 1.25 (+20% થી +25%). ઉદાહરણ: 4.0 A → 5.0 A.\n3. DRY RUN AMP SET = રનિંગ એમ્પ × 0.55 (50% થી 60%). ઉદાહરણ: 4.0 A → 2.0–2.2 A.",
            ),
          },
          {
            id: "m5_kv_3ph",
            type: "kv",
            heading: L(
              "Table A: Three-Phase (415V) HPP Motors",
              "टेबल A: थ्री-फेज़ (415V) HPP मोटर",
              "ટેબલ A: થ્રી-ફેઝ (415V) HPP મોટર",
            ),
            rows: [
              {
                key: L(
                  "2.0 HP (3-Ph, 415V)",
                  "2.0 HP (3-Ph, 415V)",
                  "2.0 HP (3-Ph, 415V)",
                ),
                value: L(
                  "Run: 3.0–3.5 A (FLA ~3.9A) | High: 4.5–5.0 A | Dry: 1.8–2.0 A",
                  "रनिंग: 3.0–3.5 A | High: 4.5–5.0 A | Dry: 1.8–2.0 A",
                  "રનિંગ: 3.0–3.5 A | High: 4.5–5.0 A | Dry: 1.8–2.0 A",
                ),
              },
              {
                key: L(
                  "3.0 HP (3-Ph, 415V)",
                  "3.0 HP (3-Ph, 415V)",
                  "3.0 HP (3-Ph, 415V)",
                ),
                value: L(
                  "Run: 4.5–5.2 A | High: 6.5 A | Dry: 2.5–3.0 A",
                  "रनिंग: 4.5–5.2 A | High: 6.5 A | Dry: 2.5–3.0 A",
                  "રનિંગ: 4.5–5.2 A | High: 6.5 A | Dry: 2.5–3.0 A",
                ),
              },
              {
                key: L(
                  "4.0 HP (3-Ph, 415V)",
                  "4.0 HP (3-Ph, 415V)",
                  "4.0 HP (3-Ph, 415V)",
                ),
                value: L(
                  "Run: 6.0–6.8 A | High: 8.0–8.5 A | Dry: 3.5 A",
                  "रनिंग: 6.0–6.8 A | High: 8.0–8.5 A | Dry: 3.5 A",
                  "રનિંગ: 6.0–6.8 A | High: 8.0–8.5 A | Dry: 3.5 A",
                ),
              },
              {
                key: L(
                  "5.0 HP (3-Ph, 415V)",
                  "5.0 HP (3-Ph, 415V)",
                  "5.0 HP (3-Ph, 415V)",
                ),
                value: L(
                  "Run: 7.5–8.5 A | High: 10.0–10.5 A | Dry: 4.0–4.5 A",
                  "रनिंग: 7.5–8.5 A | High: 10.0–10.5 A | Dry: 4.0–4.5 A",
                  "રનિંગ: 7.5–8.5 A | High: 10.0–10.5 A | Dry: 4.0–4.5 A",
                ),
              },
              {
                key: L(
                  "7.5 HP (3-Ph, 415V)",
                  "7.5 HP (3-Ph, 415V)",
                  "7.5 HP (3-Ph, 415V)",
                ),
                value: L(
                  "Run: 10.5–11.5 A | High: 13.5–14.0 A | Dry: 5.5–6.0 A",
                  "रनिंग: 10.5–11.5 A | High: 13.5–14.0 A | Dry: 5.5–6.0 A",
                  "રનિંગ: 10.5–11.5 A | High: 13.5–14.0 A | Dry: 5.5–6.0 A",
                ),
              },
            ],
          },
          {
            id: "m5_kv_1ph",
            type: "kv",
            heading: L(
              "Table B: Single-Phase (220–240V) Motors (RWP / 1-Ph HPP)",
              "टेबल B: सिंगल-फेज़ (220–240V) मोटर (RWP / 1-Ph HPP)",
              "ટેબલ B: સિંગલ-ફેઝ (220–240V) મોટર (RWP / 1-Ph HPP)",
            ),
            rows: [
              {
                key: L(
                  "0.5 HP (1-Ph, 240V RWP)",
                  "0.5 HP (1-Ph, 240V RWP)",
                  "0.5 HP (1-Ph, 240V RWP)",
                ),
                value: L(
                  "Run: 1.8–2.3 A (Max 2.5A) | High: 3.0 A | Dry: 1.0–1.2 A",
                  "रनिंग: 1.8–2.3 A | High: 3.0 A | Dry: 1.0–1.2 A",
                  "રનિંગ: 1.8–2.3 A | High: 3.0 A | Dry: 1.0–1.2 A",
                ),
              },
              {
                key: L(
                  "1.0 HP (1-Ph, 230V)",
                  "1.0 HP (1-Ph, 230V)",
                  "1.0 HP (1-Ph, 230V)",
                ),
                value: L(
                  "Run: 4.5–5.5 A | High: 6.5–7.0 A | Dry: 2.5 A",
                  "रनिंग: 4.5–5.5 A | High: 6.5–7.0 A | Dry: 2.5 A",
                  "રનિંગ: 4.5–5.5 A | High: 6.5–7.0 A | Dry: 2.5 A",
                ),
              },
              {
                key: L(
                  "1.5 HP (1-Ph, 220–240V)",
                  "1.5 HP (1-Ph, 220–240V)",
                  "1.5 HP (1-Ph, 220–240V)",
                ),
                value: L(
                  "Run: 6.5–8.0 A (FLA 8.0A) | High: 9.5–10.0 A | Dry: 3.5–4.0 A",
                  "रनिंग: 6.5–8.0 A | High: 9.5–10.0 A | Dry: 3.5–4.0 A",
                  "રનિંગ: 6.5–8.0 A | High: 9.5–10.0 A | Dry: 3.5–4.0 A",
                ),
              },
              {
                key: L(
                  "2.0 HP (1-Ph, 230V)",
                  "2.0 HP (1-Ph, 230V)",
                  "2.0 HP (1-Ph, 230V)",
                ),
                value: L(
                  "Run: 9.0–11.0 A | High: 13.0–13.5 A | Dry: 5.0 A",
                  "रनिंग: 9.0–11.0 A | High: 13.0–13.5 A | Dry: 5.0 A",
                  "રનિંગ: 9.0–11.0 A | High: 13.0–13.5 A | Dry: 5.0 A",
                ),
              },
              {
                key: L(
                  "3.0 HP (1-Ph, 230V)",
                  "3.0 HP (1-Ph, 230V)",
                  "3.0 HP (1-Ph, 230V)",
                ),
                value: L(
                  "Run: 13.0–15.0 A | High: 17.0–18.0 A | Dry: 7.0–7.5 A",
                  "रनिंग: 13.0–15.0 A | High: 17.0–18.0 A | Dry: 7.0–7.5 A",
                  "રનિંગ: 13.0–15.0 A | High: 17.0–18.0 A | Dry: 7.0–7.5 A",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m5_audits_care",
        title: L(
          "5.5 Real Site Audits & 5.7 Motor Care Rules",
          "5.5 वास्तविक साइट ऑडिट और 5.7 मोटर देखभाल के 7 नियम",
          "5.5 વાસ્તવિક સાઇટ ઓડિટ અને 5.7 મોટર કાળજીના 7 નિયમો",
        ),
        blocks: [
          {
            id: "m5_kv_sites",
            type: "kv",
            heading: L(
              "3 Real Site Worked Audits",
              "3 वास्तविक साइट उदाहरण",
              "3 વાસ્તવિક સાઇટ ઉદાહરણો",
            ),
            rows: [
              {
                key: L(
                  "Site 1: Mandir 500 LPH (1:3)",
                  "साइट 1: मंदिर 500 LPH (1:3)",
                  "સાઇટ 1: મંદિર 500 LPH (1:3)",
                ),
                value: L(
                  "RWP C.R.I. DORA 50 (0.5 HP 1-Ph, 2.5A) + HPP C.R.I. 2 HP 3-Ph (3.9A). Old unsafe: 6A/10A & RWP Stop LP 130S. Safe: RWP 3.0A/1.0A, HPP 4.8–5.0A/2.0A, RWP Stop 020S.",
                  "RWP 0.5HP (2.5A) व HPP 2HP 3-Ph (3.9A)। पुराना असुरक्षित: 6A/10A व 130S। सही सुरक्षित: RWP 3.0A/1.0A, HPP 4.8–5.0A/2.0A, RWP Stop 020S।",
                  "RWP 0.5HP (2.5A) અને HPP 2HP 3-Ph (3.9A). જૂનું અસુરક્ષિત: 6A/10A અને 130S. સાચું સુરક્ષિત: RWP 3.0A/1.0A, HPP 4.8–5.0A/2.0A, RWP Stop 020S.",
                ),
              },
              {
                key: L(
                  "Site 2: Lubi 1-Phase HPP (1:1)",
                  "साइट 2: Lubi 1-फेज़ HPP (1:1)",
                  "સાઇટ 2: Lubi 1-ફેઝ HPP (1:1)",
                ),
                value: L(
                  "LCR500152211 (1.5 HP/1.1 kW, 8.0A, Caps: Start 150–200 µF / Run 36 µF, Bearings 6204.C3/6203.C3). Run: 6.5–7.8A. Safe: HPP High 9.5–10.0A, Dry 3.5–4.0A (ON), Volt 185/265V, SPP BYPASS.",
                  "Lubi LCR500152211 (1.5 HP, 8.0A, स्टार्ट 150–200µF / रन 36µF)। सुरक्षित: HPP High 9.5–10.0A, Dry 3.5–4.0A (ON), 185/265V, SPP BYPASS।",
                  "Lubi LCR500152211 (1.5 HP, 8.0A, સ્ટાર્ટ 150–200µF / રન 36µF). સુરક્ષિત: HPP High 9.5–10.0A, Dry 3.5–4.0A (ON), 185/265V, SPP BYPASS.",
                ),
              },
              {
                key: L(
                  "Site 3: Large Commercial (1:3)",
                  "साइट 3: बड़ा कमर्शियल प्लांट (1:3)",
                  "સાઇટ 3: મોટો કોમર્શિયલ પ્લાન્ટ (1:3)",
                ),
                value: L(
                  "RWP Running 6.47A + HPP Lubi LCR-4 Running 9.15A. Old loose: Dry 1A/2A (OFF) & Voltage Trip OFF. Safe: RWP 8.5–9.0A / Dry 3.0A (ON); HPP 11.5–12.0A / Dry 4.5A (ON); Voltage Trip ON.",
                  "RWP 6.47A व HPP Lubi LCR-4 9.15A। सुरक्षित: RWP 8.5–9.0A / Dry 3.0A (ON); HPP 11.5–12.0A / Dry 4.5A (ON); Voltage Trip ON।",
                  "RWP 6.47A અને HPP Lubi LCR-4 9.15A. સુરક્ષિત: RWP 8.5–9.0A / Dry 3.0A (ON); HPP 11.5–12.0A / Dry 4.5A (ON); Voltage Trip ON.",
                ),
              },
            ],
          },
          {
            id: "m5_bullets_care",
            type: "bullets",
            heading: L(
              "7 Special Motor Care Rules (Capacitors & 3-Phase)",
              "मोटर सुरक्षा के 7 विशेष नियम",
              "મોટર સુરક્ષાના 7 ખાસ નિયમો",
            ),
            items: [
              L(
                "1. 1-Phase motor humming without spinning = dead Start/Run capacitor. Stop immediately and call electrician.",
                "1. 1-फेज़ मोटर 'हम्म' आवाज़ करे पर घूमे नहीं = कैपेसिटर खराब। तुरंत बंद कर इलेक्ट्रीशियन बुलाएं।",
                "1. 1-ફેઝ મોટર 'હમ' અવાજ કરે પણ ફરે નહીં = કેપેસિટર ખરાબ. તરત બંધ કરી ઇલેક્ટ્રિશિયન બોલાવો.",
              ),
              L(
                "2. Never run a 1-Phase HPP below 190 V — current shoots up and overheats windings.",
                "2. 1-फेज़ HPP को कभी 190 V से कम पर न चलाएं — वाइंडिंग जल्दी गर्म होकर जल जाती है।",
                "2. 1-ફેઝ HPP ને ક્યારેય 190 V થી ઓછા પર ન ચલાવો — વાઇન્ડિંગ ઝડપથી ગરમ થઈ બળી જાય છે.",
              ),
              L(
                "3. Never wire a 1-Phase standby motor directly to a 3-Phase contactor without proper Phase + Neutral rewiring by an electrician.",
                "3. 1-फेज़ मोटर को बिना इलेक्ट्रीशियन सीधे 3-फेज़ कॉन्टैक्टर पर न जोड़ें।",
                "3. 1-ફેઝ મોટરને ઇલેક્ટ્રિશિયન વગર સીધા 3-ફેઝ કોન્ટેક્ટરમાં ન જોડો.",
              ),
              L(
                "4. After any 3-Phase electrical work, bump HPP for 2 seconds and verify top fan rotation matches the arrow stamped on pump body.",
                "4. किसी भी 3-फेज़ वायरिंग कार्य के बाद 2 सेकंड HPP चलाकर फैन की दिशा तीर (arrow) से मिलाएं।",
                "4. કોઈપણ 3-ફેઝ વાયરિંગ કામ પછી 2 સેકન્ડ HPP ચલાવી ફેનની દિશા તીર (arrow) સાથે મેળવો.",
              ),
              L(
                "5. Always keep SPP TRIPING = WORKING on 3-Phase sites; if ever bypassed for a brief test, re-enable immediately.",
                "5. 3-फेज़ साइट पर SPP = WORKING अनिवार्य रखें; टेस्टिंग के बाद तुरंत वापस ON करें।",
                "5. 3-ફેઝ સાઇટ પર SPP = WORKING ફરજિયાત રાખો; ટેસ્ટિંગ પછી તરત પાછું ON કરો.",
              ),
              L(
                "6. Monthly clamp-meter balance check: R, Y, and B wire Amps should read nearly equal.",
                "6. महीने में एक बार क्लैम्प मीटर से R, Y, B तीनों तारों का एम्पीयर जांचें — तीनों बराबर होने चाहिए।",
                "6. મહિનામાં એકવાર ક્લેમ્પ મીટરથી R, Y, B ત્રણેય વાયરના એમ્પીયર તપાસો — ત્રણેય સરખા હોવા જોઈએ.",
              ),
              L(
                "7. Repeat Overload Trips (>2 times): STOP resetting! Inspect windings, capacitors, and bearings (e.g., 6204.C3 / 6203.C3).",
                "7. बार-बार ओवरलोड ट्रिप (>2 बार): रीसेट करना बंद करें! वाइंडिंग, कैपेसिटर व बेयरिंग जांचें।",
                "7. વારંવાર ઓવરલોડ ટ્રિપ (>2 વાર): રીસેટ કરવાનું બંધ કરો! વાઇન્ડિંગ, કેપેસિટર અને બેરિંગ તપાસો.",
              ),
            ],
          },
        ],
      },
    ],
  },
];
