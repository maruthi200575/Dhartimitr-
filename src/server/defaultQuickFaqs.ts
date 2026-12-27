import type { AiQuickFaq } from '../types/dartimitr.ts';

const BUILTIN_FAQ_UPDATED_AT = '2026-12-27T00:00:00.000Z';

/**
 * Built-in verified Instant Chatbot FAQs (English, Active for farmers).
 * Covers General (All 6 Crops) + Rice, Tomato, Maize, Cotton, Ragi, and Sugarcane (35 entries).
 * Admins can edit, pause/enable, or delete any entry from the Admin portal.
 */
export const DEFAULT_QUICK_FAQS: AiQuickFaq[] = [
  // === CATEGORY: All 6 Crops (General) (8) ===
  {
    id: 'faq_default_01',
    cropSlug: 'general',
    language: 'en',
    question: 'How do I check the right soil pH before sowing?',
    keywords: ['soil pH', 'soil testing', 'acidic soil', 'alkaline soil', 'soil health card'],
    answer:
      'Collect soil samples from 5–6 spots in your field at 6 inches depth, mix them, and test at a local Krishi Vigyan Kendra (KVK) or use a Soil Health Card. Ideal pH for most crops is 6.0 to 7.5. Add lime if soil is too acidic, or gypsum if too alkaline.',
    followUps: ['Best time for soil test', 'How to add gypsum', 'Find nearby KVK'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_02',
    cropSlug: 'general',
    language: 'en',
    question: 'What is the best time of day to spray pesticides or fungicides?',
    keywords: ['spray time', 'best time to spray', 'pesticide timing', 'fungicide spray'],
    answer:
      'Always spray early in the morning (6:00–9:00 AM) or late afternoon (4:00–6:00 PM) when wind is low and temperatures are cool. Avoid spraying during hot midday sun or right before rain so the chemical does not evaporate or wash off.',
    followUps: ['Safe spraying tips', 'Rain after spraying', 'Organic pest control'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_03',
    cropSlug: 'general',
    language: 'en',
    question: 'How can I make organic compost or vermicompost on my farm?',
    keywords: ['compost', 'vermicompost', 'organic manure', 'farmyard manure', 'FYM'],
    answer:
      'Mix dry crop waste, green leaves, and cow dung in layers inside a shaded pit. Keep it moist (not waterlogged) and turn it every 2 weeks. For vermicompost, add earthworms (Eisenia fetida). Nutrient-rich compost is ready in 45–60 days.',
    followUps: ['Benefits of FYM', 'How to reduce fertilizer cost', 'Neem cake uses'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_04',
    cropSlug: 'general',
    language: 'en',
    question: 'What should I do immediately after heavy unseasonal rain?',
    keywords: ['heavy rain', 'waterlogging', 'drainage', 'unseasonal rain', 'wet field'],
    answer:
      'Clear field bunds and dig shallow drainage channels immediately to drain standing water within 24 hours. Avoid walking in muddy fields to prevent soil compaction. Once water recedes, spray a preventive fungicide if leaves show spotting or yellowing.',
    followUps: ['Root rot prevention', 'Crop insurance claim', 'Recovery fertilizer dose'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_05',
    cropSlug: 'general',
    language: 'en',
    question: 'How do I apply for PM-KISAN or crop insurance (PMFBY)?',
    keywords: ['PM-KISAN', 'PMFBY', 'crop insurance', 'government scheme', 'subsidy'],
    answer:
      'Visit the official PM-KISAN or PMFBY portal, your nearest Common Service Centre (CSC), or your bank branch with your Aadhaar card, land records (RTC/Pahani), and bank passbook. Ensure your e-KYC is completed and enroll before the seasonal cutoff date.',
    followUps: ['Check PM-KISAN status', 'Karnataka farm schemes', 'How to claim insurance'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_06',
    cropSlug: 'general',
    language: 'en',
    question: 'What is the difference between drip irrigation and sprinkler irrigation?',
    keywords: [
      'drip irrigation',
      'sprinkler',
      'water saving',
      'micro irrigation',
      'irrigation method',
    ],
    answer:
      'Drip irrigation delivers water slowly right at the crop roots, saving up to 50% water—best for row crops like cotton, sugarcane, and tomato. Sprinkler irrigation sprays water like light rain and suits close-spaced crops like ragi and maize.',
    followUps: ['Micro-irrigation subsidy', 'Irrigation scheduling', 'Mulching benefits'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_07',
    cropSlug: 'general',
    language: 'en',
    question: 'How can I control weeds without harming my crop?',
    keywords: ['weed control', 'herbicide', 'manual weeding', 'mulching', 'weeds'],
    answer:
      'Remove weeds during the first 30–45 days after sowing using inter-cultivation or hand weeding. You can also use organic or plastic mulching to block sunlight. If using a selective herbicide, follow the exact label dose and avoid windy days.',
    followUps: ['Pre-emergence herbicide', 'Benefits of mulching', 'Inter-cropping tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_08',
    cropSlug: 'general',
    language: 'en',
    question: 'Why are my plant leaves turning yellow (chlorosis)?',
    keywords: [
      'yellow leaves',
      'chlorosis',
      'nitrogen deficiency',
      'yellowing',
      'nutrient deficiency',
    ],
    answer:
      'Yellowing of older bottom leaves usually indicates Nitrogen (N) deficiency. Yellowing between green veins on new leaves often signals Iron (Fe) or Zinc (Zn) deficiency. Overwatering and root damage can also cause yellowing—check soil moisture first.',
    followUps: ['Foliar spray for yellowing', 'NPK balanced dose', 'Root rot check'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Rice (5) ===
  {
    id: 'faq_default_09',
    cropSlug: 'rice',
    language: 'en',
    question: 'How to control rice blast early?',
    keywords: ['rice blast', 'paddy blast', 'diamond spot', 'leaf blast', 'neck blast'],
    answer:
      'Look for diamond-shaped gray spots with brown borders on leaves. Drain excess water briefly, avoid heavy urea application, and spray Tricyclazole 75% WP (0.6 g/L water) or Azoxystrobin at the first sign of infection.',
    followUps: ['Rice blast symptoms', 'Avoid excess urea', 'Organic blast control'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_10',
    cropSlug: 'rice',
    language: 'en',
    question: 'How do I manage Bacterial Leaf Blight (BLB) in paddy?',
    keywords: ['bacterial leaf blight', 'BLB', 'paddy blight', 'yellow tips rice', 'leaf drying'],
    answer:
      'BLB causes yellow-to-white wavy streaks drying from leaf tips downward. Drain standing water temporarily, stop nitrogen top-dressing, and apply balanced potash. Consult your local agri officer before spraying copper-based bactericides.',
    followUps: ['Rice blast vs BLB', 'Potash benefits', 'Resistant paddy varieties'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_11',
    cropSlug: 'rice',
    language: 'en',
    question: 'How to identify and stop Brown Planthopper (BPH) in rice?',
    keywords: ['BPH', 'brown planthopper', 'hopper burn', 'paddy pests', 'sucking pest rice'],
    answer:
      'Part the rice stems near the base to spot tiny brown jumping insects. BPH causes circular patches of dried crops ("hopper burn"). Drain water from the field for 3–4 days to break their cycle and avoid broad-spectrum sprays that kill helpful spiders.',
    followUps: ['Safe BPH spray', 'Alleyways in paddy', 'Water management tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_12',
    cropSlug: 'rice',
    language: 'en',
    question: 'What is the best water management schedule for paddy?',
    keywords: ['paddy water', 'rice irrigation', 'standing water', 'AWD', 'alternate wetting'],
    answer:
      'Keep 2–3 cm of shallow water during transplanting and tillering, and maintain 5 cm during flowering and grain filling. Using Alternate Wetting and Drying (AWD) saves water and reduces pest attacks. Drain the field 10–15 days before harvest.',
    followUps: ['Best harvest time rice', 'Paddy fertilizer schedule', 'Rice yield tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_13',
    cropSlug: 'rice',
    language: 'en',
    question: 'When should I apply urea top-dressing in rice?',
    keywords: ['rice urea', 'paddy fertilizer', 'top dressing', 'nitrogen split dose'],
    answer:
      'Apply nitrogen in 3 split doses rather than all at once: 1/3 at transplanting (basal), 1/3 at active tillering (20–25 days), and 1/3 at panicle initiation (45–50 days). Splitting urea improves grain filling and reduces disease risk.',
    followUps: ['Zinc deficiency in rice', 'DAP basal dose', 'Leaf color chart'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Tomato (5) ===
  {
    id: 'faq_default_14',
    cropSlug: 'tomato',
    language: 'en',
    question: 'How to prevent Early Blight and Late Blight in tomato?',
    keywords: [
      'tomato blight',
      'early blight',
      'late blight',
      'dark spots tomato',
      'concentric rings',
    ],
    answer:
      'Early blight shows brown spots with target-like rings on older leaves; late blight causes water-soaked dark patches in cool, humid weather. Avoid overhead watering, stake plants for airflow, and spray Mancozeb or Azoxystrobin as a preventive measure.',
    followUps: ['Staking tomato plants', 'Tomato fungicide dose', 'Pruning lower leaves'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_15',
    cropSlug: 'tomato',
    language: 'en',
    question: 'Why are my tomato flowers dropping before fruit sets?',
    keywords: ['flower drop', 'tomato blossoms falling', 'no fruit tomato', 'heat stress'],
    answer:
      'Tomato flower drop is usually caused by extreme heat (above 32°C), irregular watering, or lack of pollination. Keep soil evenly moist (avoid letting it dry completely then flooding), use shade nets in peak summer, and avoid excess nitrogen.',
    followUps: ['Tomato watering tips', 'Micronutrient spray', 'Best tomato temperature'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_16',
    cropSlug: 'tomato',
    language: 'en',
    question: 'What causes black sunken spots at the bottom of tomatoes?',
    keywords: ['blossom end rot', 'black bottom tomato', 'calcium deficiency', 'rotting tip'],
    answer:
      'This is Blossom End Rot caused by a calcium shortage—usually due to uneven watering rather than missing soil calcium. Maintain consistent moisture with drip irrigation or mulching, and apply a foliar calcium nitrate spray if needed.',
    followUps: ['Mulching for tomato', 'Drip irrigation setup', 'Soil calcium tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_17',
    cropSlug: 'tomato',
    language: 'en',
    question: 'How do I control Leaf Curl Virus in tomato?',
    keywords: ['leaf curl', 'tomato virus', 'curling leaves', 'whitefly tomato', 'mosaic virus'],
    answer:
      'Tomato Leaf Curl Virus is spread by whiteflies—there is no chemical cure once infected. Immediately uproot and destroy severely curled plants, install yellow sticky traps (10–12 per acre) to catch whiteflies, and spray neem oil weekly as prevention.',
    followUps: ['Whitefly control', 'Yellow sticky traps', 'Nursery net protection'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_18',
    cropSlug: 'tomato',
    language: 'en',
    question: 'How to manage Tomato Fruit Borer naturally?',
    keywords: ['fruit borer', 'caterpillar tomato', 'holes in tomato', 'Helicoverpa'],
    answer:
      'Install pheromone traps (4–5 per acre) to monitor moths and grow marigold as a trap crop along field borders. Hand-pick damaged fruits early and spray Neem Seed Kernel Extract (NSKE 5%) or Bacillus thuringiensis (Bt) at the early larval stage.',
    followUps: ['Marigold trap crop', 'Bt spray timing', 'Organic tomato guide'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Maize (5) ===
  {
    id: 'faq_default_19',
    cropSlug: 'maize',
    language: 'en',
    question: 'How to control Fall Armyworm (FAW) in maize early?',
    keywords: ['fall armyworm', 'FAW', 'maize worm', 'whorl damage', 'sawdust frass'],
    answer:
      'Check the central whorl of young plants for ragged holes and sawdust-like droppings. Early detection is key: apply neem oil (10,000 ppm) or whorl-directed Bacillus thuringiensis (Bt) / Emamectin benzoate into the leaf funnel before larvae grow large.',
    followUps: ['FAW early symptoms', 'Pheromone traps maize', 'Spray inside whorl'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_20',
    cropSlug: 'maize',
    language: 'en',
    question: 'Why are my maize leaves turning purple?',
    keywords: ['purple leaves maize', 'corn purple', 'phosphorus deficiency', 'cold stress maize'],
    answer:
      'Purplish coloring on young maize leaves usually means Phosphorus (P) deficiency or cool soil temperatures restricting root uptake. Ensure proper basal DAP/SSP application at sowing and avoid waterlogging so roots can breathe and absorb nutrients.',
    followUps: ['Maize fertilizer schedule', 'Basal DAP dose', 'Soil moisture tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_21',
    cropSlug: 'maize',
    language: 'en',
    question: 'What are the critical irrigation stages for maize?',
    keywords: ['maize watering', 'corn irrigation', 'tasseling stage', 'silking', 'cob filling'],
    answer:
      'Maize is most sensitive to water stress during knee-high stage, tasseling, silking, and grain filling. Missing irrigation during tasseling and silking can cut yields by 30–50%. Avoid standing water at all times.',
    followUps: ['Maize drainage tips', 'Mulching in maize', 'When to harvest maize'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_22',
    cropSlug: 'maize',
    language: 'en',
    question: 'How to manage Turcicum Leaf Blight in maize?',
    keywords: ['leaf blight maize', 'turcicum', 'cigar shaped spots', 'corn fungus'],
    answer:
      'Look for long, gray-green, cigar-shaped lesions starting on lower leaves during cool, humid weather. Practice crop rotation, remove old infected crop debris, choose resistant hybrids, and spray Mancozeb if spots spread before tasseling.',
    followUps: ['Resistant maize seeds', 'Crop rotation tips', 'Fungicide spray time'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_23',
    cropSlug: 'maize',
    language: 'en',
    question: 'When is the best time to harvest maize for grain?',
    keywords: ['maize harvest', 'corn maturity', 'black layer', 'grain moisture'],
    answer:
      'Harvest when the husks turn completely dry and brown, and a small black layer forms at the base of the kernel. Grain moisture should ideally be around 18–20% for picking, then sun-dry cobs/grains down to 12–13% before storing.',
    followUps: ['Safe grain storage', 'Prevent storage weevils', 'Drying tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Cotton (4) ===
  {
    id: 'faq_default_24',
    cropSlug: 'cotton',
    language: 'en',
    question: 'How do I control Pink Bollworm in cotton?',
    keywords: ['pink bollworm', 'PBW', 'cotton bollworm', 'rosette flower', 'boll damage'],
    answer:
      'Install pheromone traps (4–5 per acre) starting 45 days after sowing to monitor moths. Destroy rosette (twisted) flowers early. Use timely trap-based sprays only when threshold is crossed, and clear/shred crop stalks promptly after final picking.',
    followUps: ['Rosette flower check', 'Pheromone trap count', 'Clean-up after harvest'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_25',
    cropSlug: 'cotton',
    language: 'en',
    question: 'How to manage whiteflies and aphids on cotton?',
    keywords: ['cotton whitefly', 'aphids', 'sucking pests cotton', 'sticky leaves', 'leaf curling'],
    answer:
      'Check the underside of leaves for tiny insects and sticky honeydew. Avoid unnecessary early pyrethroid sprays (they flare up whiteflies). Place yellow sticky traps in the field and spray 5% Neem Seed Kernel Extract (NSKE) or neem oil first.',
    followUps: ['Yellow sticky traps', 'Neem oil mixing ratio', 'Protect ladybugs'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_26',
    cropSlug: 'cotton',
    language: 'en',
    question: 'What causes cotton squares and bolls to drop?',
    keywords: ['boll drop', 'square shedding', 'cotton flower drop', 'bad weather cotton'],
    answer:
      'Shedding happens due to sudden heat or heavy rain, water stress, sucking pest attacks, or nutrient imbalance (especially Boron or Potash). Keep soil moisture steady, control bollworms early, and avoid excessive urea.',
    followUps: ['Cotton foliar spray', 'Drip irrigation cotton', 'Potash for boll weight'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_27',
    cropSlug: 'cotton',
    language: 'en',
    question: 'How to control Cotton Leaf Reddening?',
    keywords: ['red leaves cotton', 'leaf reddening', 'magnesium deficiency', 'cotton redness'],
    answer:
      'Reddening occurs due to cold nights, waterlogging, or Magnesium (Mg) and Nitrogen shortages. Ensure good field drainage and give a foliar spray of 1% Magnesium Sulphate (MgSO4) along with 1–2% urea to help leaves recover green color.',
    followUps: ['Magnesium spray dose', 'Cotton fertilizer plan', 'Drainage tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Ragi (4) ===
  {
    id: 'faq_default_28',
    cropSlug: 'ragi',
    language: 'en',
    question: 'How to control Finger Millet (Ragi) Blast?',
    keywords: ['ragi blast', 'finger millet blast', 'neck blast ragi', 'finger blast'],
    answer:
      'Ragi blast causes spindle-shaped spots on leaves and dark rotting at the neck or fingers of the earhead. Treat seeds before sowing, avoid thick planting, keep nitrogen moderate, and spray Tricyclazole 75% WP (0.6 g/L) at early heading if spots appear.',
    followUps: ['Ragi seed treatment', 'Best spacing for ragi', 'Resistant ragi varieties'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_29',
    cropSlug: 'ragi',
    language: 'en',
    question: 'What is the ideal spacing and seed rate for ragi?',
    keywords: ['ragi spacing', 'finger millet seed rate', 'transplanting ragi', 'line sowing'],
    answer:
      'For line sowing, use 2–3 kg of seed per acre with rows 22–30 cm apart and plants 10 cm apart. For transplanting (Guli method), raise a nursery for 20–25 days. Proper spacing increases tillering and prevents blast disease.',
    followUps: ['Guli method ragi', 'Ragi fertilizer dose', 'Intercropping with pulses'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_30',
    cropSlug: 'ragi',
    language: 'en',
    question: 'Can ragi be grown with low rainfall or in drought-prone areas?',
    keywords: ['ragi drought', 'rainfed ragi', 'low water crop', 'millet farming'],
    answer:
      'Yes—ragi is highly drought-tolerant and thrives in 500–700 mm of rainfall. Intercropping ragi with red gram (tur) or field bean protects income if rains are delayed. Light soil mulching and timely weeding help conserve soil moisture.',
    followUps: ['Best intercrops for ragi', 'When to sow Kharif ragi', 'Ragi harvest time'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_31',
    cropSlug: 'ragi',
    language: 'en',
    question: 'How to prevent lodging (falling over) in tall ragi crops?',
    keywords: ['ragi lodging', 'falling crop', 'weak stems', 'wind damage ragi'],
    answer:
      'Lodging happens when too much urea makes stems tall and weak, especially during heavy rain or wind. Apply balanced NPK with proper potash, follow recommended spacing instead of overcrowding, and avoid late heavy nitrogen top-dressing.',
    followUps: ['Potash strength tips', 'Harvest ragi safely', 'Best ragi varieties'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },

  // === CATEGORY: Sugarcane (4) ===
  {
    id: 'faq_default_32',
    cropSlug: 'sugarcane',
    language: 'en',
    question: 'How to identify and prevent Red Rot in sugarcane?',
    keywords: ['red rot', 'sugarcane red rot', 'red stalk', 'alcoholic smell cane'],
    answer:
      'Split a suspect stalk lengthwise: red rot shows red internal tissue interrupted by white cross-bands and a sour alcoholic smell. Never use seed setts from infected fields. Immediately uproot and burn infected clumps and rotate with rice or pulses.',
    followUps: ['Sett treatment guide', 'Healthy seed selection', 'Sugarcane crop rotation'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_33',
    cropSlug: 'sugarcane',
    language: 'en',
    question: 'How to control Early Shoot Borer and Top Borer in sugarcane?',
    keywords: ['shoot borer', 'top borer', 'dead heart sugarcane', 'sugarcane caterpillar'],
    answer:
      'Early shoot borer causes a dried central shoot ("dead heart") that pulls out easily with a foul smell. Do light earthing-up within 30–45 days, maintain steady moisture, and release egg parasitoids (Trichogramma) or spray neem-based solutions early.',
    followUps: ['Earthing-up benefits', 'Trash mulching cane', 'Drip irrigation cane'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_34',
    cropSlug: 'sugarcane',
    language: 'en',
    question: 'Why is trash mulching recommended in sugarcane?',
    keywords: ['trash mulching', 'dry cane leaves', 'sugarcane mulch', 'water saving cane'],
    answer:
      'Spreading dried sugarcane leaves (trash) between rows conserves soil moisture by up to 30%, suppresses weeds, keeps roots cool, and turns into rich organic matter over time—improving soil health and cutting irrigation costs.',
    followUps: ['Ratoon management', 'Intercropping sugarcane', 'Weed control cane'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
  {
    id: 'faq_default_35',
    cropSlug: 'sugarcane',
    language: 'en',
    question: 'What are the best practices for a healthy sugarcane ratoon crop?',
    keywords: ['ratoon sugarcane', 'second harvest cane', 'stubble shaving', 'gap filling'],
    answer:
      'Immediately after harvesting the main crop, shave the stubbles level with the ground, fill any empty gaps with fresh setts, loosen the soil between rows, and apply the recommended basal fertilizer and water within 7–10 days.',
    followUps: ['Sugarcane fertilizer split', 'Ideal harvest time cane', 'Sugar recovery tips'],
    isActive: true,
    updatedAt: BUILTIN_FAQ_UPDATED_AT,
  },
];
