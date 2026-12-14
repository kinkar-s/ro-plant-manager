import { LocalizedText, TrainingModule } from "@/types/models";

const L = (en: string, hi: string, gu: string): LocalizedText => ({
  en,
  hi,
  gu,
});

export const MODULES_6_TO_10: TrainingModule[] = [
  // ==========================================================================
  // MODULE 6: FILTER BACKWASH SOPS — MANUAL MPV & RX DICOM AUTO MPV
  // ==========================================================================
  {
    moduleId: "mod_6",
    order: 6,
    icon: "refresh-circle-outline",
    accent: "emerald",
    badgeLabel: L("Module 6", "मॉड्यूल 6", "મોડ્યુલ 6"),
    title: L(
      "Filter Backwash SOPs — Manual MPV & RX DICOM Auto MPV",
      "फिल्टर बैकवॉश SOP — मैनुअल MPV और RX DICOM ऑटो MPV",
      "ફિલ્ટર બેકવોશ SOP — મેન્યુઅલ MPV અને RX DICOM ઓટો MPV",
    ),
    subtitle: L(
      "6-step daily manual PSF/ACF backwash + RX DICOM F204Q2/Q4 7-step timer & Pwd 123 interlock",
      "रोज़ाना 6-स्टेप मैनुअल PSF/ACF बैकवॉश + RX DICOM 7-स्टेप सेटिंग व Pwd 123 इंटरलॉक",
      "રોજિંદા 6-સ્ટેપ મેન્યુઅલ PSF/ACF બેકવોશ + RX DICOM 7-સ્ટેપ સેટિંગ અને Pwd 123 ઇન્ટરલોક",
    ),
    sections: [
      {
        sectionId: "m6_manual",
        title: L(
          "6.1 Valve Positions & 6.2 Manual MPV 6-Step Backwash SOP",
          "6.1 वाल्व पोजीशन और 6.2 मैनुअल MPV 6-स्टेप बैकवॉश SOP",
          "6.1 વાલ્વ પોઝિશન અને 6.2 મેન્યુઅલ MPV 6-સ્ટેપ બેકવોશ SOP",
        ),
        blocks: [
          {
            id: "m6_kv_pos",
            type: "kv",
            rows: [
              {
                key: L(
                  "1. FILTER / SERVICE",
                  "1. FILTER / SERVICE",
                  "1. FILTER / SERVICE",
                ),
                value: L(
                  "Normal filtration: water enters top, flows down through sand/carbon bed cleanly to RO plant.",
                  "सामान्य फ़िल्ट्रेशन: पानी ऊपर से नीचे छनकर RO प्लांट में जाता है।",
                  "સામાન્ય ફિલ્ટરેશન: પાણી ઉપરથી નીચે ગળાઈને RO પ્લાન્ટમાં જાય છે.",
                ),
              },
              {
                key: L("2. BACKWASH", "2. BACKWASH", "2. BACKWASH"),
                value: L(
                  "Reverse washing: water shoots upward from bottom, lifting sand/carbon media and flushing trapped mud to drain.",
                  "उल्टी धुलाई: पानी नीचे से ऊपर जाकर मिट्टी और गाद को ड्रेन पाइप से बाहर निकालता है।",
                  "ઊલટી ધોલાઈ: પાણી નીચેથી ઉપર જઈને માટી અને કાદવને ડ્રેન પાઇપથી બહાર કાઢે છે.",
                ),
              },
              {
                key: L("3. FAST RINSE", "3. FAST RINSE", "3. FAST RINSE"),
                value: L(
                  "Downward settling rinse to drain for 2–5 minutes to settle media bed and clear cloudy water before FILTER.",
                  "मीडिया को बैठाने और मटमैला पानी ड्रेन में साफ करने के लिए नीचे की ओर 2–5 मिनट की धुलाई।",
                  "મીડિયાને બેસાડવા અને ડહોળું પાણી ડ્રેનમાં કાઢવા માટે નીચે તરફ 2–5 મિનિટની ધોલાઈ.",
                ),
              },
            ],
          },
          {
            id: "m6_warn_manual",
            type: "callout",
            tone: "danger",
            title: L(
              "CRITICAL MANUAL MPV WARNING",
              "मैनुअल MPV गंभीर चेतावनी",
              "મેન્યુઅલ MPV ગંભીર ચેતવણી",
            ),
            body: L(
              "NEVER press or turn the blue MPV lever while RWP is running! Water pressure tears the internal spider gasket or cracks the FRP tank/piping. Always stop RWP first.",
              "RWP चलते समय कभी नीला MPV लीवर न दबाएं या घुमाएं! प्रेशर से स्पाइडर गास्केट फट जाएगा या FRP वेसल टूट सकता है। हमेशा पहले RWP बंद करें।",
              "RWP ચાલુ હોય ત્યારે ક્યારેય બ્લુ MPV લીવર ન દબાવો કે ફેરવો! દબાણથી સ્પાઇડર ગાસ્કેટ ફાટી જશે કે FRP વેસલ તૂટી શકે છે. હંમેશા પહેલા RWP બંધ કરો.",
            ),
          },
          {
            id: "m6_steps_manual",
            type: "steps",
            heading: L(
              "Daily 6-Step Manual Backwash (PSF First, Then ACF)",
              "रोज़ाना 6-स्टेप मैनुअल बैकवॉश (पहले PSF, फिर ACF)",
              "રોજિંદા 6-સ્ટેપ મેન્યુઅલ બેકવોશ (પહેલા PSF, પછી ACF)",
            ),
            steps: [
              {
                title: L(
                  "Step 1 — Switch Panel to MANUAL (All Pumps OFF)",
                  "चरण 1 — पैनल MANUAL करें (दोनों पंप बंद)",
                  "પગલું 1 — પેનલ MANUAL કરો (બંને પંપ બંધ)",
                ),
                detail: L(
                  "Switch LCM panel to MANUAL mode and confirm BOTH RWP and HPP are completely OFF.",
                  "LCM पैनल MANUAL मोड में करें और सुनिश्चित करें कि RWP व HPP दोनों पूरी तरह बंद हैं।",
                  "LCM પેનલ MANUAL મોડમાં કરો અને ખાતરી કરો કે RWP અને HPP બંને પૂરા બંધ છે.",
                ),
              },
              {
                title: L(
                  "Step 2 — PSF Lever → BACKWASH",
                  "चरण 2 — PSF लीवर → BACKWASH",
                  "પગલું 2 — PSF લીવર → BACKWASH",
                ),
                detail: L(
                  "Press down and rotate ONLY the first tank's (PSF) blue MPV lever to BACKWASH. Keep ACF on FILTER.",
                  "केवल पहले टैंक (PSF) का नीला लीवर दबाकर BACKWASH पर घुमाएं। ACF को FILTER पर ही रखें।",
                  "ફક્ત પહેલા ટાંકા (PSF) નું બ્લુ લીવર દબાવીને BACKWASH પર ફેરવો. ACF ને FILTER પર જ રાખો.",
                ),
              },
              {
                title: L(
                  "Step 3 — Run ONLY RWP (5–7 Min) → Stop RWP",
                  "चरण 3 — केवल RWP चलाएं (5–7 मिनट) → बंद करें",
                  "પગલું 3 — ફક્ત RWP ચલાવો (5–7 મિનિટ) → બંધ કરો",
                ),
                detail: L(
                  "Press ► (RWP) to run ONLY RWP (NEVER run HPP!). Backwash 5–7 min until drain water looks clear, then stop RWP.",
                  "केवल ► (RWP) चलाएं (HPP कभी न चलाएं!)। 5–7 मिनट तक साफ पानी आने तक बैकवॉश करें, फिर RWP बंद करें।",
                  "ફક્ત ► (RWP) ચલાવો (HPP ક્યારેય ન ચલાવો!). 5–7 મિનિટ સુધી ચોખ્ખું પાણી આવે ત્યાં સુધી બેકવોશ કરી RWP બંધ કરો.",
                ),
              },
              {
                title: L(
                  "Step 4 — PSF Lever → RINSE (2–3 Min) → Stop RWP",
                  "चरण 4 — PSF लीवर → RINSE (2–3 मिनट) → बंद करें",
                  "પગલું 4 — PSF લીવર → RINSE (2–3 મિનિટ) → બંધ કરો",
                ),
                detail: L(
                  "With RWP STOPPED, turn PSF lever to RINSE. Run ONLY RWP for 2–3 minutes to settle the sand bed, then stop RWP.",
                  "RWP बंद रखते हुए PSF को RINSE पर घुमाएं। 2–3 मिनट केवल RWP चलाकर सैंड बैठाएं, फिर RWP बंद करें।",
                  "RWP બંધ રાખીને PSF ને RINSE પર ફેરવો. 2–3 મિનિટ ફક્ત RWP ચલાવી સેન્ડ બેસાડો, પછી RWP બંધ કરો.",
                ),
              },
              {
                title: L(
                  "Step 5 — PSF → FILTER, Repeat for ACF",
                  "चरण 5 — PSF को FILTER करें, अब ACF दोहराएं",
                  "પગલું 5 — PSF ને FILTER કરો, હવે ACF માટે કરો",
                ),
                detail: L(
                  "With RWP STOPPED, return PSF to FILTER. Repeat Steps 2–4 for ACF (Backwash 5–7 min → Rinse 2–3 min → FILTER).",
                  "RWP बंद रखकर PSF को FILTER पर लाएं। अब ACF के लिए चरण 2–4 दोहराएं (बैकवॉश 5–7 मि. → रिंस 2–3 मि. → FILTER)।",
                  "RWP બંધ રાખીને PSF ને FILTER પર લાવો. હવે ACF માટે પગલાં 2–4 ફરી કરો (બેકવોશ 5–7 મિ. → રિન્સ 2–3 મિ. → FILTER).",
                ),
              },
              {
                title: L(
                  "Step 6 — Verify Both on FILTER → Switch to AUTO",
                  "चरण 6 — दोनों FILTER जांचें → AUTO मोड करें",
                  "પગલું 6 — બંને FILTER તપાસો → AUTO મોડ કરો",
                ),
                detail: L(
                  "Visually confirm BOTH PSF and ACF levers are firmly locked in FILTER before switching LCM panel back to AUTO.",
                  "पैनल को AUTO में करने से पहले आंखों से जांचें कि PSF और ACF दोनों हैंडल FILTER में लॉक हैं।",
                  "પેનલને AUTO માં કરતા પહેલા નજરે તપાસો કે PSF અને ACF બંને હેન્ડલ FILTER માં લોક છે.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m6_auto_mpv",
        title: L(
          "6.3 RX DICOM (F204Q2 / F204Q4) Auto MPV 7-Step Programming",
          "6.3 RX DICOM (F204Q2 / F204Q4) ऑटो MPV 7-स्टेप सेटिंग",
          "6.3 RX DICOM (F204Q2 / F204Q4) ઓટો MPV 7-સ્ટેપ સેટિંગ",
        ),
        blocks: [
          {
            id: "m6_kv_dicom_btns",
            type: "kv",
            heading: L(
              "RX DICOM 4 Buttons & 3 Lights",
              "RX DICOM के 4 बटन और 3 लाइट",
              "RX DICOM ના 4 બટનો અને 3 લાઇટ",
            ),
            rows: [
              {
                key: L(
                  "Menu / Confirm (1st — Square)",
                  "Menu / Confirm (पहला — चौकोर)",
                  "Menu / Confirm (પહેલું — ચોરસ)",
                ),
                value: L(
                  "Enters settings, opens blinking edit, and saves value.",
                  "मेनू खोलता है, एडिट करता है और वैल्यू सेव करता है।",
                  "મેનુ ખોલે છે, એડિટ કરે છે અને વેલ્યુ સેવ કરે છે.",
                ),
              },
              {
                key: L(
                  "Manual / Return (2nd — Arrow)",
                  "Manual / Return (दूसरा — तीर)",
                  "Manual / Return (બીજું — તીર)",
                ),
                value: L(
                  "Exits without saving, OR triggers instant Manual Backwash / skips stage.",
                  "बिना सेव किए बाहर निकलें, या तुरंत मैनुअल बैकवॉश शुरू/स्किप करें।",
                  "સેવ કર્યા વગર બહાર નીકળો, અથવા તરત મેન્યુઅલ બેકવોશ શરૂ/સ્કિપ કરો.",
                ),
              },
              {
                key: L(
                  "Down (▼) & Up (▲) (3rd & 4th)",
                  "Down (▼) व Up (▲) (तीसरा व चौथा)",
                  "Down (▼) અને Up (▲) (ત્રીજું અને ચોથું)",
                ),
                value: L(
                  "Scrolls options, edits numbers. Hold BOTH 5 seconds to UNLOCK keypad.",
                  "विकल्प व अंक बदलें। कीपैड अनलॉक करने हेतु दोनों 5 सेकंड साथ दबाएं।",
                  "વિકલ્પ અને અંક બદલો. કીપેડ અનલોક કરવા બંને 5 સેકન્ડ સાથે દબાવો.",
                ),
              },
              {
                key: L(
                  "Lights: Red 'H' / 'minute' / Lock Dot",
                  "लाइट: लाल 'H' / 'minute' / लॉक डॉट",
                  "લાઇટ: લાલ 'H' / 'minute' / લોક ડોટ",
                ),
                value: L(
                  "'H' = Service Hours; 'minute' = Backwash/Rinse Minutes; Bottom-Right Dot = Keypad Locked.",
                  "'H' = सर्विस घंटे; 'minute' = बैकवॉश/रिंस मिनट; नीचे दायाँ डॉट = कीपैड लॉक।",
                  "'H' = સર્વિસ કલાક; 'minute' = બેકવોશ/રિન્સ મિનિટ; નીચે જમણું ટપકું = કીપેડ લોક.",
                ),
              },
            ],
          },
          {
            id: "m6_steps_dicom",
            type: "steps",
            heading: L(
              "7-Step Timer Setup (4–5 Hour Auto Cycle)",
              "7-स्टेप टाइमर सेटिंग (4–5 घंटे ऑटो साइकिल)",
              "7-સ્ટેપ ટાઇમર સેટિંગ (4–5 કલાક ઓટો સાઇકલ)",
            ),
            steps: [
              {
                title: L(
                  "1. Hold ▲ + ▼ Together (5 sec)",
                  "1. ▲ + ▼ साथ दबाएं (5 सेकंड)",
                  "1. ▲ + ▼ સાથે દબાવો (5 સેકન્ડ)",
                ),
                detail: L(
                  "Beep sounds and red Lock dot turns OFF — keypad unlocked.",
                  "बीप बजेगी और लाल लॉक डॉट बंद होगा — कीपैड अनलॉक।",
                  "બીપ વાગશે અને લાલ લોક ડોટ બંધ થશે — કીપેડ અનલોક.",
                ),
              },
              {
                title: L(
                  "2. Press Menu / Confirm Once",
                  "2. एक बार Menu / Confirm दबाएं",
                  "2. એકવાર Menu / Confirm દબાવો",
                ),
                detail: L(
                  "Check clock time of day; edit with ▲/▼ & press Menu/Confirm if needed.",
                  "घड़ी का समय जांचें; जरूरत हो तो ▲/▼ से सही कर Menu/Confirm दबाएं।",
                  "ઘડિયાળનો સમય તપાસો; જરૂર હોય તો ▲/▼ થી સેટ કરી Menu/Confirm દબાવો.",
                ),
              },
              {
                title: L(
                  "3. Press ▼ → 1-XX (Red 'H' Light ON)",
                  "3. ▼ दबाएं → 1-XX (लाल 'H' लाइट ON)",
                  "3. ▼ દબાવો → 1-XX (લાલ 'H' લાઇટ ON)",
                ),
                detail: L(
                  "SERVICE HOURS: Press Menu/Confirm, set 1-04 (4 hrs) or 1-05 (5 hrs), press Menu/Confirm to save.",
                  "सर्विस घंटे: Menu/Confirm दबाकर 1-04 (4 घंटे) या 1-05 (5 घंटे) सेट कर सेव करें।",
                  "સર્વિસ કલાક: Menu/Confirm દબાવી 1-04 (4 કલાક) કે 1-05 (5 કલાક) સેટ કરી સેવ કરો.",
                ),
              },
              {
                title: L(
                  "4. Press ▼ → 2-XX ('minute' Light ON)",
                  "4. ▼ दबाएं → 2-XX ('minute' लाइट ON)",
                  "4. ▼ દબાવો → 2-XX ('minute' લાઇટ ON)",
                ),
                detail: L(
                  "BACKWASH TIME: Set 2-05 to 2-08 (5–8 min; 10 min for muddy water) and save.",
                  "बैकवॉश समय: 2-05 से 2-08 (5–8 मिनट; गंदे पानी में 10 मि.) सेट कर सेव करें।",
                  "બેકવોશ સમય: 2-05 થી 2-08 (5–8 મિનિટ; ડહોળા પાણીમાં 10 મિ.) સેટ કરી સેવ કરો.",
                ),
              },
              {
                title: L(
                  "5. Press ▼ → 3-XX ('minute' Light ON)",
                  "5. ▼ दबाएं → 3-XX ('minute' लाइट ON)",
                  "5. ▼ દબાવો → 3-XX ('minute' લાઇટ ON)",
                ),
                detail: L(
                  "FAST RINSE TIME: Set 3-05 to 3-08 (5–8 min) and save.",
                  "फास्ट रिंस समय: 3-05 से 3-08 (5–8 मिनट) सेट कर सेव करें।",
                  "ફાસ્ટ રિન્સ સમય: 3-05 થી 3-08 (5–8 મિનિટ) સેટ કરી સેવ કરો.",
                ),
              },
              {
                title: L(
                  "6. Check Signal Codes b-01 & c-01",
                  "6. सिग्नल कोड b-01 व c-01 जांचें",
                  "6. સિગ્નલ કોડ b-01 અને c-01 તપાસો",
                ),
                detail: L(
                  "LCM panel interlock signal codes — LEAVE AT b-01 and c-01; DO NOT CHANGE!",
                  "LCM पैनल इंटरलॉक कोड — b-01 और c-01 पर ही रहने दें, कभी न बदलें!",
                  "LCM પેનલ ઇન્ટરલોક કોડ — b-01 અને c-01 પર જ રહેવા દો, ક્યારેય બદલશો નહીં!",
                ),
              },
              {
                title: L(
                  "7. Press Manual / Return Once",
                  "7. एक बार Manual / Return दबाएं",
                  "7. એકવાર Manual / Return દબાવો",
                ),
                detail: L(
                  "Returns to normal display; all settings saved. Keypad auto-locks after 1 minute.",
                  "सामान्य स्क्रीन वापस आती है और सेटिंग सेव हो जाती है। 1 मिनट बाद कीपैड खुद लॉक हो जाएगा।",
                  "સામાન્ય સ્ક્રીન પાછી આવે છે અને સેટિંગ સેવ થાય છે. 1 મિનિટ પછી કીપેડ જાતે લોક થઈ જશે.",
                ),
              },
            ],
          },
          {
            id: "m6_interlock_callout",
            type: "callout",
            tone: "success",
            title: L(
              "Mandatory Password 123 Interlock & 1-Minute Test",
              "अनिवार्य पासवर्ड 123 इंटरलॉक और 1-मिनट टेस्ट",
              "ફરજિયાત પાસવર્ડ 123 ઇન્ટરલોક અને 1-મિનિટ ટેસ્ટ",
            ),
            body: L(
              "1. In LCM Pwd 123 set AUTO MPV OPERATION = ON, MPV TYPE = RUNXIN NEW, NUMBER OF MPV = 1 (or 2).\n2. Unlock RX DICOM (▲+▼ 5s) & press Manual/Return once → valve shifts to '2 - Backwash'.\n3. Verify BOTH: (a) Drain pipe flows strongly AND (b) RWP is ON while HPP stays OFF on LCM panel.\n4. Press Manual/Return to step through '3 - Fast Rinse' back to '1 - Service'. NEVER unplug adapter mid-backwash.",
              "1. LCM Pwd 123 में AUTO MPV = ON, TYPE = RUNXIN NEW, संख्या 1 या 2 सेट करें।\n2. RX DICOM अनलॉक कर Manual/Return दबाएं → वाल्व '2-Backwash' में जाएगा।\n3. जांचें: (a) ड्रेन से तेज पानी आए और (b) LCM पर RWP चालू व HPP बंद रहे।\n4. Manual/Return से '3-Fast Rinse' व '1-Service' पर वापस लाएं। बैकवॉश के बीच एडॉप्टर कभी न निकालें।",
              "1. LCM Pwd 123 માં AUTO MPV = ON, TYPE = RUNXIN NEW, સંખ્યા 1 કે 2 સેટ કરો.\n2. RX DICOM અનલોક કરી Manual/Return દબાવો → વાલ્વ '2-Backwash' માં જશે.\n3. તપાસો: (a) ડ્રેનમાંથી જોરદાર પાણી આવે અને (b) LCM પર RWP ચાલુ અને HPP બંધ રહે.\n4. Manual/Return થી '3-Fast Rinse' અને '1-Service' પર પાછા લાવો. બેકવોશ વચ્ચે એડેપ્ટર ક્યારેય ન કાઢો.",
            ),
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 7: RO MEMBRANE AUTO FLUSHING (FSV) & DEEP CIP
  // ==========================================================================
  {
    moduleId: "mod_7",
    order: 7,
    icon: "sparkles-outline",
    accent: "blue",
    badgeLabel: L("Module 7", "मॉड्यूल 7", "મોડ્યુલ 7"),
    title: L(
      "RO Membrane Auto Flushing (FSV) & Deep Chemical Cleaning (CIP)",
      "RO मेम्ब्रेन ऑटो फ्लशिंग (FSV) और डीप केमिकल वॉश (CIP)",
      "RO મેમ્બ્રેન ઓટો ફ્લશિંગ (FSV) અને ડીપ કેમિકલ વોશ (CIP)",
    ),
    subtitle: L(
      "1-minute FSV verification test, 3 CIP trigger signs, Alkaline → Acidic sequence & 5 CIP safety rules",
      "1-मिनट FSV जांच, CIP के 3 संकेत, अल्कलाइन → एसिडिक क्रम और 5 CIP सुरक्षा नियम",
      "1-મિનિટ FSV તપાસ, CIP ના 3 સંકેતો, આલ્કલાઇન → એસિડિક ક્રમ અને 5 CIP સુરક્ષા નિયમો",
    ),
    sections: [
      {
        sectionId: "m7_fsv",
        title: L(
          "7.1 Auto Flush vs. CIP & 7.2 1-Minute FSV Practical Test",
          "7.1 ऑटो फ्लश बनाम CIP और 7.2 1-मिनट FSV प्रैक्टिकल टेस्ट",
          "7.1 ઓટો ફ્લશ વિરુદ્ધ CIP અને 7.2 1-મિનિટ FSV પ્રેક્ટિકલ ટેસ્ટ",
        ),
        blocks: [
          {
            id: "m7_kv_compare",
            type: "kv",
            rows: [
              {
                key: L(
                  "1. Auto Flushing (FSV)",
                  "1. ऑटो फ्लशिंग (FSV)",
                  "1. ઓટો ફ્લશિંગ (FSV)",
                ),
                value: L(
                  "100% automatic via LCM + 230V AC NC FSV on reject bypass. Runs at every startup + every 2–4 hrs to sweep loose salt & dirt off membrane.",
                  "LCM व FSV द्वारा 100% ऑटोमैटिक। हर स्टार्ट व हर 2–4 घंटे में मेम्ब्रेन से ढीला नमक और गंदगी बहाता है।",
                  "LCM અને FSV દ્વારા 100% ઓટોમેટિક. દરેક સ્ટાર્ટ અને દર 2–4 કલાકે મેમ્બ્રેન પરથી ક્ષાર અને કચરો ધોઈ નાખે છે.",
                ),
                highlight: "primary",
              },
              {
                key: L(
                  "2. Deep Chemical CIP",
                  "2. डीप केमिकल CIP",
                  "2. ડીપ કેમિકલ CIP",
                ),
                value: L(
                  "Manual recirculation with CIP tank & low-pressure pump every 2–6 months (or on trigger signs). Dissolves stubborn mineral scale (Acidic) & slime/biofilm (Alkaline).",
                  "CIP टैंक व लो-प्रेशर पंप से हर 2–6 महीने या संकेत मिलने पर। कठोर सफेद स्केल (एसिडिक) व चिपचिपी काई (अल्कलाइन) को घोलता है।",
                  "CIP ટાંકી અને લો-પ્રેશર પંપથી દર 2–6 મહિને કે સંકેત મળે ત્યારે. કઠણ ક્ષાર (એસિડિક) અને ચીકણી લીલ (આલ્કલાઇન) ઓગાળે છે.",
                ),
              },
            ],
          },
          {
            id: "m7_steps_fsv",
            type: "steps",
            heading: L(
              "1-Minute Practical FSV Verification Test",
              "FSV का 1-मिनट प्रैक्टिकल टेस्ट",
              "FSV નો 1-મિનિટ પ્રેક્ટિકલ ટેસ્ટ",
            ),
            steps: [
              {
                title: L(
                  "1. Start Plant in AUTO",
                  "1. प्लांट AUTO में चालू करें",
                  "1. પ્લાન્ટ AUTO માં ચાલુ કરો",
                ),
                detail: L(
                  "Save Pwd 007 Slow Flush ON (20–30s) & Interval ON (2–4 hrs), then start in AUTO.",
                  "Pwd 007 में Slow Flush ON (20–30s) व Interval ON (2–4 hrs) सेव कर AUTO में चलाएं।",
                  "Pwd 007 માં Slow Flush ON (20–30s) અને Interval ON (2–4 hrs) સેવ કરી AUTO માં ચલાવો.",
                ),
              },
              {
                title: L(
                  "2. Watch 6th LED (FSV)",
                  "2. 6वीं LED (FSV) देखें",
                  "2. 6ઠ્ઠી LED (FSV) જુઓ",
                ),
                detail: L(
                  "During the first 20–30 seconds, the FSV red LED MUST glow.",
                  "शुरू के 20–30 सेकंड में पैनल की 6वीं FSV लाल LED जलनी चाहिए।",
                  "શરૂઆતની 20–30 સેકન્ડમાં પેનલની 6ઠ્ઠી FSV લાલ LED ચાલુ થવી જોઈએ.",
                ),
              },
              {
                title: L(
                  "3. Check Pressure & Reject Drain",
                  "3. प्रेशर और ड्रेन फ्लो जांचें",
                  "3. પ્રેશર અને ડ્રેન ફ્લો તપાસો",
                ),
                detail: L(
                  "Membrane gauge needle stays near 0 kg/cm² and drain water surges strongly.",
                  "मेम्ब्रेन प्रेशर गेज 0 kg/cm² के पास रहेगा और ड्रेन पाइप से पानी तेज धार से निकलेगा।",
                  "મેમ્બ્રેન પ્રેશર ગેજ 0 kg/cm² પાસે રહેશે અને ડ્રેન પાઇપમાંથી પાણી જોરદાર આવશે.",
                ),
              },
              {
                title: L(
                  "4. Failure Action",
                  "4. खराबी पर कार्रवाई",
                  "4. ખામી હોય તો પગલું",
                ),
                detail: L(
                  "If FSV LED glows but pressure stays high & drain doesn't surge, FSV is missing/jammed/coil burnt — set Interval Flush OFF until fixed.",
                  "यदि FSV LED जले पर ड्रेन तेज न हो, तो FSV जाम या कॉइल जली है — ठीक होने तक Interval Flush OFF कर दें।",
                  "જો FSV LED ચાલુ થાય પણ ડ્રેન વધે નહીં, તો FSV જામ કે કોઇલ બળી ગઈ છે — ઠીક થાય ત્યાં સુધી Interval Flush OFF કરો.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m7_cip",
        title: L(
          "7.3 CIP Trigger Signs, 7.4 Two-Stage Sequence & 5 Safety Rules",
          "7.3 CIP के 3 संकेत, 7.4 दो-चरण प्रक्रिया और 5 सुरक्षा नियम",
          "7.3 CIP ના 3 સંકેતો, 7.4 બે-તબક્કાની પ્રક્રિયા અને 5 સુરક્ષા નિયમો",
        ),
        blocks: [
          {
            id: "m7_bullets_signs",
            type: "bullets",
            heading: L(
              "Schedule CIP Immediately When ANY 1 Sign Appears",
              "कोई भी 1 संकेत दिखे तो तुरंत CIP करें",
              "કોઈપણ 1 સંકેત દેખાય તો તરત CIP કરો",
            ),
            items: [
              L(
                "Sign 1 — Flow Drop: Pure RO Permeate flow drops 10%–15% below normal.",
                "संकेत 1 — फ्लो कमी: प्योर RO पानी का बहाव सामान्य से 10%–15% कम हो जाए।",
                "સંકેત 1 — ફ્લો ઘટાડો: પ્યોર RO પાણીનો પ્રવાહ સામાન્ય કરતાં 10%–15% ઘટી જાય.",
              ),
              L(
                "Sign 2 — Pressure / Delta P Rise: Operating pressure rises 15%–20%, OR Delta P (Inlet − Reject) > 1.5–2.0 kg/cm².",
                "संकेत 2 — प्रेशर / ΔP बढ़ना: प्रेशर 15%–20% बढ़ जाए या Delta P > 1.5–2.0 kg/cm² हो जाए।",
                "સંકેત 2 — પ્રેશર / ΔP વધારો: પ્રેશર 15%–20% વધે અથવા Delta P > 1.5–2.0 kg/cm² થાય.",
              ),
              L(
                "Sign 3 — Rising Pure TDS: Permeate TDS climbs steadily (+5%–10% salt passage).",
                "संकेत 3 — प्योर TDS बढ़ना: शुद्ध पानी का TDS लगातार बढ़ने लगे (+5%–10%)।",
                "સંકેત 3 — પ્યોર TDS વધવો: શુદ્ધ પાણીનો TDS સતત વધવા લાગે (+5%–10%).",
              ),
            ],
          },
          {
            id: "m7_steps_cip",
            type: "steps",
            heading: L(
              "Exact 2-Stage CIP Order (Alkaline FIRST, Acidic SECOND)",
              "सटीक 2-स्टेज CIP क्रम (पहले अल्कलाइन, फिर एसिडिक)",
              "ચોક્કસ 2-સ્ટેજ CIP ક્રમ (પહેલા આલ્કલાઇન, પછી એસિડિક)",
            ),
            steps: [
              {
                title: L(
                  "Stage 1: Alkaline Wash FIRST (pH 11–12)",
                  "स्टेज 1: पहले अल्कलाइन वॉश (pH 11–12)",
                  "સ્ટેજ 1: પહેલા આલ્કલાઇન વોશ (pH 11–12)",
                ),
                detail: L(
                  "Removes sticky biofilm/slime, organic dirt & oil. 1) Flush with clean RO water. 2) Circulate Alkaline solution at LOW pressure (2–3 kg/cm²) for 30–60 min. 3) Stop pump & SOAK 30–60 min. 4) Flush thoroughly with clean RO water until pH is neutral.",
                  "काई, बायोफिल्म व तेल हटाता है। 1) साफ RO पानी से फ्लश करें। 2) कम प्रेशर (2–3 kg/cm²) पर 30–60 मि. घुमाएं। 3) 30–60 मि. सोक (भिगोकर) रखें। 4) न्यूट्रल pH आने तक साफ RO पानी से धोएं।",
                  "લીલ, બાયોફિલ્મ અને ચીકાશ દૂર કરે છે. 1) શુદ્ધ RO પાણીથી ફ્લશ કરો. 2) ઓછા દબાણે (2–3 kg/cm²) 30–60 મિ. ફેરવો. 3) 30–60 મિ. પલાળી રાખો. 4) ન્યુટ્રલ pH આવે ત્યાં સુધી શુદ્ધ RO પાણીથી ધુઓ.",
                ),
              },
              {
                title: L(
                  "Stage 2: Acidic Wash SECOND (pH 2–3)",
                  "स्टेज 2: दूसरा एसिडिक वॉश (pH 2–3)",
                  "સ્ટેજ 2: બીજો એસિડિક વોશ (pH 2–3)",
                ),
                detail: L(
                  "Start ONLY AFTER Stage 1 is fully flushed neutral! Dissolves hard white Ca/Mg scale & iron. 1) Circulate Acidic solution at LOW pressure (2–3 kg/cm²) for 30–60 min. 2) Soak 30–60 min. 3) Flush with clean RO water until drain pH is completely neutral before restarting plant.",
                  "स्टेज 1 पूरी तरह साफ फ्लश करने के बाद ही शुरू करें! सफेद स्केल व आयरन घोलता है। 1) 2–3 kg/cm² पर 30–60 मि. घुमाएं। 2) 30–60 मि. सोक करें। 3) ड्रेन pH न्यूट्रल होने तक साफ RO पानी से फ्लश करें।",
                  "સ્ટેજ 1 સંપૂર્ણ ફ્લશ થયા પછી જ શરૂ કરો! કઠણ સફેદ ક્ષાર અને આયર્ન ઓગાળે છે. 1) 2–3 kg/cm² પર 30–60 મિ. ફેરવો. 2) 30–60 મિ. પલાળો. 3) ડ્રેન pH ન્યુટ્રલ થાય ત્યાં સુધી શુદ્ધ RO પાણીથી ફ્લશ કરો.",
                ),
              },
            ],
          },
          {
            id: "m7_cip_danger",
            type: "callout",
            tone: "danger",
            title: L(
              "5 Golden Safety Rules for CIP",
              "CIP के 5 स्वर्णिम सुरक्षा नियम",
              "CIP ના 5 સુવર્ણ સુરક્ષા નિયમો",
            ),
            body: L(
              "1. Mix CIP chemicals ONLY in Pure RO water (NEVER raw borewell water).\n2. NEVER mix Acid and Alkaline chemicals together; always neutral-flush between stages and wear gloves & goggles.\n3. LOW pressure ONLY (2–3 kg/cm²) — NEVER run HPP during CIP.\n4. Zero chlorine tolerance (<0.1 ppm).\n5. Prevention beats CIP: keep Antiscalant DT filled & FSV active daily.",
              "1. CIP केमिकल केवल शुद्ध RO पानी में घोलें (कच्चे पानी में कभी नहीं)।\n2. एसिड और अल्कलाइन कभी न मिलाएं; दस्ताने व चश्मा पहनें।\n3. केवल कम प्रेशर (2–3 kg/cm²) — CIP में HPP कभी न चलाएं।\n4. क्लोरीन < 0.1 ppm रखें।\n5. रोज़ एंटीस्केलेंट व FSV चालू रखकर CIP की जरूरत कम करें।",
              "1. CIP કેમિકલ ફક્ત શુદ્ધ RO પાણીમાં જ ઓગાળો (કાચા પાણીમાં ક્યારેય નહીં).\n2. એસિડ અને આલ્કલાઇન ક્યારેય ભેગા ન કરો; હાથમોજા અને ચશ્મા પહેરો.\n3. ફક્ત ઓછું દબાણ (2–3 kg/cm²) — CIP માં HPP ક્યારેય ન ચલાવો.\n4. ક્લોરિન < 0.1 ppm રાખો.\n5. રોજ એન્ટિસ્કેલન્ટ અને FSV ચાલુ રાખી CIP ની જરૂરિયાત ઘટાડો.",
            ),
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 8: FAULT CODES, ALARMS & STEP-BY-STEP TROUBLESHOOTING
  // ==========================================================================
  {
    moduleId: "mod_8",
    order: 8,
    icon: "medkit-outline",
    accent: "rose",
    badgeLabel: L("Module 8", "मॉड्यूल 8", "મોડ્યુલ 8"),
    title: L(
      "Fault Codes, Alarms & Step-by-Step Troubleshooting",
      "फॉल्ट कोड, अलार्म और चरण-दर-चरण समाधान",
      "ફોલ્ટ કોડ, એલાર્મ અને સ્ટેપ-બાય-સ્ટેપ ઉકેલ",
    ),
    subtitle: L(
      "Deep fixes for HPP Dry Run & LPS, all 10 additional alarms, 4-step restart & emergency stop",
      "HPP ड्राई रन व LPS का समाधान, सभी 10 अन्य अलार्म, 4-स्टेप रीस्टार्ट और इमरजेंसी स्टॉप",
      "HPP ડ્રાય રન અને LPS નો ઉકેલ, બધા 10 અન્ય એલાર્મ, 4-સ્ટેપ રીસ્ટાર્ટ અને ઇમરજન્સી સ્ટોપ",
    ),
    sections: [
      {
        sectionId: "m8_top2",
        title: L(
          "8.1 Deep-Dive Fixes: HPP Dry Run & Low Pressure (LPS)",
          "8.1 दो सबसे आम ट्रिप: HPP Dry Run और Low Pressure (LPS)",
          "8.1 બે સૌથી સામાન્ય ટ્રિપ: HPP Dry Run અને Low Pressure (LPS)",
        ),
        blocks: [
          {
            id: "m8_steps_dryrun",
            type: "steps",
            heading: L(
              "Fault 1: HPP DRY RUN TRIP! (HPP Starved of Water)",
              "फॉल्ट 1: HPP DRY RUN TRIP! (पंप को पानी कम मिलना)",
              "ફોલ્ટ 1: HPP DRY RUN TRIP! (પંપને પાણી ઓછું મળવું)",
            ),
            steps: [
              {
                title: L(
                  "1. Check RWT & RWP",
                  "1. RWT और RWP जांचें",
                  "1. RWT અને RWP તપાસો",
                ),
                detail: L(
                  "Verify Raw Water Tank has water and RWP is running smoothly with steady feed pressure.",
                  "जांचें कि RWT में पानी है और RWP सही प्रेशर से पानी आगे भेज रहा है।",
                  "તપાસો કે RWT માં પાણી છે અને RWP બરાબર દબાણથી પાણી આગળ મોકલે છે.",
                ),
              },
              {
                title: L(
                  "2. Check PP Micron Filter & Air Lock",
                  "2. PP माइक्रोन फिल्टर व एयर लॉक जांचें",
                  "2. PP માઇક્રોન ફિલ્ટર અને એર લોક તપાસો",
                ),
                detail: L(
                  'Press RED air-release button on 20" Big Blue housing. If PP filter is brown/black/choked, install a brand-new 5-micron cartridge.',
                  '20" बिग ब्लू पर लाल एयर बटन दबाएं। PP फिल्टर भूरा/काला होने पर नया 5-माइक्रोन कार्ट्रिज लगाएं।',
                  '20" બિગ બ્લુ પર લાલ એર બટન દબાવો. PP ફિલ્ટર ભૂરો/કાળો હોય તો નવો 5-માઇક્રોન કાર્ટ્રિજ લગાવો.',
                ),
              },
              {
                title: L(
                  "3. Check MPVs & Line Valves",
                  "3. MPV और पाइप वाल्व जांचें",
                  "3. MPV અને પાઇપ વાલ્વ તપાસો",
                ),
                detail: L(
                  "Confirm PSF & ACF handles are on FILTER and no feed ball valve is closed.",
                  "पुष्टि करें कि PSF/ACF हैंडल FILTER पर हैं और कोई बॉल वाल्व बंद नहीं है।",
                  "ખાતરી કરો કે PSF/ACF હેન્ડલ FILTER પર છે અને કોઈ બોલ વાલ્વ બંધ નથી.",
                ),
              },
              {
                title: L(
                  "4. Verify HPP DRY RUN AMP (Pwd 007)",
                  "4. HPP DRY RUN AMP जांचें (Pwd 007)",
                  "4. HPP DRY RUN AMP તપાસો (Pwd 007)",
                ),
                detail: L(
                  "Should be ~50% of normal running Amp (e.g., 4.0–4.5 A for 9 A pump); too high causes false trips.",
                  "सामान्य रनिंग एम्प का ~50% होना चाहिए; बहुत ज्यादा सेट करने पर फाल्स ट्रिप आते हैं।",
                  "સામાન્ય રનિંગ એમ્પના ~50% હોવું જોઈએ; વધુ સેટ કરવાથી ફોલ્સ ટ્રિપ આવે છે.",
                ),
              },
            ],
          },
          {
            id: "m8_steps_lps",
            type: "steps",
            heading: L(
              "Fault 2: LOW PRESSURE BEFORE HPP (LPS Red LED)",
              "फॉल्ट 2: LOW PRESSURE BEFORE HPP (LPS लाल LED)",
              "ફોલ્ટ 2: LOW PRESSURE BEFORE HPP (LPS લાલ LED)",
            ),
            steps: [
              {
                title: L(
                  "1. PP Micron Filter (80% of Cases!)",
                  "1. PP माइक्रोन फिल्टर (80% मामले!)",
                  "1. PP માઇક્રોન ફિલ્ટર (80% કિસ્સા!)",
                ),
                detail: L(
                  "Open Big Blue housing, replace mud-choked 5-micron PP cartridge with a new one, and press red button to bleed air.",
                  "बिग ब्लू खोलकर चोक PP कार्ट्रिज बदलें और लाल बटन से हवा निकालें।",
                  "બિગ બ્લુ ખોલીને ચોક PP કાર્ટ્રિજ બદલો અને લાલ બટનથી હવા કાઢો.",
                ),
              },
              {
                title: L(
                  "2. Backwash PSF & ACF Vessels",
                  "2. PSF और ACF बैकवॉश करें",
                  "2. PSF અને ACF બેકવોશ કરો",
                ),
                detail: L(
                  "Choked sand/carbon beds drop feed pressure. Switch to MANUAL and run Backwash + Rinse using ONLY RWP.",
                  "चोक सैंड/कार्बन से प्रेशर गिरता है। MANUAL में केवल RWP से बैकवॉश + रिंस करें।",
                  "ચોક સેન્ડ/કાર્બનથી પ્રેશર ઘટે છે. MANUAL માં ફક્ત RWP થી બેકવોશ + રિન્સ કરો.",
                ),
              },
              {
                title: L(
                  "3. Inspect RWP & Suction Pipe",
                  "3. RWP व सक्शन पाइप जांचें",
                  "3. RWP અને સક્શન પાઇપ તપાસો",
                ),
                detail: L(
                  "Verify RWP spins, inlet valve is 100% open, and suction pipe/foot-valve has no air leak or blockage.",
                  "जांचें कि RWP घूम रहा है, इनलेट वाल्व पूरा खुला है और सक्शन पाइप में हवा या कचरा नहीं है।",
                  "તપાસો કે RWP ફરે છે, ઇનલેટ વાલ્વ પૂરો ખુલ્લો છે અને સક્શન પાઇપમાં હવા કે કચરો નથી.",
                ),
              },
              {
                title: L(
                  "4. Verify AFTER LP TRIP DELAY (Pwd 007)",
                  "4. AFTER LP TRIP DELAY जांचें (Pwd 007)",
                  "4. AFTER LP TRIP DELAY તપાસો (Pwd 007)",
                ),
                detail: L(
                  "Must be 010–015 sec (max 020s). Setting 000 sec causes repeated nuisance trips on tiny ripples.",
                  "010–015 सेकंड (मैक्स 020s) रखें। 000s रखने पर हल्के उतार-चढ़ाव पर प्लांट बार-बार बंद होता है।",
                  "010–015 સેકન્ડ (મેક્સ 020s) રાખો. 000s રાખવાથી નાના ફેરફારમાં પ્લાન્ટ વારંવાર બંધ થાય છે.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m8_10_alarms",
        title: L(
          "8.2 All 10 Additional Panel Alarms — Quick Fix Chart",
          "8.2 सभी 10 अन्य पैनल अलार्म — त्वरित समाधान चार्ट",
          "8.2 બધા 10 અન્ય પેનલ એલાર્મ — ઝડપી ઉકેલ ચાર્ટ",
        ),
        blocks: [
          {
            id: "m8_kv_alarms",
            type: "kv",
            rows: [
              {
                key: L(
                  "RWP DRY RUN TRIP!",
                  "RWP DRY RUN TRIP!",
                  "RWP DRY RUN TRIP!",
                ),
                value: L(
                  "Check RWT water level, prime suction pipe to clear air, inspect foot-valve. Keep RWP Dry Run ~50% of running Amp.",
                  "RWT पानी, सक्शन पाइप की हवा व फुट-वाल्व जांचें। RWP Dry Run ~50% रखें।",
                  "RWT પાણી, સક્શન પાઇપની હવા અને ફૂટ-વાલ્વ તપાસો. RWP Dry Run ~50% રાખો.",
                ),
              },
              {
                key: L(
                  "HIGH PRESSURE (HPS Red LED)",
                  "HIGH PRESSURE (HPS लाल LED)",
                  "HIGH PRESSURE (HPS લાલ LED)",
                ),
                value: L(
                  "Pressure > 15–16 kg/cm². Open SS Reject Valve slightly to return to 8–12 kg/cm². If still >14 with valve open, membrane needs CIP.",
                  "प्रेशर > 15–16 kg/cm²। SS रिजेक्ट वाल्व थोड़ा खोलें। फिर भी >14 रहे तो CIP वॉश करें।",
                  "પ્રેશર > 15–16 kg/cm². SS રિજેક્ટ વાલ્વ થોડો ખોલો. તો પણ >14 રહે તો CIP વોશ કરો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "HPP OVERLOAD / HIGH AMP!",
                  "HPP OVERLOAD / HIGH AMP!",
                  "HPP OVERLOAD / HIGH AMP!",
                ),
                value: L(
                  "Keep plant OFF! Do NOT keep restarting. Check pump heat, jam, over-pressure, or 1-Ph capacitor. Call technician if it trips twice.",
                  "प्लांट बंद रखें! बार-बार चालू न करें। हीट, जाम, प्रेशर या 1-Ph कैपेसिटर जांचें; 2 बार ट्रिप पर टेक्नीशियन बुलाएं।",
                  "પ્લાન્ટ બંધ રાખો! વારંવાર ચાલુ ન કરો. ગરમી, જામ, પ્રેશર કે 1-Ph કેપેસિટર તપાસો; 2 વાર ટ્રિપ થાય તો ટેકનિશિયન બોલાવો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "RWP OVERLOAD / HIGH AMP!",
                  "RWP OVERLOAD / HIGH AMP!",
                  "RWP OVERLOAD / HIGH AMP!",
                ),
                value: L(
                  "Leave OFF. Check impeller debris/jam, tight bearings, or weak voltage/capacitor. Call electrician.",
                  "बंद रखें। इम्पेलर जाम, बेयरिंग या कम वोल्टेज/कैपेसिटर की जांच कराएं।",
                  "બંધ રાખો. ઇમ્પેલર જામ, બેરિંગ કે ઓછા વોલ્ટેજ/કેપેસિટરની તપાસ કરાવો.",
                ),
                highlight: "danger",
              },
              {
                key: L(
                  "SPP TRIP / R-Y-B PHASE ERROR",
                  "SPP TRIP / R-Y-B फेज़ एरर",
                  "SPP TRIP / R-Y-B ફેઝ એરર",
                ),
                value: L(
                  "Missing 1 of 3 phases OR reversed sequence. Check 3-Ph MCB/fuses; electrician corrects R-Y-B. NEVER bypass SPP.",
                  "3 में से 1 फेज़ गायब या उल्टा क्रम। MCB/फ्यूज जांचें; इलेक्ट्रीशियन से R-Y-B सही कराएं। SPP कभी बंद न करें।",
                  "3 માંથી 1 ફેઝ ગયો અથવા ઊંધો ક્રમ. MCB/ફ્યુઝ તપાસો; ઇલેક્ટ્રિશિયન પાસે R-Y-B ઠીક કરાવો. SPP ક્યારેય બંધ ન કરો.",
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
                  "Grid < 185 V or > 265 V. Wait for normal 220–240 V power or check stabilizer. Keep Voltage Trip ON.",
                  "बिजली < 185 V या > 265 V। सामान्य 220–240 V आने का इंतजार करें या स्टेबलाइज़र जांचें।",
                  "વીજળી < 185 V કે > 265 V. સામાન્ય 220–240 V આવવાની રાહ જુઓ અથવા સ્ટેબિલાઇઝર તપાસો.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "RAW WATER TANK EMPTY!",
                  "RAW WATER TANK EMPTY!",
                  "RAW WATER TANK EMPTY!",
                ),
                value: L(
                  "RWT Red LED ON. Refill RWT; if tank is full, check RWT float cable & counterweight. Auto-restarts when filled.",
                  "RWT भरें; यदि टैंक भरा है तो फ्लोट केबल जांचें। पानी भरते ही प्लांट अपने आप चल पड़ेगा।",
                  "RWT ભરો; જો ટાંકી ભરેલી હોય તો ફ્લોટ કેબલ તપાસો. પાણી ભરાતા જ પ્લાન્ટ જાતે ચાલુ થશે.",
                ),
              },
              {
                key: L(
                  "TREATED WATER TANK FULL!",
                  "TREATED WATER TANK FULL!",
                  "TREATED WATER TANK FULL!",
                ),
                value: L(
                  "TWT Red LED ON — normal standby, not a fault! If tank is empty yet LED stays ON, inspect TWT float switch.",
                  "सामान्य स्टैंडबाय — कोई खराबी नहीं! यदि टैंक खाली है फिर भी LED जले, तो TWT फ्लोट जांचें।",
                  "સામાન્ય સ્ટેન્ડબાય — કોઈ ખામી નથી! જો ટાંકી ખાલી હોય છતાં LED ચાલુ રહે, તો TWT ફ્લોટ તપાસો.",
                ),
                highlight: "success",
              },
              {
                key: L(
                  "DOSING TANK EMPTY!",
                  "DOSING TANK EMPTY!",
                  "DOSING TANK EMPTY!",
                ),
                value: L(
                  "Refill DT with diluted Antiscalant + RO water and bleed air from dosing pump head/tubing. Never run without Antiscalant.",
                  "DT में एंटीस्केलेंट + RO पानी भरें व पंप की हवा निकालें। बिना एंटीस्केलेंट प्लांट न चलाएं।",
                  "DT માં એન્ટિસ્કેલન્ટ + RO પાણી ભરો અને પંપની હવા કાઢો. એન્ટિસ્કેલન્ટ વગર પ્લાન્ટ ન ચલાવો.",
                ),
                highlight: "warning",
              },
              {
                key: L(
                  "HIGH TDS (Online / Handheld)",
                  "HIGH TDS (ऑनलाइन / हैंडहेल्ड)",
                  "HIGH TDS (ઓનલાઇન / હેન્ડહેલ્ડ)",
                ),
                value: L(
                  "Verify with handheld meter. Check TDS Blending Valve (too open?), check Reject pressure, run Auto Flush. Persistent high TDS = O-ring leak, chlorine burn, or scaled membrane.",
                  "हैंडहेल्ड मीटर से जांचें। TDS मिक्सिंग वाल्व व प्रेशर देखें, ऑटो फ्लश चलाएं। लगातार ज्यादा TDS = O-रिंग लीक, क्लोरीन क्षति या स्केल्ड मेम्ब्रेन।",
                  "હેન્ડહેલ્ડ મીટરથી તપાસો. TDS મિક્સિંગ વાલ્વ અને પ્રેશર જુઓ, ઓટો ફ્લશ ચલાવો. સતત ઊંચો TDS = O-રિંગ લીક, ક્લોરિન નુકસાન કે સ્કેલ્ડ મેમ્બ્રેન.",
                ),
                highlight: "warning",
              },
            ],
          },
        ],
      },
      {
        sectionId: "m8_restart_emergency",
        title: L(
          "8.3 Safe 4-Step Restart & 4 Red-Alert Emergency Stops",
          "8.3 सुरक्षित 4-स्टेप रीस्टार्ट और 4 रेड-अलर्ट इमरजेंसी स्टॉप",
          "8.3 સુરક્ષિત 4-સ્ટેપ રીસ્ટાર્ટ અને 4 રેડ-એલર્ટ ઇમરજન્સી સ્ટોપ",
        ),
        blocks: [
          {
            id: "m8_steps_restart",
            type: "steps",
            steps: [
              {
                title: L(
                  "Step 1 — Read the Screen First",
                  "चरण 1 — पहले स्क्रीन पढ़ें",
                  "પગલું 1 — પહેલા સ્ક્રીન વાંચો",
                ),
                detail: L(
                  "Never flip MCB blindly. Note exact LCD fault message and which of the 7 LEDs is glowing.",
                  "बिना देखे स्विच न दबाएं। पहले LCD मैसेज और जलती हुई LED नोट करें।",
                  "જોયા વગર સ્વિચ ન દબાવો. પહેલા LCD મેસેજ અને ચાલુ LED નોંધો.",
                ),
              },
              {
                title: L(
                  "Step 2 — Fix the Physical Cause",
                  "चरण 2 — असली कारण ठीक करें",
                  "પગલું 2 — સાચું કારણ ઠીક કરો",
                ),
                detail: L(
                  "Fill tank, replace PP filter, backwash PSF/ACF, adjust Reject Valve, or refill Dosing Tank.",
                  "टैंक भरें, PP बदलें, बैकवॉश करें, रिजेक्ट वाल्व सेट करें या डोज़िंग भरें।",
                  "ટાંકી ભરો, PP બદલો, બેકવોશ કરો, રિજેક્ટ વાલ્વ સેટ કરો કે ડોઝિંગ ભરો.",
                ),
              },
              {
                title: L(
                  "Step 3 — Reset Once Cleanly",
                  "चरण 3 — एक बार साफ रीसेट करें",
                  "પગલું 3 — એકવાર ચોખ્ખું રીસેટ કરો",
                ),
                detail: L(
                  "Turn black panel switch (0/1) OFF, wait 5 full seconds, and switch ON (or press AUTO/MANUAL).",
                  "काला स्विच (0/1) बंद करें, पूरे 5 सेकंड रुकें और फिर चालू करें।",
                  "કાળી સ્વિચ (0/1) બંધ કરો, પૂરી 5 સેકન્ડ રાહ જુઓ અને પછી ચાલુ કરો.",
                ),
              },
              {
                title: L(
                  "Step 4 — Two-Strike Stop Rule",
                  "चरण 4 — दो-बार ट्रिप स्टॉप नियम",
                  "પગલું 4 — બે-વાર ટ્રિપ સ્ટોપ નિયમ",
                ),
                detail: L(
                  "If the same fault trips MORE THAN 2 TIMES, STOP immediately — do NOT try a 3rd restart. Call supervisor/technician.",
                  "यदि वही फॉल्ट 2 से अधिक बार ट्रिप हो, तो तुरंत रुक जाएं — 3री बार कोशिश न करें, सुपरवाइज़र/टेक्नीशियन बुलाएं।",
                  "જો તે જ ફોલ્ટ 2 થી વધુ વાર ટ્રિપ થાય, તો તરત અટકી જાઓ — 3જી વાર પ્રયાસ ન કરો, સુપરવાઇઝર/ટેકનિશિયન બોલાવો.",
                ),
              },
            ],
          },
          {
            id: "m8_emergency",
            type: "callout",
            tone: "danger",
            title: L(
              "4 RED-ALERT EMERGENCY STOP CONDITIONS",
              "4 रेड-अलर्ट इमरजेंसी स्टॉप स्थितियाँ",
              "4 રેડ-એલર્ટ ઇમરજન્સી સ્ટોપ પરિસ્થિતિઓ",
            ),
            body: L(
              "1. Repeated OVERLOAD or SPP PHASE ERROR — forcing restarts burns windings in seconds.\n2. Burning smell, smoke, sparks, or loud grinding noise — drop main wall MCB immediately; do not touch wet panels/pipes.\n3. Uncontrolled High Pressure (>15 kg/cm²) even after opening SS Reject Valve.\n4. ZERO-TOLERANCE RULE: NEVER disable DRY RUN, VOLTAGE TRIP, SPP, LPS, or HPS.",
              "1. बार-बार OVERLOAD या SPP एरर — जबरदस्ती चलाने पर मोटर सेकंडों में जल जाएगी।\n2. जलने की बदबू, धुआँ, चिंगारी या तेज घिसने की आवाज़ — तुरंत मेन MCB गिराएं।\n3. SS रिजेक्ट वाल्व खोलने पर भी प्रेशर >15 kg/cm² रहना।\n4. सख्त नियम: DRY RUN, VOLTAGE TRIP, SPP, LPS या HPS कभी बंद न करें।",
              "1. વારંવાર OVERLOAD કે SPP એરર — બળજબરી ચાલુ કરવાથી મોટર સેકન્ડોમાં બળી જશે.\n2. બળવાની વાસ, ધુમાડો, તણખા કે જોરદાર ઘસાવાનો અવાજ — તરત મેઇન MCB બંધ કરો.\n3. SS રિજેક્ટ વાલ્વ ખોલ્યા પછી પણ પ્રેશર >15 kg/cm² રહેવું.\n4. કડક નિયમ: DRY RUN, VOLTAGE TRIP, SPP, LPS કે HPS ક્યારેય બંધ ન કરો.",
            ),
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 9: PLANT SAFETY — 10 GOLDEN RULES & DAILY 4-POINT CHECKLIST
  // ==========================================================================
  {
    moduleId: "mod_9",
    order: 9,
    icon: "shield-checkmark-outline",
    accent: "emerald",
    badgeLabel: L("Module 9", "मॉड्यूल 9", "મોડ્યુલ 9"),
    title: L(
      "Plant Safety — 10 Golden Rules & Daily 4-Point Checklist",
      "प्लांट सुरक्षा — 10 स्वर्णिम नियम और दैनिक 4-पॉइंट चेकलिस्ट",
      "પ્લાન્ટ સુરક્ષા — 10 સુવર્ણ નિયમો અને દૈનિક 4-પોઇન્ટ ચેકલિસ્ટ",
    ),
    subtitle: L(
      "Non-negotiable operational discipline protecting motors, FRP vessels, valves & RO membranes",
      "मोटर, FRP वेसल, वाल्व और मेम्ब्रेन की सुरक्षा हेतु 10 अनिवार्य नियम व शिफ्ट चेकलिस्ट",
      "મોટર, FRP વેસલ, વાલ્વ અને મેમ્બ્રેનની સુરક્ષા માટે 10 ફરજિયાત નિયમો અને શિફ્ટ ચેકલિસ્ટ",
    ),
    sections: [
      {
        sectionId: "m9_10_rules",
        title: L(
          "9.1 The 10 Golden Rules of Commercial RO Operation",
          "9.1 कमर्शियल RO संचालन के 10 स्वर्णिम नियम",
          "9.1 કોમર્શિયલ RO સંચાલનના 10 સુવર્ણ નિયમો",
        ),
        blocks: [
          {
            id: "m9_steps_10",
            type: "steps",
            steps: [
              {
                title: L(
                  "Rule 1 — NEVER Turn Manual MPV While Pump Runs",
                  "नियम 1 — पंप चलते समय मैनुअल MPV कभी न घुमाएं",
                  "નિયમ 1 — પંપ ચાલુ હોય ત્યારે મેન્યુઅલ MPV ક્યારેય ન ફેરવો",
                ),
                detail: L(
                  "Always stop RWP first — prevents spider gasket tear or FRP vessel crack.",
                  "पहले RWP बंद करें — स्पाइडर गास्केट व वेसल फटने से बचाता है।",
                  "પહેલા RWP બંધ કરો — સ્પાઇડર ગાસ્કેટ અને વેસલ ફાટતા બચાવે છે.",
                ),
              },
              {
                title: L(
                  "Rule 2 — Confirm Both MPVs on FILTER Before HPP",
                  "नियम 2 — HPP चलाने से पहले दोनों MPV FILTER पर जांचें",
                  "નિયમ 2 — HPP ચાલુ કરતા પહેલા બંને MPV FILTER પર તપાસો",
                ),
                detail: L(
                  "Both PSF and ACF levers must be firmly locked in FILTER before AUTO mode.",
                  "AUTO करने से पहले PSF व ACF दोनों हैंडल FILTER में लॉक होने चाहिए।",
                  "AUTO કરતા પહેલા PSF અને ACF બંને હેન્ડલ FILTER માં લોક હોવા જોઈએ.",
                ),
              },
              {
                title: L(
                  "Rule 3 — NEVER Close SS Reject Valve Fully",
                  "नियम 3 — SS रिजेक्ट वाल्व कभी पूरा बंद न करें",
                  "નિયમ 3 — SS રિજેક્ટ વાલ્વ ક્યારેય પૂરો બંધ ન કરો",
                ),
                detail: L(
                  "Closing it while HPP runs spikes pressure >20 kg/cm² and bursts the RO membrane.",
                  "HPP चलते समय पूरा बंद करने से प्रेशर >20 kg/cm² होकर मेम्ब्रेन फाड़ सकता है।",
                  "HPP ચાલુ હોય ત્યારે પૂરો બંધ કરવાથી પ્રેશર >20 kg/cm² થઈ મેમ્બ્રેન ફાટી શકે છે.",
                ),
              },
              {
                title: L(
                  "Rule 4 — NEVER Run HPP During Filter Backwash",
                  "नियम 4 — फिल्टर बैकवॉश में HPP कभी न चलाएं",
                  "નિયમ 4 — ફિલ્ટર બેકવોશમાં HPP ક્યારેય ન ચલાવો",
                ),
                detail: L(
                  "Manual backwash is strictly done in MANUAL mode using ONLY RWP.",
                  "मैनुअल बैकवॉश हमेशा MANUAL मोड में केवल RWP से किया जाता है।",
                  "મેન્યુઅલ બેકવોશ હંમેશા MANUAL મોડમાં ફક્ત RWP થી જ થાય છે.",
                ),
              },
              {
                title: L(
                  "Rule 5 — NEVER Run Any Pump Dry",
                  "नियम 5 — किसी भी पंप को कभी सूखा न चलाएं",
                  "નિયમ 5 — કોઈપણ પંપને ક્યારેય સૂકો ન ચલાવો",
                ),
                detail: L(
                  "Confirm water in RWT and zero air leaks in suction pipe before running RWP or HPP.",
                  "पंप चलाने से पहले RWT में पानी और सक्शन पाइप में एयर लीक न होना जांचें।",
                  "પંપ ચલાવતા પહેલા RWT માં પાણી અને સક્શન પાઇપમાં એર લીક નથી તે તપાસો.",
                ),
              },
              {
                title: L(
                  "Rule 6 — Inspect Antiscalant Dosing Daily",
                  "नियम 6 — रोज़ाना एंटीस्केलेंट डोज़िंग जांचें",
                  "નિયમ 6 — રોજ એન્ટિસ્કેલન્ટ ડોઝિંગ તપાસો",
                ),
                detail: L(
                  "Keep DT filled, verify red pulse LED blinks, and listen for steady 'tick-tick' sound.",
                  "DT भरा रखें, लाल पल्स LED चमकती हुई देखें और नियमित 'टिक-टिक' आवाज़ सुनें।",
                  "DT ભરેલું રાખો, લાલ પલ્સ LED ચમકતી જુઓ અને નિયમિત 'ટિક-ટિક' અવાજ સાંભળો.",
                ),
              },
              {
                title: L(
                  "Rule 7 — Stop Immediately on Noise, Heat, or Leak",
                  "नियम 7 — अजीब आवाज़, हीट या लीकेज पर तुरंत बंद करें",
                  "નિયમ 7 — અલગ અવાજ, ગરમી કે લીકેજ પર તરત બંધ કરો",
                ),
                detail: L(
                  "Flip panel switch to '0' immediately if HPP grinds, overheats, or leaks under pressure.",
                  "यदि HPP अजीब आवाज़ करे, गर्म हो या प्रेशर में लीक करे तो तुरंत पैनल '0' करें।",
                  "જો HPP અલગ અવાજ કરે, ગરમ થાય કે દબાણમાં લીક કરે તો તરત પેનલ '0' કરો.",
                ),
              },
              {
                title: L(
                  "Rule 8 — Replace 5-Micron PP Cartridges on Time",
                  "नियम 8 — समय पर 5-माइक्रोन PP कार्ट्रिज बदलें",
                  "નિયમ 8 — સમયસર 5-માઇક્રોન PP કાર્ટ્રિજ બદલો",
                ),
                detail: L(
                  "Change every 15–30 days or whenever brown/choked/LP trips (never wash & reuse).",
                  "हर 15–30 दिन में या भूरा/चोक/LP ट्रिप होने पर नया लगाएं (धोकर दोबारा न लगाएं)।",
                  "દર 15–30 દિવસે અથવા ભૂરો/ચોક/LP ટ્રિપ થાય ત્યારે નવો લગાવો (ધોઈને ફરી ન વાપરો).",
                ),
              },
              {
                title: L(
                  "Rule 9 — Never Cut Main Wall Power Directly",
                  "नियम 9 — सीधे दीवार का मेन पावर न काटें",
                  "નિયમ 9 — સીધો દિવાલનો મેઇન પાવર બંધ ન કરો",
                ),
                detail: L(
                  "Always stop plant cleanly from the LCM panel first before turning OFF wall MCB.",
                  "मेन MCB बंद करने से पहले हमेशा LCM पैनल स्विच से प्लांट बंद करें।",
                  "મેઇન MCB બંધ કરતા પહેલા હંમેશા LCM પેનલ સ્વિચથી પ્લાન્ટ બંધ કરો.",
                ),
              },
              {
                title: L(
                  "Rule 10 — Never Tamper With Password Settings",
                  "नियम 10 — बिना अनुमति पासवर्ड सेटिंग न बदलें",
                  "નિયમ 10 — મંજૂરી વગર પાસવર્ડ સેટિંગ ન બદલો",
                ),
                detail: L(
                  "Do not alter Amp limits, Voltage trips, TDS offsets, or Pwd 234 switches without supervisor/technician approval.",
                  "सुपरवाइज़र या टेक्नीशियन की अनुमति के बिना एम्प, वोल्टेज, ऑफसेट या Pwd 234 न छेड़ें।",
                  "સુપરવાઇઝર કે ટેકનિશિયનની મંજૂરી વગર એમ્પ, વોલ્ટેજ, ઓફસેટ કે Pwd 234 ન બદલો.",
                ),
              },
            ],
          },
        ],
      },
      {
        sectionId: "m9_daily_4pt",
        title: L(
          "9.2 Daily 4-Point Quick Worker Checklist",
          "9.2 हर शिफ्ट शुरू करने पर 4-पॉइंट चेकलिस्ट",
          "9.2 દરેક શિફ્ટ શરૂ કરતી વખતે 4-પોઇન્ટ ચેકલિસ્ટ",
        ),
        blocks: [
          {
            id: "m9_callout_4pt",
            type: "callout",
            tone: "success",
            title: L(
              "Check These 4 Items Every Single Shift",
              "हर शिफ्ट में ये 4 बातें जरूर जांचें",
              "દરેક શિફ્ટમાં આ 4 બાબતો ખાસ તપાસો",
            ),
            body: L(
              "1. Chemical & Filters: Antiscalant present in DT, dosing pump ticking/blinking, PSF/ACF backwash on schedule.\n2. Pressure & Delta P: Operating pressure steady at 8–12 kg/cm², Delta P < 1.5–2.0 kg/cm².\n3. Auto Membrane Wash (FSV): FSV LED glows on startup/interval and drain surges strongly.\n4. Electrical Health & Quality: Voltage 200–250 V, normal RWP/HPP Amps, Permeate TDS 50–120 ppm.",
              "1. केमिकल व फिल्टर: DT में एंटीस्केलेंट है, पंप टिक-टिक/ब्लिंक कर रहा है, PSF/ACF बैकवॉश समय पर है।\n2. प्रेशर व ΔP: ऑपरेटिंग प्रेशर 8–12 kg/cm² और Delta P < 1.5–2.0 kg/cm²।\n3. ऑटो फ्लश (FSV): स्टार्ट/इंटरवल पर FSV LED जले व ड्रेन तेज बहे।\n4. बिजली व गुणवत्ता: वोल्टेज 200–250 V, RWP/HPP एम्प सामान्य, प्योर TDS 50–120 ppm।",
              "1. કેમિકલ અને ફિલ્ટર: DT માં એન્ટિસ્કેલન્ટ છે, પંપ ટિક-ટિક/બ્લિંક થાય છે, PSF/ACF બેકવોશ સમયસર છે.\n2. પ્રેશર અને ΔP: ઓપરેટિંગ પ્રેશર 8–12 kg/cm² અને Delta P < 1.5–2.0 kg/cm².\n3. ઓટો ફ્લશ (FSV): સ્ટાર્ટ/ઇન્ટરવલ પર FSV LED ચાલુ થાય અને ડ્રેન જોરદાર વહે.\n4. વીજળી અને ગુણવત્તા: વોલ્ટેજ 200–250 V, RWP/HPP એમ્પ સામાન્ય, પ્યોર TDS 50–120 ppm.",
            ),
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // MODULE 10: PRINTABLE OPERATOR LOGSHEETS (DAILY SHIFT & CIP RECORDS)
  // ==========================================================================
  {
    moduleId: "mod_10",
    order: 10,
    icon: "document-text-outline",
    accent: "indigo",
    badgeLabel: L("Module 10", "मॉड्यूल 10", "મોડ્યુલ 10"),
    title: L(
      "Printable Operator Logsheets (Daily Shift & CIP Records)",
      "प्रिंटेबल ऑपरेटर लॉगशीट (दैनिक शिफ्ट और CIP रिकॉर्ड)",
      "પ્રિન્ટેબલ ઓપરેટર લોગશીટ (દૈનિક શિફ્ટ અને CIP રેકોર્ડ)",
    ),
    subtitle: L(
      "Generate branded A4 blank shift operations & membrane CIP logsheet PDFs for site binders",
      "साइट बाइंडर के लिए संगठन हेडर सहित खाली A4 शिफ्ट व CIP लॉगशीट PDF प्रिंट करें",
      "સાઇટ બાઇન્ડર માટે સંસ્થાના હેડર સાથે ખાલી A4 શિફ્ટ અને CIP લોગશીટ PDF પ્રિન્ટ કરો",
    ),
    sections: [
      {
        sectionId: "m10_sheets",
        title: L(
          "10.1 Daily Shift & 10.2 Membrane CIP Logsheets",
          "10.1 दैनिक शिफ्ट और 10.2 मेम्ब्रेन CIP लॉगशीट",
          "10.1 દૈનિક શિફ્ટ અને 10.2 મેમ્બ્રેન CIP લોગશીટ",
        ),
        blocks: [
          {
            id: "m10_shift_sheet",
            type: "logsheet",
            sheetKind: "daily_shift",
            title: L(
              "10.1 Daily RO Plant Shift Operations Logsheet",
              "10.1 दैनिक RO प्लांट शिफ्ट संचालन लॉगशीट",
              "10.1 દૈનિક RO પ્લાન્ટ શિફ્ટ સંચાલન લોગશીટ",
            ),
            description: L(
              "A4 Landscape sheet branded with your Organization header — includes columns for Date/Time, Grid Volt, RWP Amp, HPP Amp, Inlet/Reject Pressure, RO Flow, Reject Flow, Pure TDS, Dosing/PP/Backwash, and Operator Sign.",
              "आपके संगठन हेडर सहित A4 लैंडस्केप शीट — तारीख/समय, वोल्टेज, RWP/HPP एम्प, इनलेट/रिजेक्ट प्रेशर, RO/रिजेक्ट फ्लो, TDS, डोज़िंग/PP/बैकवॉश व हस्ताक्षर कॉलम।",
              "તમારી સંસ્થાના હેડર સાથે A4 લેન્ડસ્કેપ શીટ — તારીખ/સમય, વોલ્ટેજ, RWP/HPP એમ્પ, ઇનલેટ/રિજેક્ટ પ્રેશર, RO/રિજેક્ટ ફ્લો, TDS, ડોઝિંગ/PP/બેકવોશ અને સહી કોલમ.",
            ),
          },
          {
            id: "m10_cip_sheet",
            type: "logsheet",
            sheetKind: "cip_record",
            title: L(
              "10.2 RO Membrane Auto-Wash & CIP Chemical Cleaning Record",
              "10.2 RO मेम्ब्रेन ऑटो-वॉश व CIP केमिकल क्लीनिंग रिकॉर्ड",
              "10.2 RO મેમ્બ્રેન ઓટો-વોશ અને CIP કેમિકલ ક્લીનિંગ રેકોર્ડ",
            ),
            description: L(
              "A4 Landscape sheet branded with your Organization header — tracks Date, Wash Type (Auto FSV / Alkaline CIP / Acidic CIP), Before Wash & After Wash (Pressure/Flow/TDS), Chemical Used / pH / Remarks, and Tech Sign.",
              "आपके संगठन हेडर सहित A4 शीट — तारीख, वॉश प्रकार (Auto FSV / Alk CIP / Acid CIP), वॉश से पहले व बाद के मान, केमिकल/pH और टेक्नीशियन हस्ताक्षर।",
              "તમારી સંસ્થાના હેડર સાથે A4 શીટ — તારીખ, વોશ પ્રકાર (Auto FSV / Alk CIP / Acid CIP), વોશ પહેલા અને પછીના માપ, કેમિકલ/pH અને ટેકનિશિયન સહી.",
            ),
          },
        ],
      },
    ],
  },
];
