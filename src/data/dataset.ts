import rawGraph from './raw/knowledge_graph.json';
import rawDiagnostics from './raw/diagnostic_questions.json';
import rawReassessments from './raw/reassessment_questions.json';
import rawLearningContent from './raw/learning_content.json';
import rawMisconceptions from './raw/misconceptions.json';
import rawLearnerProfile from './raw/learner_profile.json';
import type {
  KnowledgeGraphData,
  KnowledgeNode,
  QuestionItem,
  LearningContentItem,
  MisconceptionItem,
  RawLearnerProfile,
} from '../types/learnbridge';

export const KNOWLEDGE_GRAPH: KnowledgeGraphData = rawGraph as KnowledgeGraphData;
export const DIAGNOSTIC_QUESTIONS: QuestionItem[] = rawDiagnostics as QuestionItem[];
export const REASSESSMENT_QUESTIONS: QuestionItem[] = rawReassessments as QuestionItem[];
export const LEARNING_CONTENT: LearningContentItem[] = rawLearningContent as LearningContentItem[];
export const MISCONCEPTIONS: MisconceptionItem[] = rawMisconceptions as MisconceptionItem[];
export const INITIAL_RAW_PROFILE: RawLearnerProfile = rawLearnerProfile as RawLearnerProfile;

// Exact demonstration question requested in Section 20 (Concept 17: Series current)
export const DEMO_SERIES_CURRENT_QUESTION: QuestionItem = {
  id: 'DEMO-17-1',
  concept: 17,
  level: 1,
  en: 'A 24 V source is connected to a 4 Ω resistor and a 2 Ω resistor in series. Calculate the current.',
  ta: '24 V மின்மூலத்துடன் 4 Ω மின்தடையும் 2 Ω மின்தடையும் தொடர் இணைப்பில் உள்ளன. மின்னோட்டத்தைக் கணக்கிடுக.',
  answer: 4,
  unit: 'A',
  solution: 'R_total = 4 + 2 = 6 Ω; I = V / R_total = 24 / 6 = 4 A',
};

export function getNodeById(id: number): KnowledgeNode | undefined {
  return KNOWLEDGE_GRAPH.nodes.find((n) => n.id === id);
}

export function getLearningContent(conceptId: number): LearningContentItem | undefined {
  return LEARNING_CONTENT.find((c) => c.concept === conceptId);
}

export function getMisconception(conceptId: number): MisconceptionItem | undefined {
  return MISCONCEPTIONS.find((m) => m.concept === conceptId);
}

export function getDiagnosticQuestionsForConcept(conceptId: number): QuestionItem[] {
  return DIAGNOSTIC_QUESTIONS.filter((q) => q.concept === conceptId).sort(
    (a, b) => a.level - b.level
  );
}

export function getReassessmentQuestionsForConcept(conceptId: number): QuestionItem[] {
  return REASSESSMENT_QUESTIONS.filter((q) => q.concept === conceptId).sort(
    (a, b) => a.level - b.level
  );
}

export type ConceptCategory = 'Foundations' | 'Units & Charge' | "Ohm's Law" | 'Series & Parallel' | 'Kirchhoff & Power';

export function getConceptCategory(id: number): ConceptCategory {
  if (id <= 5) return 'Foundations';
  if (id <= 10) return 'Units & Charge';
  if (id <= 15) return "Ohm's Law";
  if (id <= 24) return 'Series & Parallel';
  return 'Kirchhoff & Power';
}

export const CONCEPT_FORMULA_MAP: Record<number, { formula: string; spokenEn: string; spokenTa: string }> = {
  1: { formula: 'a + b', spokenEn: 'Add value a and value b together.', spokenTa: 'a மற்றும் b மதிப்புகளைக் கூட்டவும்.' },
  2: { formula: 'total − part', spokenEn: 'Start with the total and subtract the known part.', spokenTa: 'மொத்தத்திலிருந்து தெரிந்த பகுதியைக் கழிக்கவும்.' },
  3: { formula: 'a × b', spokenEn: 'Multiply a by b, which is adding a to itself b times.', spokenTa: 'a ஐ b ஆல் பெருக்கவும்.' },
  4: { formula: 'a ÷ b', spokenEn: 'Divide dividend a by divisor b into equal groups.', spokenTa: 'a ஐ b ஆல் வகுக்கவும்.' },
  5: { formula: 'ax = b ⇒ x = b / a', spokenEn: 'When a times x equals b, divide b by a to find x.', spokenTa: 'a பெருக்கல் x சமம் b எனில், x சமம் b வகுத்தல் a.' },
  6: { formula: 'I(A) = I(mA) ÷ 1000', spokenEn: 'Current in amps equals milliamps divided by one thousand.', spokenTa: 'ஆம்பியர் மின்னோட்டம் சமம் மில்லி ஆம்பியர் வகுத்தல் ஆயிரம்.' },
  7: { formula: 'R(Ω) = R(kΩ) × 1000', spokenEn: 'Resistance in ohms equals kiloohms multiplied by one thousand.', spokenTa: 'ஓம் மின்தடை சமம் கிலோ ஓம் பெருக்கல் ஆயிரம்.' },
  8: { formula: 'Q = n × q', spokenEn: 'Total charge equals pulse count multiplied by charge per pulse.', spokenTa: 'மொத்த மின்னூட்டம் சமம் துடிப்புகளின் எண்ணிக்கை பெருக்கல் ஒரு துடிப்பின் மின்னூட்டம்.' },
  9: { formula: 'I = Q / t', spokenEn: 'Current equals charge in coulombs divided by time in seconds.', spokenTa: 'மின்னோட்டம் சமம் மின்னூட்டம் வகுத்தல் காலம்.' },
  10: { formula: 'V = E / Q', spokenEn: 'Voltage equals energy in joules divided by charge in coulombs.', spokenTa: 'மின்னழுத்தம் சமம் ஆற்றல் வகுத்தல் மின்னூட்டம்.' },
  11: { formula: 'R = V / I', spokenEn: 'Resistance equals voltage divided by current.', spokenTa: 'மின்தடை சமம் மின்னழுத்தம் வகுத்தல் மின்னோட்டம்.' },
  12: { formula: 'V = IR', spokenEn: 'Voltage equals current multiplied by resistance.', spokenTa: 'மின்னழுத்தம் சமம் மின்னோட்டம் பெருக்கல் மின்தடை.' },
  13: { formula: 'I = V / R', spokenEn: 'Current equals voltage divided by resistance.', spokenTa: 'மின்னோட்டம் சமம் மின்னழுத்தம் வகுத்தல் மின்தடை.' },
  14: { formula: 'V = (I_mA / 1000) × R', spokenEn: 'Voltage equals milliamps divided by one thousand, then multiplied by resistance.', spokenTa: 'மின்னழுத்தம் சமம் மில்லி ஆம்பியரை ஆயிரத்தால் வகுத்து மின்தடையால் பெருக்குவது.' },
  15: { formula: 'I(mA) = V / R(kΩ)', spokenEn: 'Current in milliamps equals volts divided by kiloohms.', spokenTa: 'மில்லி ஆம்பியர் மின்னோட்டம் சமம் வோல்ட் வகுத்தல் கிலோ ஓம்.' },
  16: { formula: 'R_total = R1 + R2', spokenEn: 'Total series resistance equals resistor one plus resistor two.', spokenTa: 'மொத்த தொடர் மின்தடை சமம் R1 கூட்டல் R2.' },
  17: { formula: 'I = V / (R1 + R2)', spokenEn: 'Series current equals supply voltage divided by the sum of resistor one and resistor two.', spokenTa: 'தொடர் மின்னோட்டம் சமம் மின்மூல மின்னழுத்தம் வகுத்தல் R1 கூட்டல் R2.' },
  18: { formula: 'V1 = V × R1 / (R1 + R2)', spokenEn: 'Voltage drop across resistor one equals supply voltage times resistor one divided by total series resistance.', spokenTa: 'R1 மின்னழுத்த வீழ்ச்சி சமம் மொத்த மின்னழுத்தம் பெருக்கல் R1 வகுத்தல் மொத்த மின்தடை.' },
  19: { formula: 'V_branch = V_source', spokenEn: 'In parallel, each branch voltage equals the full source voltage.', spokenTa: 'இணை இணைப்பில் ஒவ்வொரு கிளையின் மின்னழுத்தமும் மின்மூல மின்னழுத்தத்திற்குச் சமம்.' },
  20: { formula: 'I_branch = V / R_branch', spokenEn: 'Branch current equals full branch voltage divided by that branch resistance.', spokenTa: 'கிளை மின்னோட்டம் சமம் கிளை மின்னழுத்தம் வகுத்தல் அந்தக் கிளையின் மின்தடை.' },
  21: { formula: 'I_in = I_out1 + I_out2', spokenEn: 'At a junction, incoming current equals the sum of outgoing currents.', spokenTa: 'சந்தியில் உள்ளே வரும் மின்னோட்டம் வெளியேறும் மின்னோட்டங்களின் கூட்டுத்தொகைக்குச் சமம்.' },
  22: { formula: 'I_total = I1 + I2', spokenEn: 'Total parallel supply current equals branch one current plus branch two current.', spokenTa: 'மொத்த இணை மின்னோட்டம் சமம் I1 கூட்டல் I2.' },
  23: { formula: 'R_eq = R / n', spokenEn: 'Equivalent resistance for identical parallel resistors equals one resistance divided by the number of paths.', spokenTa: 'சமமான இணை மின்தடை சமம் ஒரு மின்தடை வகுத்தல் கிளைகளின் எண்ணிக்கை.' },
  24: { formula: 'R_eq = (R1 × R2) / (R1 + R2)', spokenEn: 'For two unequal parallel resistors, equivalent resistance equals their product divided by their sum.', spokenTa: 'இரண்டு சமமற்ற இணை மின்தடைகளுக்கு R_eq சமம் பெருக்கற்பலன் வகுத்தல் கூட்டுத்தொகை.' },
  25: { formula: 'V_rise = V_drop1 + V_drop2', spokenEn: 'Around a closed loop, voltage rises equal the sum of voltage drops.', spokenTa: 'மூடிய சுற்றில் மின்னழுத்த உயர்வு சமம் மின்னழுத்த வீழ்ச்சிகளின் கூட்டுத்தொகை.' },
  26: { formula: 'I = |V1 − V2| / R_total', spokenEn: 'With opposing sources, current equals the difference of voltages divided by total resistance.', spokenTa: 'எதிரெதிர் மின்மூலங்களில் மின்னோட்டம் சமம் மின்னழுத்த வேறுபாடு வகுத்தல் மொத்த மின்தடை.' },
  27: { formula: 'I = V / (R_s + R_parallel)', spokenEn: 'Reduce the parallel pair first, add the series resistor, then divide source voltage by that total.', spokenTa: 'முதலில் இணைத் தொகுதியைக் கணக்கிட்டு, தொடர் மின்தடையைக் கூட்டி, மொத்தத்தால் மின்னழுத்தத்தை வகுக்கவும்.' },
  28: { formula: 'P = V × I', spokenEn: 'Electrical power in watts equals voltage in volts multiplied by current in amps.', spokenTa: 'மின்திறன் சமம் மின்னழுத்தம் பெருக்கல் மின்னோட்டம்.' },
  29: { formula: 'P = I² × R', spokenEn: 'Power dissipated in a resistor equals current squared multiplied by resistance.', spokenTa: 'மின்தடையில் வெப்பத் திறன் சமம் மின்னோட்டத்தின் வர்க்கம் பெருக்கல் மின்தடை.' },
  30: { formula: 'E = P × t', spokenEn: 'Electrical energy in joules equals constant power in watts multiplied by time in seconds.', spokenTa: 'மின்னாற்றல் சமம் திறன் பெருக்கல் காலம்.' },
};

export const CONCEPT_ANALOGY_MAP: Record<number, { en: string; ta: string }> = {
  1: { en: 'Joining two short lengths of wire end to end gives a combined length equal to their sum.', ta: 'இரண்டு சிறிய கம்பிகளை இணைத்தால் அவற்றின் நீளங்கள் கூடும்.' },
  2: { en: 'If a water tank holds 10 L and 4 L drains out, subtraction shows 6 L remaining.', ta: '10 லிட்டர் தொட்டியில் 4 லிட்டர் வெளியேறினால் மீதம் 6 லிட்டர் இருக்கும்.' },
  3: { en: 'Four identical crates of 2 kg each weigh 2 + 2 + 2 + 2 = 8 kg total.', ta: 'ஒவ்வொன்றும் 2 கிலோ உள்ள 4 பெட்டிகளின் மொத்த எடை 8 கிலோ.' },
  4: { en: 'Sharing 24 batteries evenly among 4 torches gives 6 batteries per torch.', ta: '24 மின்கலங்களை 4 விளக்குகளுக்குச் சமமாகப் பிரித்தால் ஒவ்வொன்றுக்கும் 6 கிடைக்கும்.' },
  5: { en: 'Knowing 4 identical boxes weigh 24 kg lets you divide by 4 to find one box weighs 6 kg.', ta: '4 பெட்டிகள் 24 கிலோ எனில், 24 ஐ 4 ஆல் வகுத்தால் ஒரு பெட்டியின் எடை 6 கிலோ.' },
  6: { en: 'Milliamps are like millimeters compared to meters: 1000 mA fits inside 1 A.', ta: '1 மீட்டரில் 1000 மில்லிமீட்டர் இருப்பது போல, 1 ஆம்பியரில் 1000 மில்லி ஆம்பியர் உள்ளது.' },
  7: { en: 'Just as 1 kilometer equals 1000 meters, 1 kiloohm equals 1000 ohms.', ta: '1 கிலோமீட்டர் 1000 மீட்டர் போல, 1 கிலோ ஓம் என்பது 1000 ஓம்.' },
  8: { en: 'Think of charge pulses like buckets of water delivered one after another.', ta: 'மின்னூட்டத் துடிப்புகளை ஒன்றன் பின் ஒன்றாக ஊற்றும் நீர் வாளிகளாக நினைக்கலாம்.' },
  9: { en: 'Current is like water flow rate: liters passing a point every second.', ta: 'மின்னோட்டம் என்பது குழாயில் ஒரு வினாடியில் பாயும் நீரின் அளவு போன்றது.' },
  10: { en: 'Voltage acts like water pressure pushing charge around the closed pipe.', ta: 'மின்னழுத்தம் என்பது குழாயில் நீரைத் தள்ளும் அழுத்தம் போன்றது.' },
  11: { en: 'Resistance is like a narrow section of pipe that slows down the water flow.', ta: 'மின்தடை என்பது நீர் ஓட்டத்தைக் குறைக்கும் குறுகிய குழாய் போன்றது.' },
  12: { en: 'Pushing the same flow through a narrower pipe requires more pressure (voltage).', ta: 'குறுகிய குழாயில் அதே அளவு நீரை அனுப்ப அதிக அழுத்தம் தேவை.' },
  13: { en: 'With the same pump pressure, a narrower pipe allows less water to flow each second.', ta: 'ஒரே அழுத்தத்தில் குழாய் குறுகலாக இருந்தால் நீர் ஓட்டம் குறையும்.' },
  14: { en: 'Measuring a small flow in milliliters needs conversion to liters before comparing with SI units.', ta: 'சிறிய அளவை அலகு மாற்றிப் பயன்படுத்தினால்தான் சரியான மின்னழுத்தம் கிடைக்கும்.' },
  15: { en: 'Higher kiloohm resistance naturally shrinks current down into the milliamp range.', ta: 'கிலோ ஓம் மின்தடை அதிகம் என்பதால் மின்னோட்டம் மில்லி ஆம்பியரில் வரும்.' },
  16: { en: 'Two narrow gates placed one after another in a single corridor force you through both, adding resistance.', ta: 'ஒரே பாதையில் அடுத்தடுத்து இரண்டு தடைகள் இருந்தால் மொத்தத் தடை அதிகரிக்கும்.' },
  17: { en: 'A single-lane road with two toll booths slows every car down based on the sum of both delays.', ta: 'ஒரே சாலையில் இரண்டு சுங்கச் சாவடிகள் இருந்தால் இரண்டின் தாமதமும் கூடும்.' },
  18: { en: 'A larger resistor takes a bigger share of the total voltage drop, like a steeper hill on a loop trail.', ta: 'அதிக மின்தடை கொண்ட பகுதி அதிக மின்னழுத்த வீழ்ச்சியைப் பெறும்.' },
  19: { en: 'Two hoses connected to the exact same water tank outlet experience the same full pressure.', ta: 'ஒரே தொட்டியுடன் இணையாக இணைக்கப்பட்ட இரு குழாய்களுக்கும் ஒரே அழுத்தம் கிடைக்கும்.' },
  20: { en: 'Each lane in a two-lane highway lets traffic flow independently based on its own width.', ta: 'ஒவ்வொரு இணைக் கிளையிலும் அதன் மின்தடையைப் பொறுத்துத் தனி மின்னோட்டம் பாயும்.' },
  21: { en: 'Water entering a Y-junction cannot vanish; it splits between the outgoing pipes.', ta: 'சந்திக்குள் வரும் நீர் வெளியேறும் இரு குழாய்களிலும் பிரிந்து செல்லும்.' },
  22: { en: 'Two appliances plugged into the same wall outlet add together to set the total breaker current.', ta: 'இரண்டு சாதனங்கள் எடுக்கும் மின்னோட்டங்களின் கூட்டுத்தொகையே மொத்த மின்னோட்டம்.' },
  23: { en: 'Opening two identical checkout lanes cuts the average wait (resistance) in half.', ta: 'இரண்டு சமமான பாதைகளைத் திறந்தால் தடை பாதியாகக் குறையும்.' },
  24: { en: 'Adding even a wide-ish side alley alongside a narrow one always reduces total congestion below either path alone.', ta: 'இணைப் பாதையைச் சேர்க்கும்போது மொத்த மின்தடை எப்போதும் சிறிய மின்தடையை விடக் குறையும்.' },
  25: { en: 'Walking a closed hill loop brings you back to your starting elevation: total climb equals total descent.', ta: 'மூடிய பாதையில் மீண்டும் தொடங்கிய இடத்திற்கே வருவது போல், உயர்வுகளும் வீழ்ச்சிகளும் சமன் ஆகும்.' },
  26: { en: 'Two people pushing a cart from opposite ends create motion proportional only to the difference in their forces.', ta: 'இரு பக்கங்களிலிருந்து எதிராகத் தள்ளும்போது விசைகளின் வேறுபாடே பயன் தரும்.' },
  27: { en: 'Simplify a highway bottleneck by first combining parallel lanes into one equivalent lane, then adding the road ahead.', ta: 'முதலில் இணைப் பாதையை ஒன்றாக மாற்றி, பின்னர் தொடர் பாதையுடன் கூட்டவும்.' },
  28: { en: 'Power combines how hard charge is pushed (volts) with how much charge flows each second (amps).', ta: 'திறன் என்பது அழுத்தமும் ஓட்டமும் இணைந்து செய்யும் வேலையின் வேகம்.' },
  29: { en: 'Doubling the current quadruples resistor heating because current acts twice in I²R.', ta: 'மின்னோட்டம் இரட்டிப்பாகும்போது வெப்பம் நான்கு மடங்காகும் (I²R).' },
  30: { en: 'Power is how fast you use energy; energy is the total bill after running for a length of time.', ta: 'திறன் என்பது வேகம்; நேரம் செல்லச் செல்லச் செலவாகும் மொத்தம் ஆற்றல்.' },
};
