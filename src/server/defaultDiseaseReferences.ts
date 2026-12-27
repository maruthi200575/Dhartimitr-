import type { DiseaseReferenceEntry } from '../types/dartimitr.ts';

const BUILTIN_UPDATED_AT = '2026-12-27T00:00:00.000Z';

/**
 * Curated, real-photo (non-AI) disease reference defaults for the 5 requested crops:
 * Rice, Maize, Cotton, Ragi, and Sugarcane (21 exact live database slugs).
 *
 * Photos are stored locally under /public/assets/disease-refs/ as compact progressive JPEGs
 * sourced from Wikimedia Commons (USDA-ARS / Bugwood) and TNAU Agritech Portal for fast,
 * zero-CORS, offline/WebView-reliable loading.
 *
 * Tomato is intentionally left unpopulated so Admin can customize it freely.
 * Admins can override, add/replace photos, or clear any entry below from the Admin portal.
 */
export const DEFAULT_DISEASE_REFERENCES: Record<string, DiseaseReferenceEntry> = {
  // --- RICE (5) ---
  'rice-bacterial-leaf-blight': {
    diseaseSlug: 'rice-bacterial-leaf-blight',
    cropSlug: 'rice',
    diseaseName: 'Bacterial Leaf Blight',
    visualCue:
      'Long wavy pale-yellow to straw-white streaks spreading down from the leaf tip along the margins — unlike Blast’s separate diamond spots or Brown Spot’s oval dots.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/rice-bacterial-leaf-blight.jpg',
        caption: 'Wavy yellow-white streaks along rice leaf edges (USDA/Bugwood real field photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'rice-brown-spot': {
    diseaseSlug: 'rice-brown-spot',
    cropSlug: 'rice',
    diseaseName: 'Brown Spot',
    visualCue:
      'Small oval to circular dark-brown sesame-seed-like spots scattered across the leaf with a light gray center and faint yellow halo — lacks the pointed diamond tips of Rice Blast.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/rice-brown-spot.jpg',
        caption: 'Oval brown spots with gray centers on rice leaf (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'rice-leaf-blast': {
    diseaseSlug: 'rice-leaf-blast',
    cropSlug: 'rice',
    diseaseName: 'Leaf Blast',
    visualCue:
      'Spindle- or diamond-shaped lesions pointed at both ends with a pale gray/ashy center and dark reddish-brown border — distinct from Brown Spot’s rounded dots and BLB’s edge streaks.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/rice-leaf-blast.jpg',
        caption: 'Spindle/diamond lesion with gray center and dark border (USDA-ARS real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'rice-sheath-blight': {
    diseaseSlug: 'rice-sheath-blight',
    cropSlug: 'rice',
    diseaseName: 'Sheath Blight',
    visualCue:
      'Large irregular greenish-gray to straw-white blotches with a distinct dark-brown wavy margin, typically starting on the lower leaf sheath near the waterline and moving upward.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/rice-sheath-blight.jpg',
        caption: 'Irregular straw-colored blotch with dark wavy border (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'rice-healthy': {
    diseaseSlug: 'rice-healthy',
    cropSlug: 'rice',
    diseaseName: 'Healthy Rice',
    visualCue:
      'Uniform bright-green upright leaves with smooth, intact edges and clean leaf sheaths free of diamond spots, brown dots, wavy yellow streaks, or waterline blotches.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/rice-healthy.jpg',
        caption: 'Healthy green rice plants in paddy field (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },

  // --- MAIZE (4) ---
  'maize-common-rust': {
    diseaseSlug: 'maize-common-rust',
    cropSlug: 'maize',
    diseaseName: 'Common Rust',
    visualCue:
      'Small raised, elongated cinnamon-brown to rusty-orange powdery pustules scattered on both upper and lower leaf surfaces — wipes orange dust on fingers, unlike flat leaf blights.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/maize-common-rust.jpg',
        caption: 'Raised cinnamon-brown powdery pustules on maize leaf (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'maize-gray-leaf-spot': {
    diseaseSlug: 'maize-gray-leaf-spot',
    cropSlug: 'maize',
    diseaseName: 'Gray Leaf Spot',
    visualCue:
      'Narrow rectangular gray-to-tan lesions sharply bounded by parallel leaf veins with straight squared-off edges — much narrower and boxier than Northern Leaf Blight’s large cigar blotches.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/maize-gray-leaf-spot.jpg',
        caption: 'Rectangular tan lesions bounded by parallel veins (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'maize-northern-leaf-blight': {
    diseaseSlug: 'maize-northern-leaf-blight',
    cropSlug: 'maize',
    diseaseName: 'Northern Leaf Blight',
    visualCue:
      'Large, long (5–15 cm) cigar-shaped grayish-green to tan lesions that taper at both ends and cross over minor leaf veins — far bigger than Gray Leaf Spot’s thin rectangles.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/maize-northern-leaf-blight.jpg',
        caption: 'Long cigar-shaped gray-tan blight lesions on maize leaves (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'maize-healthy': {
    diseaseSlug: 'maize-healthy',
    cropSlug: 'maize',
    diseaseName: 'Healthy Maize',
    visualCue:
      'Clean, deep-green broad parallel-veined leaves and firm green stalk free of powdery rust pustules, boxy tan streaks, or large cigar-shaped dead patches.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/maize-healthy.jpg',
        caption: 'Healthy green maize stalk and leaf collar (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },

  // --- COTTON (4) ---
  'cotton-alternaria-leaf-spot': {
    diseaseSlug: 'cotton-alternaria-leaf-spot',
    cropSlug: 'cotton',
    diseaseName: 'Alternaria Leaf Spot',
    visualCue:
      'Round to irregular brown-to-gray spots often showing faint concentric target-like rings and dark purplish margins; older centers become brittle and may crack or drop out.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/cotton-alternaria-leaf-spot.jpg',
        caption: 'Brown-to-gray circular necrotic spots on cotton leaf (TNAU Agritech real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'cotton-bacterial-blight': {
    diseaseSlug: 'cotton-bacterial-blight',
    cropSlug: 'cotton',
    diseaseName: 'Bacterial Blight',
    visualCue:
      'Sharp angular, water-soaked dark-green to black spots strictly bordered by minor leaf veins (angular mosaic pattern), sometimes spreading as dark streaks along major veins.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/cotton-bacterial-blight.jpg',
        caption: 'Angular vein-bounded dark spots on cotton leaf underside (TNAU Agritech real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'cotton-leaf-curl': {
    diseaseSlug: 'cotton-leaf-curl',
    cropSlug: 'cotton',
    diseaseName: 'Cotton Leaf Curl',
    visualCue:
      'Severe upward or downward leaf curling, crinkling, and thickened dark-green veins on the underside, often accompanied by small cup-like outgrowths (enations) and stunted top growth — no fungal spots.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/cotton-leaf-curl.jpg',
        caption: 'Curled, crinkled cotton leaves with thickened veins (real field photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'cotton-healthy': {
    diseaseSlug: 'cotton-healthy',
    cropSlug: 'cotton',
    diseaseName: 'Healthy Cotton',
    visualCue:
      'Flat, evenly lobed deep-green leaves with smooth surfaces, normal vein thickness, and spotless foliage surrounding healthy green squares, flowers, or bolls.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/cotton-healthy.jpg',
        caption: 'Healthy flat green cotton leaves, flower, and boll (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },

  // --- RAGI (4) ---
  'ragi-blast-disease': {
    diseaseSlug: 'ragi-blast-disease',
    cropSlug: 'ragi',
    diseaseName: 'Ragi Blast Disease',
    visualCue:
      'Combined blasting symptoms across finger millet foliage and earheads: pale ash-centered spindle spots on leaves plus shriveled, bleached, or dark-brown grain fingers with poorly filled seeds.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/ragi-blast-disease.jpg',
        caption: 'Blasted brownish-gray finger millet earheads (TNAU Agritech real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'ragi-leaf-blast': {
    diseaseSlug: 'ragi-leaf-blast',
    cropSlug: 'ragi',
    diseaseName: 'Ragi Leaf Blast',
    visualCue:
      'Narrow diamond- or spindle-shaped lesions on leaf blades with gray-white centers and dark reddish-brown pointed margins; heavy infection dries leaves into a scorched burnt look while earheads remain separate.',
    // No separate verified real leaf-only ragi blast photo was available; kept empty so Admin can upload one.
    photos: [],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'ragi-neck-blast': {
    diseaseSlug: 'ragi-neck-blast',
    cropSlug: 'ragi',
    diseaseName: 'Ragi Neck Blast',
    visualCue:
      'Dark-brown to black necrotic ring right at the neck/stem base immediately beneath the earhead, causing the curved finger head to droop, snap, bleach, and carry chaffy empty grains.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/ragi-neck-blast.jpg',
        caption: 'Discolored neck and bleached drooping earhead in ragi (TNAU Agritech real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'ragi-healthy': {
    diseaseSlug: 'ragi-healthy',
    cropSlug: 'ragi',
    diseaseName: 'Healthy Ragi',
    visualCue:
      'Sturdy green stems, upright clean narrow grass-like leaves free of gray-centered diamond spots, and firm full finger millet panicles without blackened neck rings or shriveled spikes.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/ragi-healthy.jpg',
        caption: 'Healthy full finger millet (ragi) earheads (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },

  // --- SUGARCANE (4) ---
  'sugarcane-red-rot': {
    diseaseSlug: 'sugarcane-red-rot',
    cropSlug: 'sugarcane',
    diseaseName: 'Red Rot',
    visualCue:
      'Bright red elongated lesions running directly along the pale leaf midrib, plus internal split-stalk pith turning dull red with white crosswise patches and a sour alcoholic smell.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/sugarcane-red-rot.jpg',
        caption: 'Classic red elongated lesion along sugarcane leaf midrib (TNAU Agritech real photo)',
      },
      {
        imageUrl: '/assets/disease-refs/sugarcane-red-rot-stalk.jpg',
        caption: 'Split sugarcane stalk showing internal red pith rot (TNAU Agritech real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'sugarcane-red-stripe': {
    diseaseSlug: 'sugarcane-red-stripe',
    cropSlug: 'sugarcane',
    diseaseName: 'Red Stripe',
    visualCue:
      'Very thin (0.5–1 mm), long narrow reddish-brown parallel stripes concentrated on the lower half of young green leaf blades (NOT thick lesions on the central midrib like Red Rot).',
    // No clean verified real field photo of sugarcane red stripe was available without wrong-disease risk.
    photos: [],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'sugarcane-smut': {
    diseaseSlug: 'sugarcane-smut',
    cropSlug: 'sugarcane',
    diseaseName: 'Sugarcane Smut',
    visualCue:
      'Unmistakable long, slender, curved black whip-like shoot emerging from the central growing tip, dusted with sooty black spores and accompanied by thin grassy side tillers.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/sugarcane-smut.jpg',
        caption: 'Curved black whip-like smut shoot on sugarcane (USDA/Bugwood real field photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
  'sugarcane-healthy': {
    diseaseSlug: 'sugarcane-healthy',
    cropSlug: 'sugarcane',
    diseaseName: 'Healthy Sugarcane',
    visualCue:
      'Crisp emerald-green ribbon leaves with a clean creamy-white spotless midrib, no thin red parallel streaks, and no black whip shoots emerging from the central spindle.',
    photos: [
      {
        imageUrl: '/assets/disease-refs/sugarcane-healthy.jpg',
        caption: 'Healthy green sugarcane leaf with clean white midrib (Wikimedia Commons real photo)',
      },
    ],
    updatedAt: BUILTIN_UPDATED_AT,
  },
};
