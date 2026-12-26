import { inArray } from 'drizzle-orm';
import { db, getDbConnectionMeta } from './index.ts';
import { governmentSchemes } from './schema.ts';

interface SeedScheme {
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  scope: 'central' | 'karnataka';
  description: string;
  eligibility: string;
  benefits: string;
  requiredDocuments: string;
  applicationProcedure: string;
  officialUrl: string;
  lastVerifiedDate: string;
  isPublished: boolean;
}

const OFFICIAL_SCHEMES: SeedScheme[] = [
  // --- Central Government Schemes (10) ---
  {
    slug: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    nameKn: 'ಪಿಎಂ-ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ',
    nameHi: 'पीएम-किसान सम्मान निधि',
    scope: 'central',
    description:
      'Central sector income-support scheme delivering direct financial assistance to eligible landholding farmer families across India.',
    eligibility:
      'All landholding farmer families with cultivable land in their names. Excludes institutional landholders, income taxpayers, serving/retired government employees (non-MTS), and professionals.',
    benefits:
      'INR 6,000 per year transferred directly to Aadhaar-linked bank accounts in three equal installments of INR 2,000 every four months.',
    requiredDocuments:
      'Aadhaar card, bank passbook linked to Aadhaar, land ownership records (RTC/Pahani), and mobile number for e-KYC.',
    applicationProcedure:
      'Register or update e-KYC on the official PM-KISAN portal (or FRUITS portal in Karnataka) or visit the nearest Common Service Centre (CSC) or Raitha Samparka Kendra.',
    officialUrl: 'https://pmkisan.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'pmfby',
    name: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    nameKn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ',
    nameHi: 'प्रधानमंत्री फसल बीमा योजना',
    scope: 'central',
    description:
      'Comprehensive crop insurance scheme protecting farmers against yield loss from natural calamities, pests, and diseases from sowing to post-harvest.',
    eligibility:
      'All farmers growing notified crops in notified areas, including sharecroppers and tenant farmers. Voluntary for non-loanee farmers.',
    benefits:
      'Subsidized crop insurance with maximum farmer premium of 2% for Kharif crops, 1.5% for Rabi crops, and 5% for commercial/horticultural crops.',
    requiredDocuments:
      'Aadhaar card, land record (RTC/Pahani) or tenancy agreement, sowing certificate, and bank account details.',
    applicationProcedure:
      'Apply online at pmfby.gov.in, via your bank branch, CSC, or authorized insurance portal before seasonal cut-off dates.',
    officialUrl: 'https://pmfby.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'kcc',
    name: 'Kisan Credit Card (KCC)',
    nameKn: 'ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್',
    nameHi: 'किसान क्रेडिट कार्ड',
    scope: 'central',
    description:
      'Timely formal credit scheme enabling farmers to purchase seeds, fertilizers, pesticides, and meet short-term cultivation needs without predatory debt.',
    eligibility:
      'Individual or joint owner-cultivators, tenant farmers, oral lessees, sharecroppers, and allied dairy/fisheries farmers.',
    benefits:
      'Short-term crop credit with interest subvention bringing effective rate to 4% per annum on prompt repayment up to INR 3 lakh; collateral-free up to INR 2 lakh.',
    requiredDocuments:
      'Aadhaar/ID proof, address proof, land records (RTC/Pahani), passport photo, and existing bank account details.',
    applicationProcedure:
      'Apply through JanSamarth portal, commercial/cooperative bank branches, or Regional Rural Banks.',
    officialUrl: 'https://www.jansamarth.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'soil-health-card',
    name: 'Soil Health Card Scheme',
    nameKn: 'ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಯೋಜನೆ',
    nameHi: 'मृदा स्वास्थ्य कार्ड योजना',
    scope: 'central',
    description:
      'Provides farmers with detailed nutrient analysis of their farmland soil and crop-specific fertilizer recommendations.',
    eligibility: 'All farmers across India owning cultivable land.',
    benefits:
      'Free soil testing report covering 12 macro, micro, and physical soil parameters with tailored NPK and amendment advice every 3 years.',
    requiredDocuments: 'Aadhaar card, land survey number (RTC), and contact number.',
    applicationProcedure:
      'Submit soil sample request through your local Raitha Samparka Kendra (RSK), soil testing lab, or track cards at the Soil Health portal.',
    officialUrl: 'https://soilhealth.dac.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'pmksy',
    name: 'PMKSY (Per Drop More Crop)',
    nameKn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಕೃಷಿ ಸಿಂಚಾಯಿ ಯೋಜನೆ',
    nameHi: 'प्रधानमंत्री कृषि सिंचाई योजना',
    scope: 'central',
    description:
      'Micro-irrigation and water conservation initiative promoting drip and sprinkler irrigation systems to maximize water-use efficiency.',
    eligibility:
      'All farmers and rural groups seeking water-saving drip or sprinkler irrigation or farm water harvesting.',
    benefits:
      'Capital subsidies for installing drip/sprinkler equipment and support for farm ponds and groundwater recharge structures.',
    requiredDocuments:
      'Aadhaar card, FRUITS Farmer ID (FID in Karnataka), RTC/land record, bank passbook, and irrigation quotation.',
    applicationProcedure:
      'Register on the state agriculture portal (Raita Mitra / FRUITS) or apply at the local Raitha Samparka Kendra / Horticulture office.',
    officialUrl: 'https://pmksy.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    nameKn: 'ಇ-ನ್ಯಾಮ್ (ರಾಷ್ಟ್ರೀಯ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ)',
    nameHi: 'ई-नाम (राष्ट्रीय कृषि बाजार)',
    scope: 'central',
    description:
      'Pan-India electronic trading portal networking existing APMC mandis to create a unified national market for transparent price discovery of farm produce.',
    eligibility:
      'Farmers, Farmer Producer Organizations (FPOs), licensed traders, and commission agents registered with participating APMC mandis.',
    benefits:
      'Transparent online auctioning across linked mandis, real-time assaying support, competitive bidding, and direct digital payment to farmer bank accounts.',
    requiredDocuments:
      'Aadhaar card or valid photo ID, bank passbook with IFSC code, mobile number, and passport-size photograph.',
    applicationProcedure:
      'Register free online at enam.gov.in or at the e-NAM registration desk of any participating APMC mandi.',
    officialUrl: 'https://enam.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'pm-kusum',
    name: 'PM-KUSUM (Solar Agricultural Pumps)',
    nameKn: 'ಪಿಎಂ-ಕುಸುಮ್ (ಸೌರ ಕೃಷಿ ಪಂಪ್ ಯೋಜನೆ)',
    nameHi: 'पीएम-कुसुम (सौर कृषि पंप योजना)',
    scope: 'central',
    description:
      'Central scheme supporting solar water pumps and solarization of grid-connected agricultural feeders to cut diesel and electricity expenses.',
    eligibility:
      'Individual farmers, groups of farmers, cooperatives, panchayats, and FPOs owning agricultural land.',
    benefits:
      'Government subsidy support on standalone solar irrigation pumps and solarization of existing electric pumps, plus extra income from selling surplus power.',
    requiredDocuments:
      'Aadhaar card, land ownership document (RTC/Pahani), bank account passbook, and existing electricity connection details (for solarization).',
    applicationProcedure:
      'Apply only through the official state renewable energy agency portal linked from pmkusum.mnre.gov.in when state tenders open.',
    officialUrl: 'https://pmkusum.mnre.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'pkvy',
    name: 'PKVY (Paramparagat Krishi Vikas Yojana)',
    nameKn: 'ಪರಂಪರಾಗತ ಕೃಷಿ ವಿಕಾಸ ಯೋಜನೆ',
    nameHi: 'परम्परागत कृषि विकास योजना',
    scope: 'central',
    description:
      'Promotes chemical-free organic farming through cluster-based adoption, organic input support, certification, and direct market linkage.',
    eligibility:
      'Groups or clusters of farmers practicing or transitioning to organic farming on contiguous farmland through state implementing agencies.',
    benefits:
      'Financial assistance per hectare over a three-year cycle covering organic inputs, training, PGS-India organic certification, packaging, and marketing.',
    requiredDocuments:
      'Aadhaar card, land records (RTC/Pahani), bank passbook, and cluster enrollment details via local agriculture department.',
    applicationProcedure:
      'Join or form a farmer cluster through your local Raitha Samparka Kendra / District Agriculture Office and register on the PGS-India portal.',
    officialUrl: 'https://pgsindia-ncof.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'aif',
    name: 'Agriculture Infrastructure Fund (AIF)',
    nameKn: 'ಕೃಷಿ ಮೂಲಸೌಕರ್ಯ ನಿಧಿ (AIF)',
    nameHi: 'कृषि अवसंरचना कोष (AIF)',
    scope: 'central',
    description:
      'Medium-to-long-term debt financing facility for post-harvest management infrastructure such as warehouses, cold storages, sorting units, and primary processing centers.',
    eligibility:
      'Farmers, FPOs, PACS, agri-entrepreneurs, startups, marketing cooperatives, and self-help groups.',
    benefits:
      '3% per annum interest subvention on loans up to INR 2 crore for up to 7 years, plus credit guarantee coverage for eligible projects.',
    requiredDocuments:
      'Detailed project report (DPR), land/lease document, KYC/Aadhaar, bank account details, and registration proof (for FPOs/companies).',
    applicationProcedure:
      'Submit an online application with your project proposal at agriinfra.dac.gov.in for bank sanction and verification.',
    officialUrl: 'https://agriinfra.dac.gov.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'pm-kmy',
    name: 'PM-KMY (Pradhan Mantri Kisan Maandhan Yojana)',
    nameKn: 'ಪಿಎಂ-ಕಿಸಾನ್ ಮಾನಧನ್ ಪಿಂಚಣಿ ಯೋಜನೆ',
    nameHi: 'पीएम-किसान मानधन योजना',
    scope: 'central',
    description:
      'Voluntary and contributory old-age pension scheme providing financial security to small and marginal farmers after reaching 60 years of age.',
    eligibility:
      'Small and marginal farmers aged 18 to 40 years holding cultivable land up to 2 hectares and not covered under other statutory social security pension schemes.',
    benefits:
      'Assured monthly pension of INR 3,000 after attaining 60 years of age, with equal monthly contribution matched by the Government of India.',
    requiredDocuments:
      'Aadhaar card, savings bank account passbook or Jan-Dhan account details, and PM-KISAN ID (if opting for auto-debit from PM-KISAN).',
    applicationProcedure:
      'Enroll online via maandhan.in or visit the nearest Common Service Centre (CSC) with Aadhaar and bank passbook.',
    officialUrl: 'https://maandhan.in',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },

  // --- Karnataka State Government Schemes (4) ---
  {
    slug: 'raitha-siri',
    name: 'Karnataka Raitha Siri Scheme',
    nameKn: 'ರೈತ ಸಿರಿ ಯೋಜನೆ',
    nameHi: 'कर्नाटक रैत सिरी योजना',
    scope: 'karnataka',
    description:
      'Karnataka state incentive encouraging farmers to cultivate traditional minor millets (including Ragi/nutri-cereals) for climate resilience and water conservation.',
    eligibility:
      'Karnataka farmers cultivating eligible millet crops registered with verified land records on the FRUITS portal.',
    benefits:
      'Direct Benefit Transfer financial incentive up to INR 10,000 per hectare (for up to 2 hectares) as per annual state department guidelines.',
    requiredDocuments:
      'FRUITS Farmer ID (FID), Aadhaar card, Bhoomi RTC showing millet cultivation, and Aadhaar-seeded bank account.',
    applicationProcedure:
      'Ensure crop survey and FRUITS e-KYC are completed through your village accountant or local Raitha Samparka Kendra (RSK); track updates on Raita Mitra.',
    officialUrl: 'https://raitamitra.karnataka.gov.in/',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'krishi-bhagya',
    name: 'Karnataka Krishi Bhagya Scheme',
    nameKn: 'ಕೃಷಿ ಭಾಗ್ಯ ಯೋಜನೆ',
    nameHi: 'कर्नाटक कृषि भाग्य योजना',
    scope: 'karnataka',
    description:
      'Flagship Karnataka dryland farming program supporting rainwater harvesting farm ponds (Krishi Honda), polythene lining, diesel pump sets, and micro-irrigation.',
    eligibility:
      'Eligible dryland farmers across notified Karnataka taluks registered under the FRUITS portal.',
    benefits:
      'Substantial state subsidies on farm pond construction, pond lining, shade nets, and sprinkler/drip irrigation units.',
    requiredDocuments:
      'FRUITS Farmer ID (FID), Aadhaar card, Bhoomi RTC, caste certificate (if applicable), and bank account details.',
    applicationProcedure:
      'Submit application at your local Raitha Samparka Kendra (RSK) when taluk quotas open via the Raita Mitra portal.',
    officialUrl: 'https://fruits.karnataka.gov.in/',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'krishi-yantra-dhare',
    name: 'Karnataka Krishi Yantra Dhare',
    nameKn: 'ಕೃಷಿ ಯಂತ್ರಧಾರೆ ಯೋಜನೆ',
    nameHi: 'कर्नाटक कृषि यंत्र धारे योजना',
    scope: 'karnataka',
    description:
      'State custom hiring center (CHC) network providing tractors, tillers, seed drills, sprayers, and harvesters on affordable hourly rental to small and marginal farmers.',
    eligibility:
      'All small, marginal, and general category farmers across Karnataka hoblis where Krishi Yantra Dhare centers operate.',
    benefits:
      'Subsidized rental access to modern farm mechanization equipment without the heavy cost of purchasing machinery.',
    requiredDocuments:
      'FRUITS Farmer ID (FID), Aadhaar card, and basic land/contact details at the hobli center.',
    applicationProcedure:
      'Book equipment through your nearest hobli Krishi Yantra Dhare center or inquire via your local Raitha Samparka Kendra (RSK) and Raita Mitra portal.',
    officialUrl: 'https://raitamitra.karnataka.gov.in/',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
  {
    slug: 'raitha-vidya-nidhi',
    name: 'Karnataka Raitha Vidya Nidhi Scholarship',
    nameKn: 'ರೈತ ವಿದ್ಯಾನಿಧಿ ವಿದ್ಯಾರ್ಥಿವೇತನ',
    nameHi: 'कर्नाटक रैत विद्या निधि छात्रवृत्ति',
    scope: 'karnataka',
    description:
      'Direct scholarship program supporting higher education for children of Karnataka farmers enrolled in PUC, ITI, Diploma, Degree, and Postgraduate courses.',
    eligibility:
      'Students whose parents hold cultivable agricultural land in Karnataka registered under the FRUITS portal and are enrolled in recognized institutions.',
    benefits:
      'Annual direct benefit transfer scholarship amount varying by course level and gender to help cover tuition and academic expenses.',
    requiredDocuments:
      'Student Aadhaar card, college/school admission ID, parent FRUITS Farmer ID (FID), Bhoomi RTC, and Aadhaar-linked bank account.',
    applicationProcedure:
      'Apply online through the Karnataka State Scholarship Portal (SSP) using your student credentials and parent FRUITS ID.',
    officialUrl: 'https://ssp.postmatric.karnataka.gov.in/',
    lastVerifiedDate: '2026-12-01',
    isPublished: true,
  },
];

export interface SeedSchemesResult {
  skipped?: boolean;
  schemesEnsured: number;
  error?: string;
}

export async function seedOfficialSchemes(options?: {
  onlyTcp?: boolean;
}): Promise<SeedSchemesResult> {
  const meta = getDbConnectionMeta();

  if (options?.onlyTcp && meta.isUnixSocket) {
    return { skipped: true, schemesEnsured: 0 };
  }

  try {
    await db
      .insert(governmentSchemes)
      .values(OFFICIAL_SCHEMES)
      .onConflictDoNothing({ target: governmentSchemes.slug });

    const targetSlugs = OFFICIAL_SCHEMES.map((s) => s.slug);
    const existing = await db
      .select({ id: governmentSchemes.id })
      .from(governmentSchemes)
      .where(inArray(governmentSchemes.slug, targetSlugs));

    console.log(
      `Official government schemes verified (mode=${meta.mode}, schemes=${existing.length}).`,
    );

    return { schemesEnsured: existing.length };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Official schemes seed warning (mode=${meta.mode}):`, message);
    return { schemesEnsured: 0, error: message };
  }
}
