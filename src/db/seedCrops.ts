import { inArray } from 'drizzle-orm';
import { db, getDbConnectionMeta } from './index.ts';
import { cropDiseases, supportedCrops } from './schema.ts';

interface SeedCrop {
  slug: string;
  nameEn: string;
  nameKn: string;
  nameHi: string;
  scientificName: string;
  description: string;
  idealSeason: string;
  soilType: string;
  waterRequirement: string;
  temperatureRange: string;
  harvestDays: string;
  growingGuide: string;
  imageUrl: string;
  isActive: boolean;
}

interface SeedDisease {
  cropSlug: string;
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  isHealthy: boolean;
  severity: 'none' | 'low' | 'moderate' | 'high';
  symptoms: string;
  causes: string;
  organicTreatment: string;
  chemicalTreatment: string;
  prevention: string;
  farmingAdvice: string;
  isActive: boolean;
}

const CORE_CROPS: SeedCrop[] = [
  {
    slug: 'rice',
    nameEn: 'Rice (Paddy)',
    nameKn: 'ಭತ್ತ',
    nameHi: 'धान (चावल)',
    scientificName: 'Oryza sativa',
    description:
      'Primary staple cereal crop widely grown across irrigated and rainfed tracts of Karnataka and India.',
    idealSeason: 'Kharif / Rabi',
    soilType: 'Clayey loam with good water retention (pH 5.5–6.5)',
    waterRequirement: 'High (1200–1500 mm)',
    temperatureRange: '22°C – 32°C',
    harvestDays: '110 – 140 days',
    growingGuide:
      'Maintain 2–3 cm standing water during active tillering. Apply balanced NPK in split doses and drain water 10 days before harvest.',
    imageUrl: '/src/assets/images/crop_rice_paddy_1798057153394.jpg',
    isActive: true,
  },
  {
    slug: 'tomato',
    nameEn: 'Tomato',
    nameKn: 'ಟೊಮೆಟೊ',
    nameHi: 'टमाटर',
    scientificName: 'Solanum lycopersicum',
    description:
      'High-value horticultural crop cultivated year-round across Kolar, Chikkaballapur, Bengaluru Rural, and Belagavi.',
    idealSeason: 'Kharif / Rabi / Summer',
    soilType: 'Well-drained sandy loam to red loam (pH 6.0–7.0)',
    waterRequirement: 'Moderate (600–800 mm, drip preferred)',
    temperatureRange: '18°C – 28°C',
    harvestDays: '65 – 90 days',
    growingGuide:
      'Use raised beds with drip irrigation and mulching. Stake plants early, prune lower leaves touching soil, and monitor closely after rains.',
    imageUrl: '/src/assets/images/crop_tomato_vine_1798057152215.jpg',
    isActive: true,
  },
  {
    slug: 'maize',
    nameEn: 'Maize',
    nameKn: 'ಮೆಕ್ಕೆಜೋಳ',
    nameHi: 'मक्का',
    scientificName: 'Zea mays',
    description:
      'Versatile coarse cereal valued for food, poultry feed, and industrial starch across dryland and irrigated districts.',
    idealSeason: 'Kharif / Rabi',
    soilType: 'Deep well-drained loamy soil (pH 5.8–7.2)',
    waterRequirement: 'Moderate (500–800 mm)',
    temperatureRange: '21°C – 30°C',
    harvestDays: '90 – 115 days',
    growingGuide:
      'Sow at 60 × 20 cm spacing. Ensure critical irrigation at knee-high, tasseling, and silking stages; scout whorls for fall armyworm and foliar blight.',
    imageUrl: '/src/assets/images/crop_maize_stalk_1798057152826.jpg',
    isActive: true,
  },
  {
    slug: 'cotton',
    nameEn: 'Cotton',
    nameKn: 'ಹತ್ತಿ',
    nameHi: 'कपास',
    scientificName: 'Gossypium hirsutum',
    description:
      'Major commercial fibre crop suited to black cotton soils of northern Karnataka and central India.',
    idealSeason: 'Kharif',
    soilType: 'Deep black cotton (vertisol) or fertile loam (pH 6.0–8.0)',
    waterRequirement: 'Moderate (600–1000 mm)',
    temperatureRange: '21°C – 35°C',
    harvestDays: '150 – 180 days',
    growingGuide:
      'Avoid excessive nitrogen to prevent sucking pests. Use yellow sticky traps early, ensure good drainage, and pick dry bolls cleanly.',
    imageUrl: '/src/assets/images/crop_cotton_plant_1798057152111.jpg',
    isActive: true,
  },
  {
    slug: 'ragi',
    nameEn: 'Ragi (Finger Millet)',
    nameKn: 'ರಾಗಿ',
    nameHi: 'रागी (मड़ुआ)',
    scientificName: 'Eleusine coracana',
    description:
      'Climate-resilient nutritious millet staple of southern Karnataka, valued for drought tolerance and calcium richness.',
    idealSeason: 'Kharif / Rabi',
    soilType: 'Red sandy loam to loamy soil (pH 5.0–7.5)',
    waterRequirement: 'Low to Moderate (350–500 mm)',
    temperatureRange: '20°C – 30°C',
    harvestDays: '100 – 125 days',
    growingGuide:
      'Treat seeds before sowing or transplanting. Intercrop with pigeon pea or field bean, keep fields weed-free during the first 35 days, and watch for blast in cool humid spells.',
    imageUrl: '/src/assets/images/crop_ragi_millet_1798057152879.jpg',
    isActive: true,
  },
  {
    slug: 'sugarcane',
    nameEn: 'Sugarcane',
    nameKn: 'ಕಬ್ಬು',
    nameHi: 'गन्ना',
    scientificName: 'Saccharum officinarum',
    description:
      'Long-duration cash crop cultivated across Mandya, Belagavi, Bagalkot, and irrigated river basins.',
    idealSeason: 'Annual / Adsali',
    soilType: 'Deep fertile loam with good drainage (pH 6.5–7.5)',
    waterRequirement: 'High (1500–2200 mm)',
    temperatureRange: '24°C – 35°C',
    harvestDays: '300 – 360 days',
    growingGuide:
      'Select certified disease-free setts, adopt paired-row drip fertigation, earth up at 120 days, and practice trash mulching to conserve moisture.',
    imageUrl: '',
    isActive: true,
  },
];

const CORE_DISEASES: SeedDisease[] = [
  // Rice (5)
  {
    cropSlug: 'rice',
    slug: 'rice-leaf-blast',
    name: 'Leaf Blast',
    nameKn: 'ಎಲೆ ಬ್ಲಾಸ್ಟ್ ರೋಗ',
    nameHi: 'पत्ती झुलसा (ब्लास्ट)',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Diamond or spindle-shaped lesions with greyish centers and dark brown margins on leaves; severe infection dries entire foliage.',
    causes:
      'Fungal pathogen Magnaporthe oryzae favored by high humidity (>85%), cool nights, cloudy weather, and excessive nitrogen fertilizer.',
    organicTreatment:
      'Spray Pseudomonas fluorescens (10 g/L) or neem oil (3 ml/L) at early symptom onset. Drain excess standing water for 3–4 days.',
    chemicalTreatment:
      'Apply Tricyclazole 75% WP (0.6 g/L) or Isoprothiolane 40% EC (1.5 ml/L) on recommended label dose after consulting local RSK.',
    prevention:
      'Use blast-resistant paddy varieties, treat seeds before sowing, avoid excess urea, and maintain proper spacing.',
    farmingAdvice:
      'Scout shaded field edges after foggy mornings; split nitrogen applications across growth stages.',
    isActive: true,
  },
  {
    cropSlug: 'rice',
    slug: 'rice-brown-spot',
    name: 'Brown Spot',
    nameKn: 'ಕಂದು ಚುಕ್ಕೆ ರೋಗ',
    nameHi: 'भूरा धब्बा रोग',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Circular to oval dark brown spots on leaves and leaf sheaths, sometimes surrounded by yellow halos; reduces grain filling.',
    causes:
      'Bipolaris oryzae fungus, often triggered by nutrient-deficient soils (especially low potassium/zinc) and drought stress.',
    organicTreatment:
      'Foliar spray of Trichoderma viride or Pseudomonas fluorescens (10 g/L) along with balanced organic compost/vermicompost top-dressing.',
    chemicalTreatment:
      'Spray Mancozeb 75% WP (2 g/L) or Propiconazole 25% EC (1 ml/L) if lesions exceed threshold during booting.',
    prevention:
      'Test soil for potassium and zinc deficiency; use certified disease-free seed and maintain adequate soil moisture.',
    farmingAdvice:
      'Check Soil Health Card recommendations to correct micronutrient deficiencies before next sowing.',
    isActive: true,
  },
  {
    cropSlug: 'rice',
    slug: 'rice-bacterial-leaf-blight',
    name: 'Bacterial Leaf Blight',
    nameKn: 'ಬ್ಯಾಕ್ಟೀರಿಯಲ್ ಎಲೆ ಕಮರುವಿಕೆ',
    nameHi: 'जीवाणु पत्ती झुलसा',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Water-soaked yellow-to-white stripes starting from leaf tips and margins, drying into straw-colored wavy edges.',
    causes:
      'Xanthomonas oryzae bacteria spread by heavy wind-driven rain, splashing irrigation water, and high nitrogen use.',
    organicTreatment:
      'Drain field temporarily; spray cow dung extract or Pseudomonas fluorescens (10 g/L) plus avoid excess urea immediately.',
    chemicalTreatment:
      'Use recommended copper hydroxide or bactericide only under local agricultural officer guidance.',
    prevention:
      'Grow tolerant varieties, avoid clipping seedling tips during transplanting, and keep bunds free of weed hosts.',
    farmingAdvice:
      'Avoid walking through wet infected fields to minimize mechanical spread.',
    isActive: true,
  },
  {
    cropSlug: 'rice',
    slug: 'rice-sheath-blight',
    name: 'Sheath Blight',
    nameKn: 'ಕಾಂಡದ ಕೊಳೆ ರೋಗ',
    nameHi: 'शीथ ब्लाइट',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Oval greenish-grey lesions on lower leaf sheaths near waterline that enlarge into irregular tan bands with dark borders.',
    causes:
      'Rhizoctonia solani fungus thriving in dense canopies, warm humid weather, and stagnant water.',
    organicTreatment:
      'Apply Trichoderma harzianum enriched FYM near root zone and reduce canopy humidity by improving drainage.',
    chemicalTreatment:
      'Spray Hexaconazole 5% EC (2 ml/L) or Azoxystrobin + Difenoconazole at recommended dose targeting lower sheaths.',
    prevention:
      'Maintain optimal hill spacing, avoid over-fertilization with nitrogen, and clear infected stubble after harvest.',
    farmingAdvice:
      'Direct spray nozzles toward the lower third of the rice canopy rather than only the top leaves.',
    isActive: true,
  },
  {
    cropSlug: 'rice',
    slug: 'rice-healthy',
    name: 'Healthy Rice Plant',
    nameKn: 'ಆರೋಗ್ಯಕರ ಭತ್ತದ ಬೆಳೆ',
    nameHi: 'स्वस्थ धान का पौधा',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Bright uniform green leaves with upright posture, clean leaf sheaths, and no lesions or discoloration.',
    causes:
      'Good crop nutrition, balanced water management, and favorable field sanitation.',
    organicTreatment:
      'Continue balanced organic matter and bio-fertilizer support.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Keep scouting weekly during active tillering and panicle initiation.',
    farmingAdvice:
      'Maintain 2–3 cm water during critical stages and monitor weather advisories for humidity spikes.',
    isActive: true,
  },

  // Tomato (6)
  {
    cropSlug: 'tomato',
    slug: 'tomato-early-blight',
    name: 'Early Blight',
    nameKn: 'ಆರಂಭಿಕ ಕಮರುವಿಕೆ ರೋಗ',
    nameHi: 'अगेती झुलसा',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Dark brown concentric target-like rings on older lower leaves surrounded by yellow halos; premature leaf drop.',
    causes:
      'Alternaria solani fungus favored by warm temperatures, morning dew, and prolonged leaf wetness.',
    organicTreatment:
      'Remove infected lower leaves; spray neem oil (3 ml/L) or Bacillus subtilis bio-fungicide every 7–10 days.',
    chemicalTreatment:
      'Spray Mancozeb 75% WP (2 g/L) or Chlorothalonil (2 g/L) at recommended intervals before heavy spread.',
    prevention:
      'Rotate crops with non-solanaceous plants, mulch soil to stop rain splash, and switch to drip irrigation.',
    farmingAdvice:
      'Stake plants early so lower leaves stay off moist soil and get better airflow.',
    isActive: true,
  },
  {
    cropSlug: 'tomato',
    slug: 'tomato-late-blight',
    name: 'Late Blight',
    nameKn: 'ತಡವಾದ ಕಮರುವಿಕೆ ರೋಗ',
    nameHi: 'पछेती झुलसा',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Irregular dark water-soaked patches on leaves and stems with white powdery fungal growth underneath in humid weather.',
    causes:
      'Phytophthora infestans oomycete spreading rapidly in cool, wet, overcast weather.',
    organicTreatment:
      'Prune severely infected tissue carefully and seal in bags; apply copper-based organic approved sprays preventively.',
    chemicalTreatment:
      'Apply Metalaxyl + Mancozeb (2 g/L) or Cymoxanil + Mancozeb promptly as per local department label guidance.',
    prevention:
      'Use resistant hybrids, avoid overhead watering late in the day, and ensure wide row spacing for wind flow.',
    farmingAdvice:
      'Act immediately after cool rainy spells; late blight can spread rapidly across plots within days.',
    isActive: true,
  },
  {
    cropSlug: 'tomato',
    slug: 'tomato-leaf-mold',
    name: 'Leaf Mold',
    nameKn: 'ಎಲೆ ಬೂಷ್ಟು ರೋಗ',
    nameHi: 'पत्ती फफूंद (लीफ मोल्ड)',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Pale green or yellowish spots on upper leaf surface with olive-green to velvety brown mold growth underneath.',
    causes:
      'Passalora fulva fungus favored by high humidity (>85%) and poor ventilation inside polyhouses or dense plots.',
    organicTreatment:
      'Improve ventilation, prune suckers for airflow, and spray potassium bicarbonate or Trichoderma bio-fungicide.',
    chemicalTreatment:
      'Spray Azoxystrobin or Chlorothalonil at recommended dose if spreading across upper canopy.',
    prevention:
      'Water at the soil base using drip lines and avoid wetting tomato foliage.',
    farmingAdvice:
      'Space plants generously and disinfect stakes before each season.',
    isActive: true,
  },
  {
    cropSlug: 'tomato',
    slug: 'tomato-septoria-leaf-spot',
    name: 'Septoria Leaf Spot',
    nameKn: 'ಸೆಪ್ಟೋರಿಯಾ ಎಲೆ ಚುಕ್ಕೆ',
    nameHi: 'सेप्टोरिया पत्ती धब्बा',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Numerous small circular spots with grey-white centers and dark margins appearing on lower leaves first.',
    causes:
      'Septoria lycopersici fungus splashing from soil debris onto wet foliage.',
    organicTreatment:
      'Strip spotted lower leaves, apply organic mulch, and spray neem oil or copper soap preventively.',
    chemicalTreatment:
      'Spray Mancozeb (2 g/L) or Copper Oxychloride (2.5 g/L) strictly following label safety intervals.',
    prevention:
      'Practice 2–3 year crop rotation and clear all old crop residue after final picking.',
    farmingAdvice:
      'Avoid working among tomato plants while leaves are wet with morning dew.',
    isActive: true,
  },
  {
    cropSlug: 'tomato',
    slug: 'tomato-bacterial-spot',
    name: 'Bacterial Spot',
    nameKn: 'ಬ್ಯಾಕ್ಟೀರಿಯಲ್ ಚುಕ್ಕೆ ರೋಗ',
    nameHi: 'जीवाणु धब्बा रोग',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Small dark greasy-looking water-soaked spots on leaves and raised scabby spots on green fruits.',
    causes:
      'Xanthomonas species transmitted by infected seeds, transplants, and splashing rain.',
    organicTreatment:
      'Remove badly infected shoots; avoid handling wet plants and apply neem-based preventive support.',
    chemicalTreatment:
      'Use recommended Copper Hydroxide (2 g/L) spray only during active wet-weather outbreaks.',
    prevention:
      'Purchase certified disease-free nursery seedlings and sanitize pruning tools.',
    farmingAdvice:
      'Drip irrigation strongly outperforms overhead sprinklers for stopping bacterial splash.',
    isActive: true,
  },
  {
    cropSlug: 'tomato',
    slug: 'tomato-healthy',
    name: 'Healthy Tomato Plant',
    nameKn: 'ಆರೋಗ್ಯಕರ ಟೊಮೆಟೊ ಗಿಡ',
    nameHi: 'स्वस्थ टमाटर का पौधा',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Firm deep green foliage, sturdy stems, clean blossoms and uniform developing fruits.',
    causes:
      'Balanced calcium/potassium nutrition, drip watering, and clean staking.',
    organicTreatment:
      'Maintain vermicompost and micronutrient foliar balance.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Continue weekly underside-leaf checks for whiteflies and blight after rain.',
    farmingAdvice:
      'Consistent irrigation prevents blossom end rot and fruit cracking.',
    isActive: true,
  },

  // Maize (4)
  {
    cropSlug: 'maize',
    slug: 'maize-common-rust',
    name: 'Common Rust',
    nameKn: 'ಸಾಮಾನ್ಯ ತುಕ್ಕು ರೋಗ',
    nameHi: 'सामान्य रतुआ (रस्ट)',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Small cinnamon-brown oval pustules scattered on both upper and lower leaf surfaces that release powdery spores.',
    causes:
      'Puccinia sorghi fungus carried by wind in cool, humid growing conditions.',
    organicTreatment:
      'Remove severely rusted lower leaves on small plots; boost potassium nutrition to strengthen leaf tissue.',
    chemicalTreatment:
      'Apply Mancozeb 75% WP (2 g/L) or Propiconazole 25% EC (1 ml/L) if infection expands before tasseling.',
    prevention:
      'Plant rust-tolerant maize hybrids and avoid staggered overlapping sowing dates.',
    farmingAdvice:
      'Early-stage light pustules rarely cause yield loss; monitor closely prior to silking.',
    isActive: true,
  },
  {
    cropSlug: 'maize',
    slug: 'maize-northern-leaf-blight',
    name: 'Northern Corn Leaf Blight',
    nameKn: 'ಉತ್ತರ ಎಲೆ ಕಮರುವಿಕೆ',
    nameHi: 'उत्तरी मक्का पत्ती झुलसा',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Long cigar-shaped greyish-green to tan lesions running parallel to leaf veins, starting on lower leaves.',
    causes:
      'Exserohilum turcicum fungus favored by prolonged dew, moderate temperatures (18–27°C), and monocropping.',
    organicTreatment:
      'Incorporate Trichoderma-treated compost and destroy infected post-harvest crop residues.',
    chemicalTreatment:
      'Spray Mancozeb (2.5 g/L) or Azoxystrobin + Tebuconazole if lesions reach ear leaf before grain filling.',
    prevention:
      'Choose resistant hybrids and rotate maize with pulses (like red gram or soybean).',
    farmingAdvice:
      'Keep track of leaf wetness during post-monsoon cool evenings.',
    isActive: true,
  },
  {
    cropSlug: 'maize',
    slug: 'maize-gray-leaf-spot',
    name: 'Gray Leaf Spot',
    nameKn: 'ಬೂದು ಎಲೆ ಚುಕ್ಕೆ',
    nameHi: 'ग्रे लीफ स्पॉट',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Narrow rectangular tan-to-grey lesions strictly bounded by parallel leaf veins.',
    causes:
      'Cercospora zeae-maydis fungus surviving on crop stubble in warm humid fields.',
    organicTreatment:
      'Deep plough crop residue after harvest and promote vigorous balanced nutrition.',
    chemicalTreatment:
      'Use recommended Pyraclostrobin or Propiconazole spray if disease threatens the ear leaf.',
    prevention:
      'Rotate with non-host legume crops and plant tolerant hybrids.',
    farmingAdvice:
      'High plant density traps humidity — follow recommended 60 × 20 cm spacing.',
    isActive: true,
  },
  {
    cropSlug: 'maize',
    slug: 'maize-healthy',
    name: 'Healthy Maize Plant',
    nameKn: 'ಆರೋಗ್ಯಕರ ಮೆಕ್ಕೆಜೋಳ',
    nameHi: 'स्वस्थ मक्का का पौधा',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Broad vibrant green leaves, strong stalk, clean whorls, and healthy tassels without lesions.',
    causes:
      'Proper spacing, balanced NPK + zinc, and timely weeding.',
    organicTreatment:
      'Maintain organic soil health and beneficial insect habitats.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Inspect inner whorls regularly for early fall armyworm signs.',
    farmingAdvice:
      'Ensure soil moisture is adequate during tasseling and silking stages.',
    isActive: true,
  },

  // Cotton (4)
  {
    cropSlug: 'cotton',
    slug: 'cotton-bacterial-blight',
    name: 'Bacterial Blight',
    nameKn: 'ಬ್ಯಾಕ್ಟೀರಿಯಲ್ ಕಮರುವಿಕೆ',
    nameHi: 'कपास जीवाणु झुलसा',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Angular dark water-soaked spots bounded by leaf veins turning brown/black; black arm lesions on stems and boll rot.',
    causes:
      'Xanthomonas citri pv. malvacearum bacteria favored by high humidity, wind-driven rain, and infected seed.',
    organicTreatment:
      'Avoid excessive nitrogen; spray Pseudomonas fluorescens (10 g/L) and remove severely infected debris.',
    chemicalTreatment:
      'Spray Copper Oxychloride (2.5 g/L) under guidance of local agricultural officer.',
    prevention:
      'Use acid-delinted certified resistant seeds and rotate with cereals or pulses.',
    farmingAdvice:
      'Never save seed from blight-infected cotton fields.',
    isActive: true,
  },
  {
    cropSlug: 'cotton',
    slug: 'cotton-alternaria-leaf-spot',
    name: 'Alternaria Leaf Spot',
    nameKn: 'ಆಲ್ಟರ್ನೇರಿಯಾ ಎಲೆ ಚುಕ್ಕೆ',
    nameHi: 'ऑल्टरनेरिया पत्ती धब्बा',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Circular brown leaf spots with concentric target rings that may crack or drop out in dry weather.',
    causes:
      'Alternaria macrospora fungus intensified by potassium deficiency, late-season rain, and plant stress.',
    organicTreatment:
      'Apply neem oil (3 ml/L) and potassium-rich organic booster; clear weeds around bunds.',
    chemicalTreatment:
      'Spray Mancozeb (2 g/L) or Propiconazole (1 ml/L) at recommended label doses.',
    prevention:
      'Ensure balanced soil potassium and timely irrigation during boll development.',
    farmingAdvice:
      'Healthy vigorous foliage resists Alternaria far better than stressed plants.',
    isActive: true,
  },
  {
    cropSlug: 'cotton',
    slug: 'cotton-leaf-curl',
    name: 'Leaf Curl Symptoms',
    nameKn: 'ಎಲೆ ಸುರುಳಿ ರೋಗ ಲಕ್ಷಣ',
    nameHi: 'कपास पत्ती मोड़ लक्षण',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Upward or downward cupping/curling of leaves, thickened veins, leaf enations underneath, and stunted growth.',
    causes:
      'Cotton Leaf Curl Virus transmitted by whitefly (Bemisia tabaci) vectors.',
    organicTreatment:
      'Install 15–20 yellow sticky traps per acre, spray neem seed kernel extract (NSKE 5%) or neem oil (3 ml/L) to suppress whiteflies.',
    chemicalTreatment:
      'No chemical cures the virus itself; manage whitefly vectors with recommended targeted insecticides if threshold exceeded.',
    prevention:
      'Grow tolerant hybrids, sow timely before peak whitefly build-up, and eliminate alternate weed hosts.',
    farmingAdvice:
      'Protect natural predators like ladybirds and lacewings — avoid broad-spectrum pyrethroids early.',
    isActive: true,
  },
  {
    cropSlug: 'cotton',
    slug: 'cotton-healthy',
    name: 'Healthy Cotton Plant',
    nameKn: 'ಆರೋಗ್ಯಕರ ಹತ್ತಿ ಗಿಡ',
    nameHi: 'स्वस्थ कपास का पौधा',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Broad flat green leaves, clean petioles, healthy squares and uniform boll set.',
    causes:
      'Good drainage, balanced NPK, and integrated pest management.',
    organicTreatment:
      'Continue yellow sticky trap scouting and organic foliar support.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Check underside of leaves twice a week for whiteflies, aphids, and jassids.',
    farmingAdvice:
      'Avoid excessive irrigation during late boll-opening stage.',
    isActive: true,
  },

  // Ragi (4)
  {
    cropSlug: 'ragi',
    slug: 'ragi-blast-disease',
    name: 'Blast Disease',
    nameKn: 'ಬ್ಲಾಸ್ಟ್ ರೋಗ',
    nameHi: 'रागी ब्लास्ट रोग',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Combined foliage, stem, or panicle lesions causing browning, poor grain filling, and lodging under severe outbreaks.',
    causes:
      'Pyricularia grisea (Magnaporthe oryzae) fungus spreading in cool cloudy spells with heavy dew.',
    organicTreatment:
      'Seed treatment with Trichoderma viride or Pseudomonas fluorescens; avoid excess nitrogen top-dressing.',
    chemicalTreatment:
      'Spray Tricyclazole 75% WP (0.6 g/L) or Carbendazim (1 g/L) at recommended dose before flowering if severe.',
    prevention:
      'Select blast-tolerant Karnataka varieties (e.g., GPU-28, GPU-48, KMR-301) and sow at recommended time.',
    farmingAdvice:
      'Intercropping ragi with red gram helps break spore movement and boosts total farm income.',
    isActive: true,
  },
  {
    cropSlug: 'ragi',
    slug: 'ragi-leaf-blast',
    name: 'Leaf Blast',
    nameKn: 'ಎಲೆ ಬ್ಲಾಸ್ಟ್',
    nameHi: 'रागी पत्ती ब्लास्ट',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Spindle-shaped lesions with greyish centers and brown borders on young ragi leaves.',
    causes:
      'Fungal spores germinating rapidly when leaf wetness lasts over 8 hours in cool humid nights.',
    organicTreatment:
      'Spray Pseudomonas fluorescens (10 g/L) early and ensure good drainage.',
    chemicalTreatment:
      'Spray Tricyclazole 75% WP (0.6 g/L) or Edifenphos as recommended locally if lesions rapidly coalesce.',
    prevention:
      'Treat seeds prior to sowing and maintain moderate row spacing.',
    farmingAdvice:
      'Healthy early nutrition helps seedlings recover fast from minor leaf blast.',
    isActive: true,
  },
  {
    cropSlug: 'ragi',
    slug: 'ragi-neck-blast',
    name: 'Neck Blast',
    nameKn: 'ಕುತ್ತಿಗೆ ಬ್ಲಾಸ್ಟ್',
    nameHi: 'रागी गर्दन ब्लास्ट',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Dark brown-to-black lesion right below the finger millet earhead (neck), causing chaffy dry grains or snapped heads.',
    causes:
      'Late-stage Pyricularia grisea infection during heading and flowering in cool rainy weather.',
    organicTreatment:
      'Preventive spray of Pseudomonas fluorescens at boot leaf stage.',
    chemicalTreatment:
      'Targeted protective spray of Tricyclazole 75% WP (0.6 g/L) at 50% earhead emergence strictly per label advice.',
    prevention:
      'Use resistant varieties and avoid late-season heavy nitrogen application.',
    farmingAdvice:
      'Neck blast hits yield hardest — inspect earheads right as they emerge from the flag leaf.',
    isActive: true,
  },
  {
    cropSlug: 'ragi',
    slug: 'ragi-healthy',
    name: 'Healthy Ragi Plant',
    nameKn: 'ಆರೋಗ್ಯಕರ ರಾಗಿ ಬೆಳೆ',
    nameHi: 'स्वस्थ रागी का पौधा',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Clean slender green blades, strong nodes, and well-filled curving bronze-green finger heads.',
    causes:
      'Balanced nutrition, timely inter-cultivation, and well-drained red loam.',
    organicTreatment:
      'Continue organic compost and timely weeding.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Check Karnataka Raitha Siri portal for millet cultivation incentives.',
    farmingAdvice:
      'Harvest once earheads turn brownish and dry cleanly for safe storage.',
    isActive: true,
  },

  // Sugarcane (4)
  {
    cropSlug: 'sugarcane',
    slug: 'sugarcane-red-rot',
    name: 'Red Rot',
    nameKn: 'ಕೆಂಪು ಕೊಳೆ ರೋಗ',
    nameHi: 'गन्ना लाल सड़न',
    isHealthy: false,
    severity: 'high',
    symptoms:
      'Third or fourth leaf yellows and dries first; split cane reveals reddened internal pith with white transverse patches and alcoholic odor.',
    causes:
      'Colletotrichum falcatum fungus spread mainly through infected seed setts and stagnant flood irrigation.',
    organicTreatment:
      'Uproot and destroy infected clumps immediately; apply Trichoderma viride enriched organic manure in furrows.',
    chemicalTreatment:
      'No curative spray saves already infected stalks — treat healthy seed setts with recommended fungicide dip prior to planting.',
    prevention:
      'Plant certified disease-free setts from resistant varieties, drain waterlogged patches, and rotate crop for 1–2 seasons.',
    farmingAdvice:
      'Never reuse planting setts from a field with even a few red-rot stools.',
    isActive: true,
  },
  {
    cropSlug: 'sugarcane',
    slug: 'sugarcane-smut',
    name: 'Smut',
    nameKn: 'ಕಾಡಿಗೆ ರೋಗ (ಸ್ಮಟ್)',
    nameHi: 'गन्ना कंडुआ (स्मट)',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Distinctive long black whip-like fungal structure emerging from the growing point, accompanied by thin grassy tillers.',
    causes:
      'Sporisorium scitamineum fungus transmitted via infected seed setts and windborne black spores.',
    organicTreatment:
      'Carefully cover black whips with a cloth bag before cutting and remove whole infected clumps to prevent spore burst.',
    chemicalTreatment:
      'Hot water treatment (50°C for 30 min) or recommended sett fungicide dip before planting new crops.',
    prevention:
      'Use certified smut-resistant varieties and avoid repeated ratoon cropping in infected fields.',
    farmingAdvice:
      'Early rogueing protects neighboring healthy stalks before whips rupture.',
    isActive: true,
  },
  {
    cropSlug: 'sugarcane',
    slug: 'sugarcane-red-stripe',
    name: 'Red Stripe',
    nameKn: 'ಕೆಂಪು ಪಟ್ಟಿ ರೋಗ',
    nameHi: 'गन्ना लाल धारी',
    isHealthy: false,
    severity: 'moderate',
    symptoms:
      'Long narrow water-soaked stripes turning reddish-brown parallel to leaf midrib; top rot can occur in severe wet spells.',
    causes:
      'Acidovorax avenae bacterial pathogen spreading in warm, rainy, humid periods with high nitrogen.',
    organicTreatment:
      'Avoid excessive urea, clear blocked drainage channels, and strip heavily diseased lower leaves.',
    chemicalTreatment:
      'Bactericide spray rarely required for minor stripes; consult RSK if top-rot advances.',
    prevention:
      'Maintain wide paired-row spacing for wind circulation and balanced potash.',
    farmingAdvice:
      'Crop normally recovers once hot dry weather resumes if growing point stays intact.',
    isActive: true,
  },
  {
    cropSlug: 'sugarcane',
    slug: 'sugarcane-healthy',
    name: 'Healthy Sugarcane',
    nameKn: 'ಆರೋಗ್ಯಕರ ಕಬ್ಬು ಬೆಳೆ',
    nameHi: 'स्वस्थ गन्ने की फसल',
    isHealthy: true,
    severity: 'none',
    symptoms:
      'Tall sturdy canes with lush dark green arching leaves, tight leaf sheaths, and firm pale-ivory inner pith.',
    causes:
      'Disease-free setts, paired-row drip irrigation, and timely earthing up.',
    organicTreatment:
      'Continue trash mulching and bio-fertilizer support.',
    chemicalTreatment: 'No chemical treatment required.',
    prevention:
      'Inspect cane stalks periodically for internode borers and drainage issues.',
    farmingAdvice:
      'Schedule harvest based on brix reading and sugar mill timing.',
    isActive: true,
  },
];

export interface SeedCropsResult {
  skipped?: boolean;
  cropsEnsured: number;
  diseasesEnsured: number;
  error?: string;
}

export async function seedCoreCropsAndDiseases(options?: {
  onlyTcp?: boolean;
}): Promise<SeedCropsResult> {
  const meta = getDbConnectionMeta();

  if (options?.onlyTcp && meta.isUnixSocket) {
    return { skipped: true, cropsEnsured: 0, diseasesEnsured: 0 };
  }

  try {
    await db
      .insert(supportedCrops)
      .values(CORE_CROPS)
      .onConflictDoNothing({ target: supportedCrops.slug });

    const targetSlugs = CORE_CROPS.map((c) => c.slug);
    const existingCrops = await db
      .select({ id: supportedCrops.id, slug: supportedCrops.slug })
      .from(supportedCrops)
      .where(inArray(supportedCrops.slug, targetSlugs));

    const cropIdBySlug = new Map(existingCrops.map((row) => [row.slug, row.id]));

    const diseaseRows = CORE_DISEASES.flatMap((disease) => {
      const cropId = cropIdBySlug.get(disease.cropSlug);
      if (!cropId) return [];
      return [
        {
          cropId,
          slug: disease.slug,
          name: disease.name,
          nameKn: disease.nameKn,
          nameHi: disease.nameHi,
          isHealthy: disease.isHealthy,
          severity: disease.severity,
          symptoms: disease.symptoms,
          causes: disease.causes,
          organicTreatment: disease.organicTreatment,
          chemicalTreatment: disease.chemicalTreatment,
          prevention: disease.prevention,
          farmingAdvice: disease.farmingAdvice,
          isActive: disease.isActive,
        },
      ];
    });

    if (diseaseRows.length > 0) {
      await db
        .insert(cropDiseases)
        .values(diseaseRows)
        .onConflictDoNothing({ target: cropDiseases.slug });
    }

    console.log(
      `Core crops & diseases verified (mode=${meta.mode}, crops=${existingCrops.length}, diseases=${diseaseRows.length}).`,
    );

    return {
      cropsEnsured: existingCrops.length,
      diseasesEnsured: diseaseRows.length,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Core crop seed warning (mode=${meta.mode}):`, message);
    return {
      cropsEnsured: 0,
      diseasesEnsured: 0,
      error: message,
    };
  }
}
