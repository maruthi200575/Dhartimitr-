import { useEffect } from 'react';
import { Lock, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.tsx';

interface LoginRequiredModalProps {
  open: boolean;
  onClose: () => void;
  onLogin: () => void;
  onRegister: () => void;
}

const MODAL_COPY = {
  en: {
    title: 'Login Required',
    body: 'To use the AI Disease Scanner, view full market prices, contact service providers, or access farming tools, please sign in.',
    loginBtn: 'Log In to Continue',
    registerBtn: 'Create Free Account',
    footerPrefix: "Don't have an account?",
    footerLink: 'Register as Farmer or Service Provider',
  },
  kn: {
    title: 'ಲಾಗಿನ್ ಅಗತ್ಯವಿದೆ',
    body: 'AI ರೋಗ ಸ್ಕ್ಯಾನರ್ ಬಳಸಲು, ಪೂರ್ಣ ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ನೋಡಲು ಅಥವಾ ಕೃಷಿ ಸೇವೆಗಳನ್ನು ಸಂಪರ್ಕಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ.',
    loginBtn: 'ಮುಂದುವರೆಯಲು ಲಾಗಿನ್ ಮಾಡಿ',
    registerBtn: 'ಉಚಿತ ಖಾತೆ ತೆರೆಯಿರಿ',
    footerPrefix: 'ಖಾತೆ ಇಲ್ಲವೇ?',
    footerLink: 'ರೈತ ಅಥವಾ ಸೇವಾ ಪೂರೈಕೆದಾರರಾಗಿ ನೋಂದಾಯಿಸಿ',
  },
  hi: {
    title: 'लॉगिन आवश्यक है',
    body: 'AI रोग स्कैनर का उपयोग करने, पूरे मंडी भाव देखने या कृषि सेवाओं से संपर्क करने के लिए कृपया साइन इन करें।',
    loginBtn: 'आगे बढ़ने के लिए लॉगिन करें',
    registerBtn: 'निःशुल्क खाता बनाएं',
    footerPrefix: 'खाता नहीं है?',
    footerLink: 'किसान या सेवा प्रदाता के रूप में पंजीकरण करें',
  },
  mr: {
    title: 'लॉगिन आवश्यक आहे',
    body: 'AI रोग स्कॅनर वापरण्यासाठी, पूर्ण बाजारभाव पाहण्यासाठी किंवा कृषी सेवांशी संपर्क साधण्यासाठी कृपया लॉगिन करा.',
    loginBtn: 'पुढे जाण्यासाठी लॉगिन करा',
    registerBtn: 'मोफत खाते तयार करा',
    footerPrefix: 'खाते नाही का?',
    footerLink: 'शेतकरी किंवा सेवा प्रदाता म्हणून नोंदणी करा',
  },
  te: {
    title: 'లాగిన్ అవసరం',
    body: 'AI వ్యాధి స్కానర్‌ను ఉపయోగించడానికి, పూర్తి మార్కెట్ ధరలను చూడటానికి లేదా వ్యవసాయ సేవలను సంప్రదించడానికి దయచేసి సైన్ ఇన్ చేయండి.',
    loginBtn: 'కొనసాగడానికి లాగిన్ చేయండి',
    registerBtn: 'ఉచిత ఖాతా సృష్టించండి',
    footerPrefix: 'ఖాతా లేదా?',
    footerLink: 'రైతు లేదా సేవా ప్రదాతగా నమోదు చేసుకోండి',
  },
} as const;

export function LoginRequiredModal({
  open,
  onClose,
  onLogin,
  onRegister,
}: LoginRequiredModalProps) {
  const { language } = useLanguage();
  const copy = MODAL_COPY[language] ?? MODAL_COPY.en;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-required-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-dm-surface border border-dm-border rounded-2xl shadow-xl p-6 sm:p-8 text-center space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-dm-muted hover:bg-dm-bg-subtle cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-center gap-2 text-dm-ink-card">
            <Lock className="w-5 h-5 text-dm-accent" aria-hidden="true" />
            <h2 id="login-required-title" className="font-editorial text-2xl font-bold">
              {copy.title}
            </h2>
          </div>
          <p className="text-sm text-dm-muted-mid leading-relaxed max-w-sm mx-auto">
            {copy.body}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onLogin}
            className="w-full min-h-[46px] px-5 bg-dm-primary hover:bg-dm-dark text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {copy.loginBtn}
          </button>
          <button
            type="button"
            onClick={onRegister}
            className="w-full min-h-[44px] px-5 bg-dm-surface hover:bg-dm-bg text-dm-ink-card border border-dm-border-mid text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {copy.registerBtn}
          </button>
        </div>

        <p className="text-xs text-dm-muted">
          {copy.footerPrefix}{' '}
          <button
            type="button"
            onClick={onRegister}
            className="font-semibold text-dm-accent hover:underline cursor-pointer"
          >
            {copy.footerLink}
          </button>
        </p>
      </div>
    </div>
  );
}
