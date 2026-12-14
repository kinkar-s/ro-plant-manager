import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import type { AppLanguage } from "@/constants/i18n";
import { DEFAULT_LCM_CALCULATOR_CONFIG } from "@/constants/lcmCalculatorConfig";
import { logAdminActivity } from "@/services/activityLogService";
import {
    exportHtmlAsPdf,
    shareWhatsAppTextSummary,
} from "@/services/reportService";
import {
    AmpAccuracyTier,
    LcmAuditFinding,
    LcmAuditInput,
    LcmCalculatorConfig,
    LcmCalculatorInput,
    LcmMotorInput,
    LocalizedText,
    LocalUserSession,
    MotorPhase,
    OrganizationSettings,
} from "@/types/models";
import {
    buildOrgHeaderHtml,
    buildPdfFooterHtml,
    escapeHtml,
    PDF_BASE_CSS,
} from "@/utils/pdfTemplate";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
    updateDoc,
} from "firebase/firestore";

const CALC_CONFIG_DOC_ID = "lcmCalculatorConfig";
const CALC_CONFIG_CACHE_KEY = "ro_lcm_calc_config_cache_v1";

// ============================================================================
// OUTPUT TYPES
// ============================================================================
export interface MotorCalculationResult {
  tier: AmpAccuracyTier;
  estimatedRunningAmp: number;
  highAmpLimit: number;
  highAmpRange: string;
  dryRunAmp: number;
  dryRunRange: string;
  overNameplateWarning: LocalizedText | null;
}

export interface LcmCalculationResult {
  summary: {
    panelModel: LcmCalculatorInput["panelModel"];
    rwpTier: AmpAccuracyTier;
    hppTier: AmpAccuracyTier;
    rwp: MotorCalculationResult;
    hpp: MotorCalculationResult;
    operatingPressureRange: string;
  };
  password007: {
    flushingSettings: {
      slowFlushing: string;
      slowFlushingTime: string;
      hppOnDelayTime: string;
      fastFlushing: string;
      fastFlushingTime: string;
      flushingIntervalOperation: string;
      flushingIntervalTime: string;
    };
    pumpOverAmpereSettings: {
      rwpHighAmpLimSet: string;
      rwpHighAmpSafeRange: string;
      hppHighAmpLimSet: string;
      hppHighAmpSafeRange: string;
    };
    pumpDryRunSettings: {
      rwPumpDryRunOperation: string;
      rwpDryRunAmpSet: string;
      rwpDryRunSafeRange: string;
      hpPumpDryRunOperation: string;
      hppDryRunAmpSet: string;
      hppDryRunSafeRange: string;
    };
    lowHiPressureSettings: {
      afterLpTripDelay: string;
      afterHpTripDelay: string;
      rwpStopAfterLpTripDelay: string;
    };
    displaySettings: {
      displayFunctionScrolling: string;
      conductivityDisplay: string;
      tdsDisplay: string;
      tdsOffsetPlus: string;
      tdsOffsetMinus: string;
      condOffsetPlus: string;
      condOffsetMinus: string;
    };
    incomingVoltageSettings: {
      voltageTrippingOperation: string;
      lowVoltageTrip: string;
      highVoltageTrip: string;
      sppTripping: string;
      voltageOffsetPlus: string;
      voltageOffsetMinus: string;
    };
  };
  password123: {
    mpvOperation: string;
    mpvType: string;
    numberOfMpv: number;
  };
  password234: {
    rawWaterTankSwitch: string;
    treatedWaterTankSwitch: string;
    dosingChemicalTankSwitch: string;
    lowPressureSwitch: string;
    highPressureSwitch: string;
  };
  dynamicSafetyNotes: LocalizedText[];
}

// ============================================================================
// CORE AMPERE & PANEL SETTINGS ENGINE (PURE FUNCTIONS — 100% OFFLINE SAFE)
// ============================================================================
export function roundAmp(val: number, step = 0.1): number {
  return Number((Math.round(val / step) * step).toFixed(1));
}

export function estimateRunningAmpFromHp(
  hp: number,
  phase: MotorPhase,
  config: LcmCalculatorConfig = DEFAULT_LCM_CALCULATOR_CONFIG,
): number {
  const safeHp = Math.max(0.25, Number(hp) || 0.5);
  const table =
    phase === "3-phase"
      ? config.typicalRunningAmps3Ph
      : config.typicalRunningAmps1Ph;
  const key = String(safeHp);

  if (table && typeof table[key] === "number" && table[key] > 0) {
    return table[key];
  }

  // Universal fallback electrical formula for uncommon HP ratings
  const rawFla =
    phase === "3-phase"
      ? (safeHp * 746) / (1.732 * 415 * 0.78 * 0.85)
      : (safeHp * 746) / (230 * 0.72 * 0.85);
  return roundAmp(rawFla * 0.85);
}

export function calculateMotorProtection(
  motor: LcmMotorInput,
  config: LcmCalculatorConfig = DEFAULT_LCM_CALCULATOR_CONFIG,
): MotorCalculationResult {
  const hp = Math.max(0.25, Number(motor.hp) || 0.5);
  const phase = motor.phase;
  const nameplateFla =
    motor.nameplateFla && motor.nameplateFla > 0 ? motor.nameplateFla : null;
  const actualRunningAmp =
    motor.actualRunningAmp && motor.actualRunningAmp > 0
      ? motor.actualRunningAmp
      : null;

  let tier: AmpAccuracyTier = "hp";
  let baselineAmp: number;
  let highAmp: number;
  let dryRunAmp: number;

  if (actualRunningAmp !== null) {
    tier = "live";
    baselineAmp = actualRunningAmp;
    highAmp = roundAmp(actualRunningAmp * config.highAmpMultiplierLive);
    dryRunAmp = roundAmp(actualRunningAmp * config.dryRunMultiplierLive);

    // Guardrail: cap High Amp near Nameplate FLA * 1.25 if live amp is unusually high
    if (nameplateFla !== null && highAmp > nameplateFla * 1.3) {
      highAmp = roundAmp(nameplateFla * 1.25);
    }
  } else if (nameplateFla !== null) {
    tier = "fla";
    baselineAmp = roundAmp(nameplateFla * 0.85);
    highAmp = roundAmp(nameplateFla * config.highAmpMultiplierFla);
    dryRunAmp = roundAmp(nameplateFla * config.dryRunMultiplierFla);
  } else {
    tier = "hp";
    baselineAmp = estimateRunningAmpFromHp(hp, phase, config);
    highAmp = roundAmp(baselineAmp * config.highAmpMultiplierLive);
    dryRunAmp = roundAmp(baselineAmp * config.dryRunMultiplierLive);
  }

  // Safety sanity clamp: Dry Run stays cleanly below baseline, High Amp cleanly above
  dryRunAmp = Math.max(0.5, Math.min(dryRunAmp, roundAmp(baselineAmp * 0.7)));
  highAmp = Math.max(roundAmp(baselineAmp + 0.5), highAmp);

  const overNameplateWarning: LocalizedText | null =
    nameplateFla !== null &&
    actualRunningAmp !== null &&
    actualRunningAmp > nameplateFla
      ? {
          en: `WARNING: Live Running Amp (${actualRunningAmp} A) exceeds Nameplate FLA (${nameplateFla} A). Check pressure, low voltage, capacitor, or motor jam immediately!`,
          hi: `चेतावनी: लाइव रनिंग एम्प (${actualRunningAmp} A) नेमप्लेट FLA (${nameplateFla} A) से अधिक है! तुरंत प्रेशर, कम वोल्टेज, कैपेसिटर या मोटर जाम जांचें।`,
          gu: `ચેતવણી: લાઇવ રનિંગ એમ્પ (${actualRunningAmp} A) નેમપ્લેટ FLA (${nameplateFla} A) કરતાં વધારે છે! તરત જ પ્રેશર, ઓછા વોલ્ટેજ, કેપેસિટર અથવા મોટર જામ તપાસો.`,
        }
      : null;

  return {
    tier,
    estimatedRunningAmp: baselineAmp,
    highAmpLimit: highAmp,
    highAmpRange: `${roundAmp(Math.max(baselineAmp + 0.3, highAmp - 0.3))} – ${roundAmp(highAmp + 0.2)} A`,
    dryRunAmp,
    dryRunRange: `${roundAmp(Math.max(0.5, dryRunAmp - 0.2))} – ${roundAmp(dryRunAmp + 0.2)} A`,
    overNameplateWarning,
  };
}

export function calculateLcmSettings(
  input: LcmCalculatorInput,
  config: LcmCalculatorConfig = DEFAULT_LCM_CALCULATOR_CONFIG,
): LcmCalculationResult {
  const rwpCalc = calculateMotorProtection(input.rwp, config);
  const hppCalc = calculateMotorProtection(input.hpp, config);

  const hasAnyThreePhase =
    input.panelModel === "1:3" ||
    input.panelModel === "3:3" ||
    input.rwp.phase === "3-phase" ||
    input.hpp.phase === "3-phase";

  const hasAnySinglePhase =
    input.rwp.phase === "1-phase" || input.hpp.phase === "1-phase";

  const hppOnDelay =
    input.hpp.phase === "3-phase" && input.hpp.hp >= 2
      ? "008–010 sec"
      : "005 sec";

  const lowV =
    input.voltageSenseMode === "415v_ll"
      ? config.lowVoltageTrip415
      : config.lowVoltageTrip230;
  const highV =
    input.voltageSenseMode === "415v_ll"
      ? config.highVoltageTrip415
      : config.highVoltageTrip230;

  const dynamicSafetyNotes: LocalizedText[] = [
    {
      en: `Maintain RO operating pressure between ${config.operatingPressureRange} using the SS Reject Valve (NEVER close fully while HPP runs).`,
      hi: `SS रिजेक्ट वाल्व से RO ऑपरेटिंग प्रेशर ${config.operatingPressureRange} के बीच रखें (HPP चलते समय वाल्व कभी पूरा बंद न करें)।`,
      gu: `SS રિજેક્ટ વાલ્વથી RO ઓપરેટિંગ પ્રેશર ${config.operatingPressureRange} વચ્ચે રાખો (HPP ચાલુ હોય ત્યારે વાલ્વ ક્યારેય પૂરો બંધ ન કરો).`,
    },
    {
      en: "Never set High Amp Limit equal to or lower than Dry Run Amp, and never bypass LPS/HPS in Password 234.",
      hi: "High Amp को कभी Dry Run Amp के बराबर या कम न रखें, और Password 234 में LPS/HPS कभी OFF न करें।",
      gu: "High Amp ક્યારેય Dry Run Amp જેટલું કે ઓછું ન રાખો, અને Password 234 માં LPS/HPS ક્યારેય OFF ન કરો.",
    },
  ];

  if (hasAnyThreePhase) {
    dynamicSafetyNotes.push(
      {
        en: "3-PHASE RULE: Keep SPP TRIPING = WORKING at all times. Verify HPP top fan spins in the arrow direction after any electrical wiring work.",
        hi: "3-फेज़ नियम: SPP TRIPING हमेशा WORKING रखें। किसी भी वायरिंग कार्य के बाद HPP फैन की घूमने की दिशा तीर (arrow) से मिलाएं।",
        gu: "3-ફેઝ નિયમ: SPP TRIPING હંમેશા WORKING રાખો. કોઈપણ વાયરિંગ કામ પછી HPP ફેનની દિશા તીર (arrow) મુજબ છે કે નહીં તે ચકાસો.",
      },
      {
        en: "3-PHASE CHECK: Measure all three R, Y, B wire currents monthly with a clamp meter to verify balanced phase load.",
        hi: "3-फेज़ जांच: हर महीने क्लैम्प मीटर से R, Y, B तीनों तारों का एम्पीयर जांचें — तीनों लगभग बराबर होने चाहिए।",
        gu: "3-ફેઝ તપાસ: દર મહિને ક્લેમ્પ મીટરથી R, Y, B ત્રણેય વાયરના એમ્પીયર માપો — ત્રણેય લગભગ સરખા હોવા જોઈએ.",
      },
    );
  }

  if (hasAnySinglePhase) {
    dynamicSafetyNotes.push({
      en: "1-PHASE RULE: Never run single-phase pumps below 190 V. If a motor makes a humming sound without spinning, stop immediately and check Start/Run Capacitors.",
      hi: "1-फेज़ नियम: सिंगल-फेज़ पंप 190 V से कम पर न चलाएं। यदि मोटर केवल 'हम्म' आवाज़ करे और घूमे नहीं, तो तुरंत बंद कर स्टार्ट/रन कैपेसिटर जांचें।",
      gu: "1-ફેઝ નિયમ: સિંગલ-ફેઝ પંપ 190 V થી ઓછા પર ન ચલાવો. જો મોટર માત્ર 'હમ' અવાજ કરે અને ફરે નહીં, તો તરત બંધ કરી સ્ટાર્ટ/રન કેપેસિટર તપાસો.",
    });
  }

  if (rwpCalc.overNameplateWarning) {
    dynamicSafetyNotes.unshift(rwpCalc.overNameplateWarning);
  }
  if (hppCalc.overNameplateWarning) {
    dynamicSafetyNotes.unshift(hppCalc.overNameplateWarning);
  }

  return {
    summary: {
      panelModel: input.panelModel,
      rwpTier: rwpCalc.tier,
      hppTier: hppCalc.tier,
      rwp: rwpCalc,
      hpp: hppCalc,
      operatingPressureRange: config.operatingPressureRange,
    },
    password007: {
      flushingSettings: {
        slowFlushing: input.hasFsvValve ? "ON" : "OFF (No FSV)",
        slowFlushingTime: input.hasFsvValve ? "020–030 sec" : "000 sec",
        hppOnDelayTime: hppOnDelay,
        fastFlushing:
          input.hasFsvValve && input.rawWaterTds === "high" ? "ON" : "OFF",
        fastFlushingTime:
          input.hasFsvValve && input.rawWaterTds === "high"
            ? "010–015 sec"
            : "000 sec",
        flushingIntervalOperation: input.hasFsvValve ? "ON" : "OFF",
        flushingIntervalTime:
          input.rawWaterTds === "high" ? "002 Hours" : "002–004 Hours",
      },
      pumpOverAmpereSettings: {
        rwpHighAmpLimSet: `${rwpCalc.highAmpLimit} A`,
        rwpHighAmpSafeRange: rwpCalc.highAmpRange,
        hppHighAmpLimSet: `${hppCalc.highAmpLimit} A`,
        hppHighAmpSafeRange: hppCalc.highAmpRange,
      },
      pumpDryRunSettings: {
        rwPumpDryRunOperation: "ON",
        rwpDryRunAmpSet: `${rwpCalc.dryRunAmp} A`,
        rwpDryRunSafeRange: rwpCalc.dryRunRange,
        hpPumpDryRunOperation: "ON",
        hppDryRunAmpSet: `${hppCalc.dryRunAmp} A`,
        hppDryRunSafeRange: hppCalc.dryRunRange,
      },
      lowHiPressureSettings: {
        afterLpTripDelay: config.afterLpTripDelay,
        afterHpTripDelay: config.afterHpTripDelay,
        rwpStopAfterLpTripDelay: config.rwpStopAfterLpDelay,
      },
      displaySettings: {
        displayFunctionScrolling: "ON",
        conductivityDisplay: "OFF",
        tdsDisplay: input.hasOnlineTdsProbe ? "ON" : "OFF",
        tdsOffsetPlus: "000",
        tdsOffsetMinus: "000",
        condOffsetPlus: "000",
        condOffsetMinus: "000",
      },
      incomingVoltageSettings: {
        voltageTrippingOperation: "ON",
        lowVoltageTrip: `${lowV} V`,
        highVoltageTrip: `${highV} V`,
        sppTripping: hasAnyThreePhase ? "WORKING" : "BYPASS / OFF",
        voltageOffsetPlus: "000",
        voltageOffsetMinus: "000",
      },
    },
    password123: {
      mpvOperation: input.mpvType === "auto" ? "ON" : "OFF",
      mpvType:
        input.mpvType === "auto"
          ? input.autoMpvBrand || "RUNXIN NEW"
          : "N/A (Manual MPV)",
      numberOfMpv:
        input.mpvType === "auto" ? Math.max(1, input.numberOfMpv) : 0,
    },
    password234: {
      rawWaterTankSwitch: "ON",
      treatedWaterTankSwitch: "ON",
      dosingChemicalTankSwitch: input.hasDosingTankFloat ? "ON" : "OFF",
      lowPressureSwitch: "ON (MANDATORY)",
      highPressureSwitch: "ON (MANDATORY)",
    },
    dynamicSafetyNotes,
  };
}

// ============================================================================
// BUILT-IN PANEL AUDIT MODE (RED-FLAG CHECKER)
// ============================================================================
export function auditExistingPanelSettings(
  input: LcmCalculatorInput,
  calculated: LcmCalculationResult,
  audit: LcmAuditInput,
): LcmAuditFinding[] {
  const findings: LcmAuditFinding[] = [];
  const hasAnyThreePhase =
    input.panelModel === "1:3" ||
    input.panelModel === "3:3" ||
    input.rwp.phase === "3-phase" ||
    input.hpp.phase === "3-phase";

  // 1. RWP High Amp vs Dry Run & Safe Threshold
  if (
    audit.rwpHighAmp != null &&
    audit.rwpDryRunAmp != null &&
    audit.rwpHighAmp <= audit.rwpDryRunAmp
  ) {
    findings.push({
      severity: "danger",
      code: "RWP_AMP_CONFLICT",
      title: {
        en: "RWP High Amp ≤ Dry Run Amp",
        hi: "RWP High Amp, Dry Run के बराबर या कम है",
        gu: "RWP High Amp, Dry Run જેટલું અથવા ઓછું છે",
      },
      detail: {
        en: `Set RWP High Amp around ${calculated.summary.rwp.highAmpLimit} A and Dry Run around ${calculated.summary.rwp.dryRunAmp} A.`,
        hi: `RWP High Amp लगभग ${calculated.summary.rwp.highAmpLimit} A और Dry Run लगभग ${calculated.summary.rwp.dryRunAmp} A रखें।`,
        gu: `RWP High Amp લગભગ ${calculated.summary.rwp.highAmpLimit} A અને Dry Run લગભગ ${calculated.summary.rwp.dryRunAmp} A રાખો.`,
      },
    });
  }

  if (
    audit.rwpHighAmp != null &&
    audit.rwpHighAmp > calculated.summary.rwp.highAmpLimit * 1.35
  ) {
    findings.push({
      severity: "danger",
      code: "RWP_HIGH_AMP_TOO_LOOSE",
      title: {
        en: `RWP High Amp Too Loose (${audit.rwpHighAmp} A)`,
        hi: `RWP High Amp बहुत अधिक है (${audit.rwpHighAmp} A)`,
        gu: `RWP High Amp ઘણું વધારે છે (${audit.rwpHighAmp} A)`,
      },
      detail: {
        en: `RWP motor may burn before tripping! Reduce to ${calculated.summary.rwp.highAmpRange}.`,
        hi: `ट्रिप होने से पहले RWP मोटर जल सकती है! इसे ${calculated.summary.rwp.highAmpRange} पर लाएं।`,
        gu: `ટ્રિપ થાય તે પહેલાં RWP મોટર બળી શકે છે! તેને ${calculated.summary.rwp.highAmpRange} પર લાવો.`,
      },
    });
  }

  // 2. HPP High Amp vs Dry Run & Safe Threshold
  if (
    audit.hppHighAmp != null &&
    audit.hppDryRunAmp != null &&
    audit.hppHighAmp <= audit.hppDryRunAmp
  ) {
    findings.push({
      severity: "danger",
      code: "HPP_AMP_CONFLICT",
      title: {
        en: "HPP High Amp ≤ Dry Run Amp",
        hi: "HPP High Amp, Dry Run के बराबर या कम है",
        gu: "HPP High Amp, Dry Run જેટલું અથવા ઓછું છે",
      },
      detail: {
        en: `Set HPP High Amp around ${calculated.summary.hpp.highAmpLimit} A and Dry Run around ${calculated.summary.hpp.dryRunAmp} A.`,
        hi: `HPP High Amp लगभग ${calculated.summary.hpp.highAmpLimit} A और Dry Run लगभग ${calculated.summary.hpp.dryRunAmp} A रखें।`,
        gu: `HPP High Amp લગભગ ${calculated.summary.hpp.highAmpLimit} A અને Dry Run લગભગ ${calculated.summary.hpp.dryRunAmp} A રાખો.`,
      },
    });
  }

  if (
    audit.hppHighAmp != null &&
    audit.hppHighAmp > calculated.summary.hpp.highAmpLimit * 1.35
  ) {
    findings.push({
      severity: "danger",
      code: "HPP_HIGH_AMP_TOO_LOOSE",
      title: {
        en: `HPP High Amp Too Loose (${audit.hppHighAmp} A)`,
        hi: `HPP High Amp बहुत अधिक है (${audit.hppHighAmp} A)`,
        gu: `HPP High Amp ઘણું વધારે છે (${audit.hppHighAmp} A)`,
      },
      detail: {
        en: `Expensive vertical HPP motor has no real overload safety. Reduce to ${calculated.summary.hpp.highAmpRange}.`,
        hi: `महंगी HPP मोटर सुरक्षित नहीं है। इसे ${calculated.summary.hpp.highAmpRange} पर सेट करें।`,
        gu: `મોંઘી HPP મોટર સુરક્ષિત નથી. તેને ${calculated.summary.hpp.highAmpRange} પર સેટ કરો.`,
      },
    });
  }

  if (
    audit.hppDryRunAmp != null &&
    calculated.summary.hpp.estimatedRunningAmp >= 5 &&
    audit.hppDryRunAmp < calculated.summary.hpp.estimatedRunningAmp * 0.3
  ) {
    findings.push({
      severity: "warning",
      code: "HPP_DRY_RUN_TOO_LOW",
      title: {
        en: `HPP Dry Run Too Low (${audit.hppDryRunAmp} A)`,
        hi: `HPP Dry Run बहुत कम है (${audit.hppDryRunAmp} A)`,
        gu: `HPP Dry Run ઘણું ઓછું છે (${audit.hppDryRunAmp} A)`,
      },
      detail: {
        en: `A dry HPP still pulls more than ${audit.hppDryRunAmp} A, so dry-run may never trip. Raise to ${calculated.summary.hpp.dryRunRange}.`,
        hi: `सूखा HPP भी ${audit.hppDryRunAmp} A से ज्यादा खींचता है, इसलिए ट्रिप नहीं होगा। इसे ${calculated.summary.hpp.dryRunRange} करें।`,
        gu: `સૂકો HPP પણ ${audit.hppDryRunAmp} A થી વધુ કરંટ ખેંચે છે, તેથી ટ્રિપ નહીં થાય. તેને ${calculated.summary.hpp.dryRunRange} કરો.`,
      },
    });
  }

  // 3. Voltage Checks
  if (
    audit.lowVoltage != null &&
    audit.highVoltage != null &&
    audit.highVoltage <= audit.lowVoltage
  ) {
    findings.push({
      severity: "danger",
      code: "VOLTAGE_EQUAL_OR_INVERTED",
      title: {
        en: "High Voltage ≤ Low Voltage",
        hi: "हाई वोल्टेज, लो वोल्टेज के बराबर या कम है",
        gu: "હાઈ વોલ્ટેજ, લો વોલ્ટેજ જેટલું કે ઓછું છે",
      },
      detail: {
        en: `Plant will trip immediately! Set Low: ${calculated.password007.incomingVoltageSettings.lowVoltageTrip} and High: ${calculated.password007.incomingVoltageSettings.highVoltageTrip}.`,
        hi: `प्लांट तुरंत ट्रिप हो जाएगा! Low: ${calculated.password007.incomingVoltageSettings.lowVoltageTrip} और High: ${calculated.password007.incomingVoltageSettings.highVoltageTrip} रखें।`,
        gu: `પ્લાન્ટ તરત જ ટ્રિપ થઈ જશે! Low: ${calculated.password007.incomingVoltageSettings.lowVoltageTrip} અને High: ${calculated.password007.incomingVoltageSettings.highVoltageTrip} રાખો.`,
      },
    });
  }

  if (
    input.voltageSenseMode === "230v_pn" &&
    audit.highVoltage != null &&
    audit.highVoltage >= 285
  ) {
    findings.push({
      severity: "warning",
      code: "HIGH_VOLTAGE_TOO_HIGH",
      title: {
        en: `High Voltage Trip Too High (${audit.highVoltage} V)`,
        hi: `हाई वोल्टेज ट्रिप बहुत अधिक है (${audit.highVoltage} V)`,
        gu: `હાઈ વોલ્ટેજ ટ્રિપ ઘણું વધારે છે (${audit.highVoltage} V)`,
      },
      detail: {
        en: "230V RWP, solenoid coils, dosing pump & panel board can burn before tripping. Reduce to 265 V.",
        hi: "230V RWP, सोलेनॉइड कॉइल, डोज़िंग पंप और पैनल बोर्ड जल सकते हैं। 265 V रखें।",
        gu: "230V RWP, સોલેનોઇડ કોઇલ, ડોઝિંગ પંપ અને પેનલ બોર્ડ બળી શકે છે. 265 V રાખો.",
      },
    });
  }

  // 4. RWP Stop After LP Delay (> 30s, e.g. 130 S error)
  if (audit.rwpStopAfterLpSec != null && audit.rwpStopAfterLpSec > 30) {
    findings.push({
      severity: "warning",
      code: "RWP_STOP_LP_TOO_LONG",
      title: {
        en: `RWP Stop After LP Delay Too Long (${audit.rwpStopAfterLpSec} s)`,
        hi: `RWP Stop After LP समय बहुत ज्यादा है (${audit.rwpStopAfterLpSec} s)`,
        gu: `RWP Stop After LP સમય ઘણો વધારે છે (${audit.rwpStopAfterLpSec} s)`,
      },
      detail: {
        en: "RWP will overheat pushing against a choked PP filter. Reduce to 015–020 S.",
        hi: "चोक PP फिल्टर पर RWP गर्म हो जाएगा। इसे 015–020 S पर सेट करें।",
        gu: "ચોક PP ફિલ્ટર સામે RWP ગરમ થઈ જશે. તેને 015–020 S પર સેટ કરો.",
      },
    });
  }

  // 5. Mandatory Safety Switches Disabled
  if (hasAnyThreePhase && audit.sppWorking === false) {
    findings.push({
      severity: "danger",
      code: "SPP_OFF_3PH",
      title: {
        en: "SPP Tripping Disabled on 3-Phase Site!",
        hi: "3-फेज़ साइट पर SPP बंद है!",
        gu: "3-ફેઝ સાઇટ પર SPP બંધ છે!",
      },
      detail: {
        en: "A missing phase will burn the 3-Phase HPP in minutes. Immediately set SPP TRIPING = WORKING.",
        hi: "एक फेज़ गायब होने पर 3-फेज़ HPP मिनटों में जल जाएगा। तुरंत SPP TRIPING = WORKING करें।",
        gu: "એક ફેઝ જતા 3-ફેઝ HPP મિનિટોમાં બળી જશે. તરત જ SPP TRIPING = WORKING કરો.",
      },
    });
  }

  if (audit.hpDryRunOn === false) {
    findings.push({
      severity: "danger",
      code: "HP_DRY_RUN_OFF",
      title: {
        en: "HP Pump Dry Run Protection is OFF!",
        hi: "HP पंप Dry Run सुरक्षा बंद है!",
        gu: "HP પંપ Dry Run સુરક્ષા બંધ છે!",
      },
      detail: {
        en: "Turn HP PUMP DRY RUN OPRATION = ON immediately to protect the HPP mechanical seal.",
        hi: "HPP सील बचाने के लिए तुरंत HP PUMP DRY RUN OPRATION = ON करें।",
        gu: "HPP સીલ બચાવવા તરત જ HP PUMP DRY RUN OPRATION = ON કરો.",
      },
    });
  }

  if (audit.voltageTripOn === false) {
    findings.push({
      severity: "danger",
      code: "VOLTAGE_TRIP_OFF",
      title: {
        en: "Voltage Tripping Operation is OFF!",
        hi: "वोल्टेज ट्रिप सुरक्षा बंद है!",
        gu: "વોલ્ટેજ ટ્રિપ સુરક્ષા બંધ છે!",
      },
      detail: {
        en: "Turn VOLTAGE TRIPING OPERATION = ON to protect motors and the LCM board from power surges.",
        hi: "मोटर और LCM बोर्ड बचाने के लिए VOLTAGE TRIPING OPERATION = ON करें।",
        gu: "મોટર અને LCM બોર્ડ બચાવવા VOLTAGE TRIPING OPERATION = ON કરો.",
      },
    });
  }

  if (audit.lpsOn === false || audit.hpsOn === false) {
    findings.push({
      severity: "danger",
      code: "PWD234_PRESSURE_BYPASSED",
      title: {
        en: "LPS or HPS Bypassed in Password 234!",
        hi: "पासवर्ड 234 में LPS या HPS बंद है!",
        gu: "પાસવર્ડ 234 માં LPS અથવા HPS બંધ છે!",
      },
      detail: {
        en: "CRITICAL DANGER: Physical pipe switches are ignored when OFF in Pwd 234. Set BOTH LPS and HPS to ON.",
        hi: "गंभीर खतरा: Pwd 234 में OFF होने पर पाइप स्विच काम नहीं करते। LPS और HPS दोनों ON करें।",
        gu: "ગંભીર જોખમ: Pwd 234 માં OFF હોય તો પાઇપ સ્વિચ કામ નહીં કરે. LPS અને HPS બંને ON કરો.",
      },
    });
  }

  return findings;
}

// ============================================================================
// FIRESTORE + ASYNCSTORAGE CONFIG & PLANT PROFILE PERSISTENCE
// ============================================================================
export async function getCachedLcmCalculatorConfig(): Promise<LcmCalculatorConfig> {
  try {
    const raw = await AsyncStorage.getItem(CALC_CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_LCM_CALCULATOR_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LcmCalculatorConfig>;
    return {
      ...DEFAULT_LCM_CALCULATOR_CONFIG,
      ...parsed,
      typicalRunningAmps1Ph: {
        ...DEFAULT_LCM_CALCULATOR_CONFIG.typicalRunningAmps1Ph,
        ...(parsed.typicalRunningAmps1Ph ?? {}),
      },
      typicalRunningAmps3Ph: {
        ...DEFAULT_LCM_CALCULATOR_CONFIG.typicalRunningAmps3Ph,
        ...(parsed.typicalRunningAmps3Ph ?? {}),
      },
      motorPresets:
        Array.isArray(parsed.motorPresets) && parsed.motorPresets.length > 0
          ? parsed.motorPresets
          : DEFAULT_LCM_CALCULATOR_CONFIG.motorPresets,
    };
  } catch {
    return DEFAULT_LCM_CALCULATOR_CONFIG;
  }
}

export async function getLcmCalculatorConfig(): Promise<LcmCalculatorConfig> {
  try {
    const snap = await getDoc(
      doc(db, COLLECTIONS.APP_SETTINGS, CALC_CONFIG_DOC_ID),
    );
    if (!snap.exists()) {
      return getCachedLcmCalculatorConfig();
    }
    const data = snap.data() as Partial<LcmCalculatorConfig>;
    const merged: LcmCalculatorConfig = {
      ...DEFAULT_LCM_CALCULATOR_CONFIG,
      ...data,
      typicalRunningAmps1Ph: {
        ...DEFAULT_LCM_CALCULATOR_CONFIG.typicalRunningAmps1Ph,
        ...(data.typicalRunningAmps1Ph ?? {}),
      },
      typicalRunningAmps3Ph: {
        ...DEFAULT_LCM_CALCULATOR_CONFIG.typicalRunningAmps3Ph,
        ...(data.typicalRunningAmps3Ph ?? {}),
      },
      motorPresets:
        Array.isArray(data.motorPresets) && data.motorPresets.length > 0
          ? data.motorPresets
          : DEFAULT_LCM_CALCULATOR_CONFIG.motorPresets,
    };
    await AsyncStorage.setItem(CALC_CONFIG_CACHE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return getCachedLcmCalculatorConfig();
  }
}

export async function saveLcmCalculatorConfig(
  config: LcmCalculatorConfig,
  actor: LocalUserSession,
): Promise<LcmCalculatorConfig> {
  const payload = {
    ...config,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, COLLECTIONS.APP_SETTINGS, CALC_CONFIG_DOC_ID), payload, {
    merge: true,
  });

  const saved: LcmCalculatorConfig = {
    ...config,
    updatedBy: actor.userId,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(CALC_CONFIG_CACHE_KEY, JSON.stringify(saved));

  await logAdminActivity(
    actor,
    "LCM_CALC_CONFIG_UPDATED",
    `Updated LCM Calculator defaults & ${config.motorPresets.length} motor presets`,
  );

  return saved;
}

export async function savePlantLcmProfile(
  plantId: string,
  plantName: string,
  profile: LcmCalculatorInput,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.PLANTS, plantId), {
    lcmPanelProfile: profile,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });

  await logAdminActivity(
    actor,
    "PLANT_PANEL_PROFILE_SAVED",
    `Saved LCM panel profile (${profile.panelModel}) for ${plantName}`,
  );
}

// ============================================================================
// PRINT / SHARE LCM TARGET SETTINGS CARD (A4 PDF & WHATSAPP)
// ============================================================================
export function buildLcmTargetSheetPdfHtml(
  result: LcmCalculationResult,
  input: LcmCalculatorInput,
  org: OrganizationSettings,
  siteTitle: string,
  lang: AppLanguage = "en",
): string {
  const p007 = result.password007;
  const p123 = result.password123;
  const p234 = result.password234;

  const notesHtml = result.dynamicSafetyNotes
    .map(
      (n) =>
        `<li style="margin-bottom:4px;">${escapeHtml(n[lang] || n.en)}</li>`,
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>LCM Panel Target Settings — ${escapeHtml(siteTitle)}</title>
        ${PDF_BASE_CSS}
      </head>
      <body>
        ${buildOrgHeaderHtml(
          org,
          `LCM Control Panel Target Card (${input.panelModel})`,
          `Site: ${siteTitle} • Operating Pressure: ${result.summary.operatingPressureRange}`,
        )}

        <div class="kpi-grid">
          <div class="kpi-box">
            <div class="kpi-label">RWP Motor (${escapeHtml(input.rwp.phase)})</div>
            <div class="kpi-val">${input.rwp.hp} HP • ${escapeHtml(p007.pumpOverAmpereSettings.rwpHighAmpLimSet)} / ${escapeHtml(p007.pumpDryRunSettings.rwpDryRunAmpSet)}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">HPP Motor (${escapeHtml(input.hpp.phase)})</div>
            <div class="kpi-val">${input.hpp.hp} HP • ${escapeHtml(p007.pumpOverAmpereSettings.hppHighAmpLimSet)} / ${escapeHtml(p007.pumpDryRunSettings.hppDryRunAmpSet)}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">Voltage / SPP</div>
            <div class="kpi-val">${escapeHtml(p007.incomingVoltageSettings.lowVoltageTrip)}–${escapeHtml(p007.incomingVoltageSettings.highVoltageTrip)} • ${escapeHtml(p007.incomingVoltageSettings.sppTripping)}</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Password 007 — User Settings</div>
          <table>
            <thead><tr><th>LCM Screen Option</th><th>Target Value</th><th>Safe Range / Note</th></tr></thead>
            <tbody>
              <tr><td>SLOW FLUSHING / TIME</td><td><strong>${escapeHtml(p007.flushingSettings.slowFlushing)}</strong> (${escapeHtml(p007.flushingSettings.slowFlushingTime)})</td><td>Startup membrane wash</td></tr>
              <tr><td>HPP ON DELAY TIME</td><td><strong>${escapeHtml(p007.flushingSettings.hppOnDelayTime)}</strong></td><td>Fill pipes before HPP starts</td></tr>
              <tr><td>FAST FLUSHING / TIME</td><td><strong>${escapeHtml(p007.flushingSettings.fastFlushing)}</strong> (${escapeHtml(p007.flushingSettings.fastFlushingTime)})</td><td>High TDS (>2500 ppm) only</td></tr>
              <tr><td>FLUSING INTERVAL / TIME</td><td><strong>${escapeHtml(p007.flushingSettings.flushingIntervalOperation)}</strong> (${escapeHtml(p007.flushingSettings.flushingIntervalTime)})</td><td>Auto periodic FSV wash</td></tr>
              <tr><td>RWP HIGH AMP LIM SET</td><td><strong>${escapeHtml(p007.pumpOverAmpereSettings.rwpHighAmpLimSet)}</strong></td><td>Safe Range: ${escapeHtml(p007.pumpOverAmpereSettings.rwpHighAmpSafeRange)}</td></tr>
              <tr><td>HPP HIGH AMP LIM SET</td><td><strong>${escapeHtml(p007.pumpOverAmpereSettings.hppHighAmpLimSet)}</strong></td><td>Safe Range: ${escapeHtml(p007.pumpOverAmpereSettings.hppHighAmpSafeRange)}</td></tr>
              <tr><td>RW PUMP DRY RUN / AMP</td><td><strong>${escapeHtml(p007.pumpDryRunSettings.rwPumpDryRunOperation)}</strong> • ${escapeHtml(p007.pumpDryRunSettings.rwpDryRunAmpSet)}</td><td>Safe Range: ${escapeHtml(p007.pumpDryRunSettings.rwpDryRunSafeRange)}</td></tr>
              <tr><td>HP PUMP DRY RUN / AMP</td><td><strong>${escapeHtml(p007.pumpDryRunSettings.hpPumpDryRunOperation)}</strong> • ${escapeHtml(p007.pumpDryRunSettings.hppDryRunAmpSet)}</td><td>Safe Range: ${escapeHtml(p007.pumpDryRunSettings.hppDryRunSafeRange)}</td></tr>
              <tr><td>AFTER LP / HP TRIP DELAY</td><td>LP: <strong>${escapeHtml(p007.lowHiPressureSettings.afterLpTripDelay)}</strong> | HP: <strong>${escapeHtml(p007.lowHiPressureSettings.afterHpTripDelay)}</strong></td><td>RWP Stop After LP: ${escapeHtml(p007.lowHiPressureSettings.rwpStopAfterLpTripDelay)}</td></tr>
              <tr><td>DISPLAY / TDS / OFFSETS</td><td>Scroll: ${escapeHtml(p007.displaySettings.displayFunctionScrolling)} | TDS: ${escapeHtml(p007.displaySettings.tdsDisplay)}</td><td>All Offsets: 000 (verify vs handheld meter)</td></tr>
              <tr><td>VOLTAGE TRIP &amp; SPP</td><td><strong>${escapeHtml(p007.incomingVoltageSettings.voltageTrippingOperation)}</strong> (${escapeHtml(p007.incomingVoltageSettings.lowVoltageTrip)} / ${escapeHtml(p007.incomingVoltageSettings.highVoltageTrip)})</td><td>SPP: <strong>${escapeHtml(p007.incomingVoltageSettings.sppTripping)}</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="section">
          <div class="section-title">Password 123 (Auto MPV) &amp; Password 234 (Switches)</div>
          <div class="kv-grid">
            <div class="kv-item"><div class="kv-k">Pwd 123: MPV Operation</div><div class="kv-v">${escapeHtml(p123.mpvOperation)}</div></div>
            <div class="kv-item"><div class="kv-k">MPV Type / Count</div><div class="kv-v">${escapeHtml(p123.mpvType)} (${p123.numberOfMpv})</div></div>
            <div class="kv-item"><div class="kv-k">Pwd 234: RWT / TWT</div><div class="kv-v">ON / ON</div></div>
            <div class="kv-item"><div class="kv-k">Dosing Tank Float</div><div class="kv-v">${escapeHtml(p234.dosingChemicalTankSwitch)}</div></div>
            <div class="kv-item"><div class="kv-k">LPS / HPS</div><div class="kv-v">ON / ON (MANDATORY)</div></div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Site Safety Notes</div>
          <ul style="margin:4px 0 0 16px;padding:0;">${notesHtml}</ul>
        </div>

        ${buildPdfFooterHtml(org, `LCM Panel Target Card • ${siteTitle}`)}
      </body>
    </html>
  `;
}

export async function shareLcmTargetSheetPdf(
  result: LcmCalculationResult,
  input: LcmCalculatorInput,
  org: OrganizationSettings,
  siteTitle: string,
  lang: AppLanguage = "en",
): Promise<void> {
  const html = buildLcmTargetSheetPdfHtml(result, input, org, siteTitle, lang);
  await exportHtmlAsPdf(html, `LCM Settings - ${siteTitle}`);
}

export async function shareLcmTargetWhatsApp(
  result: LcmCalculationResult,
  input: LcmCalculatorInput,
  org: OrganizationSettings,
  siteTitle: string,
): Promise<"whatsapp" | "copied"> {
  const p007 = result.password007;
  const text = [
    `*${org.organizationName} — LCM Panel Settings (${input.panelModel})*`,
    `Site: ${siteTitle}`,
    "",
    "*Password 007:*",
    `• RWP (${input.rwp.hp} HP ${input.rwp.phase}): High ${p007.pumpOverAmpereSettings.rwpHighAmpLimSet} | Dry Run ${p007.pumpDryRunSettings.rwpDryRunAmpSet} (ON)`,
    `• HPP (${input.hpp.hp} HP ${input.hpp.phase}): High ${p007.pumpOverAmpereSettings.hppHighAmpLimSet} | Dry Run ${p007.pumpDryRunSettings.hppDryRunAmpSet} (ON)`,
    `• Voltage Trip: ON (${p007.incomingVoltageSettings.lowVoltageTrip} / ${p007.incomingVoltageSettings.highVoltageTrip}) | SPP: ${p007.incomingVoltageSettings.sppTripping}`,
    `• Slow Flush: ${p007.flushingSettings.slowFlushing} (${p007.flushingSettings.slowFlushingTime}) | HPP Delay: ${p007.flushingSettings.hppOnDelayTime}`,
    `• LP Delay: ${p007.lowHiPressureSettings.afterLpTripDelay} | HP Delay: ${p007.lowHiPressureSettings.afterHpTripDelay} | RWP Stop LP: ${p007.lowHiPressureSettings.rwpStopAfterLpTripDelay}`,
    "",
    `*Password 123:* MPV ${result.password123.mpvOperation} (${result.password123.mpvType}, Count: ${result.password123.numberOfMpv})`,
    `*Password 234:* RWT ON | TWT ON | DT ${result.password234.dosingChemicalTankSwitch} | LPS ON | HPS ON`,
    `Operating Pressure: ${result.summary.operatingPressureRange}`,
  ].join("\n");

  return shareWhatsAppTextSummary(text);
}
