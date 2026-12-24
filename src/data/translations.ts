import type { ConceptStatus, Language } from '../types/learnbridge';

export const CONCEPT_TITLES_TA: Record<number, string> = {
  1: 'கூட்டல் (Addition)',
  2: 'கழித்தல் (Subtraction)',
  3: 'பெருக்கல் (Multiplication)',
  4: 'வகுத்தல் (Division)',
  5: 'பெருக்கல் சமன்பாட்டைத் தீர்த்தல்',
  6: 'மில்லி ஆம்பியரை ஆம்பியராக மாற்றுதல்',
  7: 'கிலோ ஓமை ஓமாக மாற்றுதல்',
  8: 'மின்னூட்டப் பரிமாற்றம் (Charge)',
  9: 'சராசரி மின்னோட்டம் (Current)',
  10: 'மின்னழுத்த வேறுபாடு (Voltage)',
  11: 'மின்தடை (Resistance)',
  12: 'ஓம் விதி · மின்னழுத்தம் (V = IR)',
  13: 'ஓம் விதி · மின்னோட்டம் (I = V/R)',
  14: 'சிறிய மின்னோட்டங்கள் (mA)',
  15: 'அதிக மின்தடைகள் (kΩ)',
  16: 'தொடர் மின்தடை (Series R)',
  17: 'தொடர் மின்னோட்டம் (Series I)',
  18: 'மின்னழுத்தப் பிரிப்பி (Voltage Divider)',
  19: 'இணை மின்னழுத்தம் (Parallel V)',
  20: 'கிளை மின்னோட்டம் (Branch I)',
  21: 'கிர்க்காஃப் மின்னோட்ட விதி (KCL)',
  22: 'இணை மொத்த மின்னோட்டம்',
  23: 'சம இணை மின்தடைகள்',
  24: 'சமமற்ற இணை மின்தடைகள்',
  25: 'கிர்க்காஃப் மின்னழுத்த விதி (KVL)',
  26: 'எதிரெதிர் மின்மூலங்கள்',
  27: 'கலப்புச் சுற்றுகள் (Mixed Circuits)',
  28: 'மின்திறன் (Power)',
  29: 'மின்தடை வெப்பம் (I²R)',
  30: 'மின்னாற்றல் (Energy)',
};

export function getLocalizedTitle(conceptId: number, englishTitle: string, lang: Language): string {
  if (lang === 'ta') {
    return CONCEPT_TITLES_TA[conceptId] ?? englishTitle;
  }
  return englishTitle;
}

/** Friendly learner-facing status labels mapping internal statuses */
export function getFriendlyStatusLabel(status: ConceptStatus, lang: Language): string {
  if (lang === 'ta') {
    switch (status) {
      case 'mastered':
        return 'தேர்ச்சி பெற்றது';
      case 'learning':
        return 'கற்கப்படுகிறது';
      case 'gap':
      case 'needs_revision':
        return 'பயிற்சி தேவை';
      case 'objective':
        return 'தற்போதைய இலக்கு';
      default:
        return 'வரவிருக்கும் கருத்து';
    }
  }
  switch (status) {
    case 'mastered':
      return 'Mastered';
    case 'learning':
      return 'In progress';
    case 'gap':
    case 'needs_revision':
      return 'Needs practice';
    case 'objective':
      return 'Current focus';
    default:
      return 'Upcoming';
  }
}

export const UI_TEXT = {
  en: {
    brand: 'LearnBridge',
    tagline: 'Understand the gap. Bridge it. Master it.',
    heroSub:
      'A calm, prerequisite-aware learning companion that finds why a step feels hard, teaches the missing foundation clearly, and checks mastery before moving on.',
    startLearning: 'Start Learning',
    exploreDemo: 'Try the 24 V Demo',
    continueGuest: 'Go to Dashboard',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    nav: {
      dashboard: 'Home',
      topics: 'Modules',
      diagnostic: 'Diagnose',
      graph: 'Learning Map',
      coach: 'Ask Tutor',
      gaps: 'Focus Areas',
      learn: 'Lesson',
      reassess: 'Reassess',
      documents: 'Materials',
      revision: 'Practice',
      analytics: 'Analytics',
      bookmarks: 'Bookmarks',
      accessibility: 'Accessibility',
      profile: 'Profile',
      onboarding: 'Welcome Setup',
      auth: 'Sign In',
      landing: 'Overview',
    },
    cycle: {
      diagnose: 'Diagnose',
      bridge: 'Bridge',
      reassess: 'Reassess',
    },
    status: {
      unassessed: 'Upcoming',
      learning: 'In progress',
      gap: 'Needs practice',
      needs_revision: 'Needs practice',
      mastered: 'Mastered',
      objective: 'Current focus',
    },
    common: {
      submit: 'Check my answer',
      next: 'Next step',
      back: 'Back',
      skip: 'Skip for now',
      save: 'Save preferences',
      reset: 'Reset',
      readAloud: 'Read aloud',
      stopReading: 'Stop audio',
      listen: 'Voice input',
      english: 'English',
      tamil: 'தமிழ்',
      offline: 'Offline ready',
      online: 'Saved locally',
      lowBandwidth: 'Low bandwidth',
      curatedMode: 'Curated local guide',
      aiConnected: 'Tutor connected',
    },
  },
  ta: {
    brand: 'LearnBridge',
    tagline: 'குறையைக் கண்டறி. பாலம் அமை. தேர்ச்சி பெறு.',
    heroSub:
      'ஒரு கருத்து ஏன் கடினமாக உள்ளது என்பதைக் கண்டறிந்து, விடுபட்ட அடிப்படைக் கருத்துக்களை எளிமையாகக் கற்றுத்தரும் அமைதியான கற்றல் துணைவன்.',
    startLearning: 'கற்றலைத் தொடங்கு',
    exploreDemo: '24 V மாதிரியைப் பார்',
    continueGuest: 'முகப்புக்குச் செல்லவும்',
    signInGoogle: 'Google மூலம் உள்நுழையவும்',
    signOut: 'வெளியேறு',
    nav: {
      dashboard: 'முகப்பு',
      topics: 'தொகுதிகள்',
      diagnostic: 'கண்டறி',
      graph: 'கற்றல் வரைபடம்',
      coach: 'ஆசிரியர்',
      gaps: 'கவனப் பகுதிகள்',
      learn: 'பாடம்',
      reassess: 'மறுமதிப்பீடு',
      documents: 'பாடக் குறிப்புகள்',
      revision: 'பயிற்சி',
      analytics: 'பகுப்பாய்வு',
      bookmarks: 'சேமித்தவை',
      accessibility: 'அணுகல்தன்மை',
      profile: 'சுயவிவரம்',
      onboarding: 'தொடக்க அமைப்பு',
      auth: 'உள்நுழைவு',
      landing: 'அறிமுகம்',
    },
    cycle: {
      diagnose: 'கண்டறி',
      bridge: 'இணை',
      reassess: 'மறுமதிப்பீடு',
    },
    status: {
      unassessed: 'வரவிருக்கும் கருத்து',
      learning: 'கற்கப்படுகிறது',
      gap: 'பயிற்சி தேவை',
      needs_revision: 'பயிற்சி தேவை',
      mastered: 'தேர்ச்சி பெற்றது',
      objective: 'தற்போதைய இலக்கு',
    },
    common: {
      submit: 'விடையைச் சரிபார்',
      next: 'அடுத்த படி',
      back: 'பின்செல்',
      skip: 'தவிர்க்கவும்',
      save: 'விருப்பங்களைச் சேமி',
      reset: 'மீட்டமை',
      readAloud: 'சத்தமாகப் படி',
      stopReading: 'ஒலியை நிறுத்து',
      listen: 'குரல் உள்ளீடு',
      english: 'English',
      tamil: 'தமிழ்',
      offline: 'ஆஃப்லைன் தயார்',
      online: 'உள்ளூரில் சேமிக்கப்பட்டது',
      lowBandwidth: 'குறைந்த இணைய வேகம்',
      curatedMode: 'சரிபார்க்கப்பட்ட உள்ளூர் வழிகாட்டி',
      aiConnected: 'ஆசிரியர் இணைக்கப்பட்டார்',
    },
  },
} as const;
