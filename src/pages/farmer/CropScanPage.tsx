import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  X,
  RefreshCw,
  Image as ImageIcon,
  Sun,
  Focus,
  Leaf,
} from 'lucide-react';
import { ErrorBanner } from '../../components/common/States.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  Crop,
  CropScan,
  DiseaseReferenceEntry,
  Language,
} from '../../types/dartimitr.ts';
import { compressImageToDataUrl, formatDate } from '../../utils/format.ts';

const GUIDE_LEAF_IMG = '/src/assets/images/crop_tomato_vine_1798057152215.jpg';

const SCAN_COPY: Record<
  Language,
  {
    captureBtn: string;
    galleryBtn: string;
    retakeBtn: string;
    snapBtn: string;
    switchCam: string;
    camTitle: string;
    camHint: string;
    camDenied: string;
    useNativeCam: string;
    readyLabel: string;
    guideTitle: string;
    guideSubtitle: string;
    tip1: string;
    tip2: string;
    tip3: string;
    supportedNote: string;
  }
> = {
  en: {
    captureBtn: 'Capture Photo',
    galleryBtn: 'Choose from Gallery',
    retakeBtn: 'Retake Photo',
    snapBtn: 'Snap Leaf Photo',
    switchCam: 'Switch Camera',
    camTitle: 'Live Leaf Camera',
    camHint: 'Place the affected crop leaf inside the frame in clear daylight.',
    camDenied: 'Camera access was unavailable or denied. Try the device camera option or choose a photo from your gallery.',
    useNativeCam: 'Open Device Camera',
    readyLabel: 'Ready for analysis',
    guideTitle: 'How to Take a Clear Leaf Photo',
    guideSubtitle: 'Follow these quick tips for accurate AI diagnosis across Rice, Tomato, Maize, Cotton, Ragi, and Sugarcane.',
    tip1: 'Natural daylight — avoid dark shadows or flash glare.',
    tip2: 'Hold steady and keep one leaf in sharp focus.',
    tip3: 'Include both healthy tissue and visible spots or curl.',
    supportedNote: 'Only our 6 supported crops (Rice, Tomato, Maize, Cotton, Ragi, Sugarcane) are diagnosed. Borderline photos show the closest match with a clear caution note.',
  },
  kn: {
    captureBtn: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    galleryBtn: 'ಗ್ಯಾಲರಿಯಿಂದ ಆರಿಸಿ',
    retakeBtn: 'ಮತ್ತೆ ತೆಗೆಯಿರಿ',
    snapBtn: 'ಎಲೆ ಫೋಟೋ ಕ್ಲಿಕ್ ಮಾಡಿ',
    switchCam: 'ಕ್ಯಾಮೆರಾ ಬದಲಿಸಿ',
    camTitle: 'ಲೈವ್ ಎಲೆ ಕ್ಯಾಮೆರಾ',
    camHint: 'ಸ್ಪಷ್ಟ ಬೆಳಕಿನಲ್ಲಿ ಎಲೆಯನ್ನು ಚೌಕಟ್ಟಿನ ಒಳಗೆ ಇರಿಸಿ.',
    camDenied: 'ಕ್ಯಾಮೆರಾ ಪ್ರವೇಶ ಲಭ್ಯವಿಲ್ಲ. ಸಾಧನದ ಕ್ಯಾಮೆರಾ ಅಥವಾ ಗ್ಯಾಲರಿಯಿಂದ ಆರಿಸಿ.',
    useNativeCam: 'ಸಾಧನದ ಕ್ಯಾಮೆರಾ ತೆರೆಯಿರಿ',
    readyLabel: 'ವಿಶ್ಲೇಷಣೆಗೆ ಸಿದ್ಧ',
    guideTitle: 'ಸ್ಪಷ್ಟ ಎಲೆ ಫೋಟೋ ತೆಗೆಯುವ ವಿಧಾನ',
    guideSubtitle: 'ಭತ್ತ, ಟೊಮೆಟೊ, ಮೆಕ್ಕೆಜೋಳ, ಹತ್ತಿ, ರಾಗಿ ಮತ್ತು ಕಬ್ಬಿನ ನಿಖರ ರೋಗ ಪತ್ತೆಗಾಗಿ ಈ ಸಲಹೆಗಳನ್ನು ಪಾಲಿಸಿ.',
    tip1: 'ನೈಸರ್ಗಿಕ ಬೆಳಕಿನಲ್ಲಿ ಫೋಟೋ ತೆಗೆಯಿರಿ.',
    tip2: 'ಒಂದೇ ಎಲೆಯನ್ನು ಸ್ಪಷ್ಟ ಫೋಕಸ್‌ನಲ್ಲಿ ಹಿಡಿಯಿರಿ.',
    tip3: 'ಆರೋಗ್ಯಕರ ಭಾಗ ಮತ್ತು ಚುಕ್ಕೆಗಳನ್ನು ತೋರಿಸಿ.',
    supportedNote: 'ನಮ್ಮ 6 ಬೆಂಬಲಿತ ಬೆಳೆಗಳಿಗೆ ಮಾತ್ರ ರೋಗ ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತದೆ. ಅಸ್ಪಷ್ಟ ಫೋಟೋಗಳಿಗೆ ಎಚ್ಚರಿಕೆಯೊಂದಿಗೆ ಹತ್ತಿರದ ಹೊಂದಾಣಿಕೆಯನ್ನು ತೋರಿಸಲಾಗುತ್ತದೆ.',
  },
  hi: {
    captureBtn: 'फ़ोटो खींचें',
    galleryBtn: 'गैलरी से चुनें',
    retakeBtn: 'दोबारा खींचें',
    snapBtn: 'पत्ती की फ़ोटो लें',
    switchCam: 'कैमरा बदलें',
    camTitle: 'लाइव पत्ती कैमरा',
    camHint: 'साफ़ दिन के उजाले में प्रभावित पत्ती को फ़्रेम के अंदर रखें।',
    camDenied: 'कैमरा अनुमति नहीं मिली। डिवाइस कैमरा खोलें या गैलरी से फ़ोटो चुनें।',
    useNativeCam: 'डिवाइस कैमरा खोलें',
    readyLabel: 'जांच के लिए तैयार',
    guideTitle: 'साफ़ पत्ती की फ़ोटो कैसे लें',
    guideSubtitle: 'धान, टमाटर, मक्का, कपास, रागी और गन्ने की सटीक जांच के लिए इन सुझावों का पालन करें।',
    tip1: 'प्राकृतिक रोशनी में फ़ोटो लें, तेज़ छाया से बचें।',
    tip2: 'कैमरा स्थिर रखें और एक पत्ती को साफ़ फोकस करें।',
    tip3: 'स्वस्थ हिस्से और रोग के धब्बों दोनों को दिखाएं।',
    supportedNote: 'केवल हमारी 6 समर्थित फ़सलों की जांच की जाती है। हल्की अस्पष्ट फ़ोटो पर चेतावनी के साथ निकटतम मिलान दिखाया जाता है।',
  },
  mr: {
    captureBtn: 'फोटो काढा',
    galleryBtn: 'गॅलरीतून निवडा',
    retakeBtn: 'पुन्हा काढा',
    snapBtn: 'पानाचा फोटो घ्या',
    switchCam: 'कॅमेरा बदला',
    camTitle: 'लाइव्ह पान कॅमेरा',
    camHint: 'स्पष्ट प्रकाशात प्रभावित पान चौकटीत ठेवा.',
    camDenied: 'कॅमेरा प्रवेश उपलब्ध नाही. डिव्हाइस कॅमेरा वापरा किंवा गॅलरीतून निवडा.',
    useNativeCam: 'डिव्हाइस कॅमेरा उघडा',
    readyLabel: 'विश्लेषणासाठी तयार',
    guideTitle: 'स्पष्ट पानाचा फोटो कसा घ्यावा',
    guideSubtitle: 'भात, टोमॅटो, मका, कापूस, नाचणी आणि ऊस यांच्या अचूक निदानासाठी या टिप्स पाळा.',
    tip1: 'नैसर्गिक दिवसाच्या प्रकाशात फोटो घ्या.',
    tip2: 'एकच पान स्पष्ट फोकसमध्ये ठेवा.',
    tip3: 'निरोगी भाग आणि डाग दोन्ही दाखवा.',
    supportedNote: 'फक्त आमच्या 6 समर्थित पिकांसाठीच निदान केले जाते. अस्पष्ट फोटोवर इशाऱ्यासह जवळचा अंदाज दाखवला जातो.',
  },
  te: {
    captureBtn: 'ఫోటో తీయండి',
    galleryBtn: 'గ్యాలరీ నుండి ఎంచుకోండి',
    retakeBtn: 'మళ్ళీ తీయండి',
    snapBtn: 'ఆకు ఫోటో తీయండి',
    switchCam: 'కెమెరా మార్చండి',
    camTitle: 'లైవ్ ఆకు కెమెరా',
    camHint: 'స్పష్టమైన వెలుతురులో ప్రభావిత ఆకును ఫ్రేమ్ లోపల ఉంచండి.',
    camDenied: 'కెమెరా అనుమతి అందుబాటులో లేదు. పరికర కెమెరా లేదా గ్యాలరీని ఉపయోగించండి.',
    useNativeCam: 'పరికర కెమెరా తెరవండి',
    readyLabel: 'విశ్లేషణకు సిద్ధం',
    guideTitle: 'స్పష్టమైన ఆకు ఫోటో ఎలా తీయాలి',
    guideSubtitle: 'వరి, టమాటా, మొక్కజొన్న, పత్తి, రాగులు మరియు చెరకు ఖచ్చితమైన నిర్ధారణ కోసం ఈ చిట్కాలు పాటించండి.',
    tip1: 'సహజ పగటి వెలుతురులో ఫోటో తీయండి.',
    tip2: 'ఒకే ఆకును స్పష్టమైన ఫోకస్‌లో పట్టుకోండి.',
    tip3: 'ఆరోగ్యకరమైన భాగం మరియు మచ్చలు రెండూ చూపించండి.',
    supportedNote: 'మా 6 మద్దతు గల పంటలకు మాత్రమే నిర్ధారణ చేయబడుతుంది. అస్పష్టమైన ఫోటోలకు హెచ్చరికతో దగ్గరి ఫలితం చూపబడుతుంది.',
  },
};

interface CropScanPageProps {
  crops: Crop[];
  scans: CropScan[];
  onScanSaved: () => Promise<void>;
}

export function CropScanPage({ crops, scans, onScanSaved }: CropScanPageProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const copy = SCAN_COPY[language] ?? SCAN_COPY.en;

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedCrop, setSelectedCrop] = useState<string>('auto');
  const [preview, setPreview] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeScan, setActiveScan] = useState<CropScan | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Live Camera Modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraStarting, setCameraStarting] = useState(false);
  const [references, setReferences] = useState<Record<string, DiseaseReferenceEntry>>({});

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/public/disease-references')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { references?: Record<string, DiseaseReferenceEntry> } | null) => {
        if (active && data?.references && typeof data.references === 'object') {
          setReferences(data.references);
        }
      })
      .catch(() => {
        // Optional comparison cards degrade silently when offline
      });
    return () => {
      active = false;
      stopCameraStream();
    };
  }, []);

  const startLiveCamera = async (mode: 'environment' | 'user') => {
    setCameraOpen(true);
    setCameraError(null);
    setCameraStarting(true);
    stopCameraStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStarting(false);
      setCameraError(copy.camDenied);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError(copy.camDenied);
    } finally {
      setCameraStarting(false);
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraError(null);
  };

  const handleToggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startLiveCamera(next).catch(() => {});
  };

  const handleSnapFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPreview(dataUrl);
    setActiveScan(null);
    setError(null);
    closeCamera();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageToDataUrl(file, 1024, 0.88);
      setPreview(compressed);
      setActiveScan(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleAnalyze = async () => {
    if (!preview) {
      showToast('Please capture or upload a crop leaf photograph first.', 'error');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await authFetch('/api/farmer/scans/analyze', {
        method: 'POST',
        body: JSON.stringify({
          imageData: preview,
          requestedCropSlug: selectedCrop,
          language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        scan?: CropScan;
        scanOutcome?: 'verified' | 'caveat' | 'unsupported';
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.scan) {
        throw new Error(data.error || 'Analysis failed. Please try again in a moment.');
      }
      setActiveScan(data.scan);
      await onScanSaved();
      const outcome =
        data.scanOutcome ??
        (!data.scan.isLowConfidence
          ? 'verified'
          : data.scan.diseaseId
            ? 'caveat'
            : 'unsupported');
      showToast(
        outcome === 'verified'
          ? 'Crop scan completed and saved to your history.'
          : outcome === 'caveat'
            ? 'Best matching condition shown with a caution note.'
            : 'Photo could not be matched to the 6 supported crops.',
        outcome === 'verified' ? 'success' : 'info',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze crop image.');
    } finally {
      setAnalyzing(false);
    }
  };

  const displayed = activeScan;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">
          {t('aiCropScan')}
        </h1>
        <p className="text-sm text-dm-muted mt-1">
          Instant leaf health diagnostics backed by DhartiMitr&apos;s Smart Crop Vision Engine and verified 6-crop disease reference (Rice, Tomato, Maize, Cotton, Ragi, Sugarcane).
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={preview ? handleAnalyze : undefined} />}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Live Capture Controls */}
        <div className="lg:col-span-5 bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-dm-ink mb-2">
              1. Select Crop or Auto Detect
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedCrop('auto')}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedCrop === 'auto'
                    ? 'bg-dm-primary border-dm-accent-soft text-white'
                    : 'bg-dm-bg border-dm-border text-dm-ink hover:bg-dm-light'
                }`}
              >
                {t('autoDetect')}
              </button>
              {crops.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setSelectedCrop(c.slug)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer truncate ${
                    selectedCrop === c.slug
                      ? 'bg-dm-primary border-dm-accent-soft text-white'
                      : 'bg-dm-bg border-dm-border text-dm-ink hover:bg-dm-light'
                  }`}
                >
                  {c.nameEn.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dm-ink mb-2">
              2. {t('uploadPhoto')}
            </label>

            {/* Hidden separate inputs: Gallery (no capture) & Native Mobile Camera fallback */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              className="hidden"
            />
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              className="hidden"
            />

            {preview ? (
              <div className="rounded-2xl overflow-hidden border border-dm-border bg-dm-bg">
                <img
                  src={preview}
                  alt="Selected crop leaf preview"
                  className="w-full max-h-72 object-contain mx-auto bg-[#F0F5F1]"
                />
                <div className="p-3 bg-dm-surface border-t border-dm-border flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startLiveCamera(facingMode)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dm-light hover:bg-[#DCF0E2] text-dm-accent text-xs font-semibold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.retakeBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dm-border hover:bg-dm-bg text-dm-ink text-xs font-semibold cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.galleryBtn}</span>
                    </button>
                  </div>
                  <span className="text-xs text-dm-muted">{copy.readyLabel}</span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-dm-border-soft bg-dm-bg p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-dm-light text-dm-accent flex items-center justify-center mx-auto">
                  <Camera className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-sm text-dm-ink">
                    {copy.captureBtn} · {copy.galleryBtn}
                  </p>
                  <p className="text-xs text-dm-muted leading-relaxed max-w-xs mx-auto">
                    Use natural daylight and keep the affected leaf in sharp focus (JPEG, PNG, WebP)
                  </p>
                </div>

                {/* Two Distinct Action Buttons: Capture Camera vs Gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => startLiveCamera(facingMode)}
                    className="min-h-[44px] px-4 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{copy.captureBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[44px] px-4 bg-dm-surface hover:bg-dm-light text-dm-accent border border-dm-accent-soft/40 text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{copy.galleryBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!preview || analyzing}
            onClick={handleAnalyze}
            className="w-full min-h-[48px] px-5 py-3 bg-dm-primary hover:bg-dm-dark disabled:opacity-55 text-white font-semibold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            <span>{analyzing ? 'Analyzing with AI Vision...' : t('analyzeCrop')}</span>
          </button>
        </div>

        {/* Diagnosis Result Panel + Visual Leaf Inspection Guide */}
        <div className="lg:col-span-7 space-y-5">
          {!displayed ? (
            <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
              <div className="grid sm:grid-cols-12 items-stretch">
                {/* Related Visual Reference Image */}
                <div className="sm:col-span-5 relative bg-dm-dark min-h-[200px]">
                  <img
                    src={GUIDE_LEAF_IMG}
                    alt="Example healthy and inspected tomato crop leaves"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <div className="absolute inset-5 border-2 border-white/85 rounded-xl pointer-events-none" />
                  <span className="absolute bottom-3 left-3 text-[11px] font-semibold text-white">
                    Example Leaf Framing
                  </span>
                </div>

                {/* Practical Content Guide */}
                <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-dm-ink">
                      {copy.guideTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-dm-muted leading-relaxed">
                      {copy.guideSubtitle}
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs sm:text-sm text-dm-ink-body">
                    <li className="flex items-start gap-2.5">
                      <Sun className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{copy.tip1}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Focus className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{copy.tip2}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Leaf className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{copy.tip3}</span>
                    </li>
                  </ul>

                  <p className="text-[11px] text-dm-muted-dim pt-3 border-t border-[#E6EEE8] leading-relaxed">
                    {copy.supportedNote}
                  </p>
                </div>
              </div>
            </div>
          ) : (displayed.isLowConfidence || displayed.status === 'low_confidence') &&
            !displayed.diseaseId ? (
            <div className="bg-dm-amber-bg border border-dm-amber-border rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-bold text-dm-amber-strong">
                    Unsupported or Unclear Photo
                  </h2>
                  <p className="text-sm text-dm-amber-strong mt-1 leading-relaxed">
                    {displayed.aiSummary ||
                      'Unable to match this photo to our 6 supported crops (Rice, Tomato, Maize, Cotton, Ragi, Sugarcane). Please capture a clearer daylight close-up.'}
                  </p>
                  <p className="text-xs text-dm-amber-strong/80 mt-2 font-mono tabular-nums">
                    Match certainty: {Math.round(displayed.confidence * 100)}% · Engine: {displayed.modelVersion}
                  </p>
                </div>
              </div>
              {displayed.symptoms && (
                <p className="text-xs text-dm-amber-strong pt-3 border-t border-dm-amber-border">
                  Visual note: {displayed.symptoms}
                </p>
              )}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => startLiveCamera(facingMode)}
                  className="min-h-[40px] px-4 bg-dm-surface border border-dm-amber-border hover:bg-white text-dm-amber-strong text-xs font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.retakeBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {(displayed.isLowConfidence || displayed.status === 'low_confidence') && (
                <div className="bg-dm-amber-bg border border-dm-amber-border rounded-2xl px-5 py-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-dm-amber-strong">
                        Best Match — Lower Certainty
                      </p>
                      <p className="text-xs text-dm-amber-strong mt-0.5 leading-relaxed">
                        Showing the closest verified match for {displayed.detectedCropName}. Take a clearer daylight close-up or confirm with your local Raitha Samparka Kendra before spraying.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startLiveCamera(facingMode)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-dm-surface border border-dm-amber-border text-dm-amber-strong text-xs font-semibold cursor-pointer hover:bg-white"
                  >
                    {copy.retakeBtn}
                  </button>
                </div>
              )}

              <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-dm-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-dm-muted">
                      {displayed.detectedCropName} · {displayed.modelVersion}
                    </p>
                    <h2 className="text-2xl font-bold text-dm-ink mt-1 flex items-center gap-2">
                      {displayed.isHealthy ? (
                        <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="w-6 h-6 text-[#D97706] shrink-0" aria-hidden="true" />
                      )}
                      <span>{displayed.diseaseName}</span>
                    </h2>
                    {displayed.aiSummary && (
                      <p className="text-sm text-dm-muted mt-2 leading-relaxed">
                        {displayed.aiSummary}
                      </p>
                    )}
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-xs text-dm-muted">Confidence</p>
                    <p className="text-2xl font-mono font-bold text-dm-accent tabular-nums">
                      {Math.round(displayed.confidence * 100)}%
                    </p>
                    <p className="text-xs font-semibold capitalize text-dm-muted mt-0.5">
                      Severity: {displayed.severity}
                    </p>
                  </div>
                </div>

                <div className="p-6 grid sm:grid-cols-2 gap-5 text-sm">
                  <div>
                    <h3 className="font-semibold text-dm-ink">{t('symptoms')}</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{displayed.symptoms}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">{t('causes')}</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{displayed.causes}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-dm-light border border-dm-border">
                    <h3 className="font-semibold text-dm-accent">{t('organicTreatment')}</h3>
                    <p className="text-dm-ink mt-1 leading-relaxed">
                      {displayed.organicTreatment}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-dm-bg border border-dm-border">
                    <h3 className="font-semibold text-dm-ink">{t('chemicalTreatment')}</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">
                      {displayed.chemicalTreatment}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">{t('prevention')}</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{displayed.prevention}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">{t('farmingAdvice')}</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{displayed.farmingAdvice}</p>
                  </div>
                </div>
              </div>

              {(() => {
                const cropSlug = (displayed.detectedCropSlug ?? '').toLowerCase();
                const diseaseNameLower = (displayed.diseaseName ?? '').trim().toLowerCase();
                const entriesForCrop = Object.values(references).filter(
                  (entry) => entry.cropSlug.toLowerCase() === cropSlug,
                );
                const matchedRef = entriesForCrop.find(
                  (entry) => entry.diseaseName.trim().toLowerCase() === diseaseNameLower,
                );
                const siblingRefs = entriesForCrop
                  .filter(
                    (entry) =>
                      entry.diseaseSlug !== matchedRef?.diseaseSlug &&
                      (entry.photos?.length ?? 0) > 0,
                  )
                  .slice(0, 2);

                const hasMatchedContent =
                  Boolean(matchedRef?.visualCue?.trim()) ||
                  (matchedRef?.photos?.length ?? 0) > 0;

                if (!hasMatchedContent && siblingRefs.length === 0) return null;

                return (
                  <div className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-4">
                    <div>
                      <h3 className="font-bold text-sm text-dm-ink">
                        Visual Comparison — {displayed.detectedCropName}
                      </h3>
                      {matchedRef?.visualCue?.trim() && (
                        <p className="text-xs text-dm-muted mt-1 leading-relaxed">
                          Key look-for cue: {matchedRef.visualCue}
                        </p>
                      )}
                    </div>

                    {((matchedRef?.photos?.length ?? 0) > 0 || displayed.imageData) && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {displayed.imageData && (
                          <div className="rounded-xl overflow-hidden border border-dm-border bg-dm-bg">
                            <img
                              src={displayed.imageData}
                              alt="Your scanned leaf"
                              className="w-full h-28 object-cover"
                            />
                            <p className="px-2.5 py-1.5 text-[11px] font-semibold text-dm-ink truncate">
                              Your Leaf Photo
                            </p>
                          </div>
                        )}
                        {matchedRef?.photos?.map((photo, idx) => (
                          <div
                            key={`${matchedRef.diseaseSlug}-${idx}`}
                            className="rounded-xl overflow-hidden border border-dm-accent-soft/40 bg-dm-light"
                          >
                            <img
                              src={photo.imageUrl}
                              alt={photo.caption || matchedRef.diseaseName}
                              className="w-full h-28 object-cover"
                            />
                            <p className="px-2.5 py-1.5 text-[11px] font-semibold text-dm-accent truncate">
                              {photo.caption || `Ref: ${matchedRef.diseaseName}`}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {siblingRefs.length > 0 && (
                      <div className="pt-3 border-t border-dm-border space-y-2">
                        <p className="text-[11px] font-semibold text-dm-muted">
                          Compare other {displayed.detectedCropName} conditions
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          {siblingRefs.map((sib) => (
                            <div
                              key={sib.diseaseSlug}
                              className="flex items-center gap-2.5 p-2 rounded-xl bg-dm-bg border border-dm-border"
                            >
                              <img
                                src={sib.photos[0].imageUrl}
                                alt={sib.diseaseName}
                                className="w-12 h-12 rounded-lg object-cover shrink-0 border border-dm-border"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-dm-ink truncate">
                                  {sib.diseaseName}
                                </p>
                                {sib.visualCue && (
                                  <p className="text-[11px] text-dm-muted line-clamp-2">
                                    {sib.visualCue}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Scan History */}
          <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-dm-border">
              <h3 className="font-bold text-base text-dm-ink">{t('recentScans')}</h3>
            </div>
            {scans.length === 0 ? (
              <p className="p-6 text-sm text-dm-muted text-center">
                Your saved crop diagnoses will appear here.
              </p>
            ) : (
              <div className="divide-y divide-dm-border">
                {scans.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveScan(s)}
                    className="w-full px-5 py-3.5 flex items-center gap-3 text-left hover:bg-dm-bg transition-colors cursor-pointer"
                  >
                    {s.imageData ? (
                      <img
                        src={s.imageData}
                        alt={s.detectedCropName || 'Scan'}
                        className="w-11 h-11 rounded-lg object-cover border border-dm-border shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-dm-light flex items-center justify-center text-dm-accent-soft shrink-0">
                        <ScanLine className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-dm-ink truncate">
                        {s.detectedCropName || 'Unidentified'} · {s.diseaseName || s.status}
                      </p>
                      <p className="text-xs text-dm-muted tabular-nums">
                        {Math.round(s.confidence * 100)}% · {s.severity} · {formatDate(s.createdAt)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.camTitle}
        >
          <div className="w-full max-w-lg bg-dm-surface rounded-2xl overflow-hidden border border-dm-border shadow-2xl">
            <div className="px-5 py-3.5 border-b border-dm-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-dm-accent" aria-hidden="true" />
                <h2 className="font-bold text-sm text-dm-ink">{copy.camTitle}</h2>
              </div>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close camera"
                className="p-1.5 rounded-lg text-dm-muted hover:bg-dm-bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cameraError ? (
              <div className="p-6 text-center space-y-4">
                <AlertTriangle className="w-9 h-9 text-[#D97706] mx-auto" aria-hidden="true" />
                <p className="text-sm text-dm-ink-body leading-relaxed">{cameraError}</p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      nativeCameraInputRef.current?.click();
                    }}
                    className="min-h-[42px] px-4 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{copy.useNativeCam}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      galleryInputRef.current?.click();
                    }}
                    className="min-h-[42px] px-4 bg-dm-surface border border-dm-border hover:bg-dm-bg text-dm-ink text-xs font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{copy.galleryBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="relative bg-[#0E1A12] aspect-[4/3] overflow-hidden flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Framing guide */}
                  <div className="absolute inset-8 border-2 border-white/80 rounded-2xl pointer-events-none" />
                  {cameraStarting && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs font-medium">
                      Starting camera...
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-3 bg-dm-surface">
                  <p className="text-xs text-dm-muted text-center">{copy.camHint}</p>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleToggleFacing}
                      className="min-h-[42px] px-3.5 rounded-xl border border-dm-border hover:bg-dm-bg text-xs font-semibold text-dm-ink inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.switchCam}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSnapFrame}
                      className="flex-1 min-h-[44px] px-5 bg-dm-dark hover:bg-dm-dark-hover text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.snapBtn}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
