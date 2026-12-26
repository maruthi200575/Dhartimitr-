import type { Language } from '../types/dartimitr.ts';

export interface AuthCopy {
  leftHeadline: string;
  leftTagline: string;
  pillar1Title: string;
  pillar1Desc: string;
  pillar2Title: string;
  pillar2Desc: string;
  pillar3Title: string;
  pillar3Desc: string;
  brandSubtitle: string;
  backHome: string;
  backLogin: string;
  welcomeTitle: string;
  welcomeSub: string;
  selectRole: string;
  roleAdmin: string;
  roleFarmer: string;
  roleProvider: string;
  emailOrPhone: string;
  password: string;
  rememberMe: string;
  forgotPassword: string;
  loginBtn: string;
  loggingIn: string;
  orDivider: string;
  googleBtn: string;
  noAccount: string;
  createAccountLink: string;
  securityTitle: string;
  securityDesc: string;
  // Signup
  signupTitle: string;
  signupSub: string;
  signupRoleHint: string;
  fullName: string;
  email: string;
  phone: string;
  district: string;
  village: string;
  businessName: string;
  address: string;
  passwordHint: string;
  createAccountBtn: string;
  creatingAccount: string;
  alreadyAccount: string;
  loginHereLink: string;
  googleSignupBtn: string;
  // Forgot
  forgotTitle: string;
  forgotDesc: string;
  forgotSubmit: string;
}

export const AUTH_COPY: Record<Language, AuthCopy> = {
  en: {
    leftHeadline: 'Growing a better tomorrow',
    leftTagline: 'Smart solutions for modern farming. Manage, monitor, and maximize your yield with confidence.',
    pillar1Title: 'Smart Farming',
    pillar1Desc: 'Data-driven decisions',
    pillar2Title: 'Crop Health',
    pillar2Desc: 'Monitor & protect crops',
    pillar3Title: 'Better Yield',
    pillar3Desc: 'Sustainable productivity',
    brandSubtitle: 'Connect. Cultivate. Thrive.',
    backHome: 'Back to Home',
    backLogin: 'Back to Login',
    welcomeTitle: 'Welcome Back!',
    welcomeSub: 'Login to continue your farming journey',
    selectRole: 'Select Your Role',
    roleAdmin: 'Admin',
    roleFarmer: 'Farmer',
    roleProvider: 'Service Provider',
    emailOrPhone: 'Email or Phone Number',
    password: 'Password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot Password?',
    loginBtn: 'Login',
    loggingIn: 'Signing in...',
    orDivider: 'or',
    googleBtn: 'Continue with Google',
    noAccount: "Don't have an account?",
    createAccountLink: 'Create Account',
    securityTitle: 'Your data is secure with us',
    securityDesc: 'Protected with encrypted password hashing and verified server sessions.',
    signupTitle: 'Create Your Account',
    signupSub: 'Register as a Farmer or Service Provider',
    signupRoleHint: 'Admin accounts cannot be created publicly.',
    fullName: 'Full Name',
    email: 'Email Address',
    phone: 'Phone Number',
    district: 'District',
    village: 'Village / Town',
    businessName: 'Business / Shop Name',
    address: 'Business Address',
    passwordHint: 'Minimum 8 characters',
    createAccountBtn: 'Create Free Account',
    creatingAccount: 'Creating account...',
    alreadyAccount: 'Already have an account?',
    loginHereLink: 'Login here',
    googleSignupBtn: 'Sign up with Google',
    forgotTitle: 'Password Recovery',
    forgotDesc: 'Enter your registered email address for account recovery instructions.',
    forgotSubmit: 'Check Recovery Options',
  },
  kn: {
    leftHeadline: 'ಉತ್ತಮ ನಾಳೆಯನ್ನು ಬೆಳೆಸೋಣ',
    leftTagline: 'ಆಧುನಿಕ ಕೃಷಿಗಾಗಿ ಸ್ಮಾರ್ಟ್ ಪರಿಹಾರಗಳು. ಬೆಳೆ ಆರೋಗ್ಯ ಮತ್ತು ಇಳುವರಿಯನ್ನು ವಿಶ್ವಾಸದಿಂದ ಹೆಚ್ಚಿಸಿ.',
    pillar1Title: 'ಸ್ಮಾರ್ಟ್ ಕೃಷಿ',
    pillar1Desc: 'ಡೇಟಾ ಆಧಾರಿತ ನಿರ್ಧಾರಗಳು',
    pillar2Title: 'ಬೆಳೆ ಆರೋಗ್ಯ',
    pillar2Desc: 'ಬೆಳೆಗಳ ರಕ್ಷಣೆ ಮತ್ತು ಮೇಲ್ವಿಚಾರಣೆ',
    pillar3Title: 'ಉತ್ತಮ ಇಳುವರಿ',
    pillar3Desc: 'ಸುಸ್ಥಿರ ಉತ್ಪಾದಕತೆ',
    brandSubtitle: 'ಸಂಪರ್ಕಿಸಿ. ಬೆಳೆಸಿ. ಪ್ರಗತಿ ಸಾಧಿಸಿ.',
    backHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    backLogin: 'ಲಾಗಿನ್‌ಗೆ ಹಿಂತಿರುಗಿ',
    welcomeTitle: 'ಮರಳಿ ಸ್ವಾಗತ!',
    welcomeSub: 'ನಿಮ್ಮ ಕೃಷಿ ಪಯಣವನ್ನು ಮುಂದುವರಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ',
    selectRole: 'ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    roleAdmin: 'ಅಡ್ಮಿನ್',
    roleFarmer: 'ರೈತ',
    roleProvider: 'ಸೇವಾ ಪೂರೈಕೆದಾರ',
    emailOrPhone: 'ಇಮೇಲ್ ಅಥವಾ ಫೋನ್ ಸಂಖ್ಯೆ',
    password: 'ಪಾಸ್‌ವರ್ಡ್',
    rememberMe: 'ನನ್ನನ್ನು ನೆನಪಿಡಿ',
    forgotPassword: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿದ್ದೀರಾ?',
    loginBtn: 'ಲಾಗಿನ್',
    loggingIn: 'ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ...',
    orDivider: 'ಅಥವಾ',
    googleBtn: 'Google ಮೂಲಕ ಮುಂದುವರೆಯಿರಿ',
    noAccount: 'ಖಾತೆ ಇಲ್ಲವೇ?',
    createAccountLink: 'ಖಾತೆ ತೆರೆಯಿರಿ',
    securityTitle: 'ನಿಮ್ಮ ಡೇಟಾ ಸುರಕ್ಷಿತವಾಗಿದೆ',
    securityDesc: 'ಎನ್‌ಕ್ರಿಪ್ಟೆಡ್ ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಸುರಕ್ಷಿತ ಸರ್ವರ್ ಪರಿಶೀಲನೆ.',
    signupTitle: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ',
    signupSub: 'ರೈತ ಅಥವಾ ಸೇವಾ ಪೂರೈಕೆದಾರರಾಗಿ ನೋಂದಾಯಿಸಿ',
    signupRoleHint: 'ಅಡ್ಮಿನ್ ಖಾತೆಗಳನ್ನು ಸಾರ್ವಜನಿಕವಾಗಿ ತೆರೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ.',
    fullName: 'ಪೂರ್ಣ ಹೆಸರು',
    email: 'ಇಮೇಲ್ ವಿಳಾಸ',
    phone: 'ಫೋನ್ ಸಂಖ್ಯೆ',
    district: 'ಜಿಲ್ಲೆ',
    village: 'ಗ್ರಾಮ / ಪಟ್ಟಣ',
    businessName: 'ಅಂಗಡಿ / ವ್ಯಾಪಾರದ ಹೆಸರು',
    address: 'ವ್ಯಾಪಾರದ ವಿಳಾಸ',
    passwordHint: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
    createAccountBtn: 'ಉಚಿತ ಖಾತೆ ತೆರೆಯಿರಿ',
    creatingAccount: 'ಖಾತೆ ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    alreadyAccount: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?',
    loginHereLink: 'ಇಲ್ಲಿ ಲಾಗಿನ್ ಮಾಡಿ',
    googleSignupBtn: 'Google ಮೂಲಕ ನೋಂದಾಯಿಸಿ',
    forgotTitle: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಪಡೆಯುವಿಕೆ',
    forgotDesc: 'ಮರುಪಡೆಯುವಿಕೆ ಮಾಹಿತಿಗಾಗಿ ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ.',
    forgotSubmit: 'ಪರಿಶೀಲಿಸಿ',
  },
  hi: {
    leftHeadline: 'एक बेहतर कल की खेती',
    leftTagline: 'आधुनिक खेती के लिए स्मार्ट समाधान। आत्मविश्वास के साथ अपनी फसल और उपज बढ़ाएं।',
    pillar1Title: 'स्मार्ट खेती',
    pillar1Desc: 'डेटा आधारित निर्णय',
    pillar2Title: 'फसल स्वास्थ्य',
    pillar2Desc: 'फसल की निगरानी व सुरक्षा',
    pillar3Title: 'बेहतर उपज',
    pillar3Desc: 'टिकाऊ उत्पादकता',
    brandSubtitle: 'जुड़ें। उगाएं। आगे बढ़ें।',
    backHome: 'होम पर वापस जाएं',
    backLogin: 'लॉगिन पर वापस जाएं',
    welcomeTitle: 'वापसी पर स्वागत है!',
    welcomeSub: 'अपनी खेती की यात्रा जारी रखने के लिए लॉगिन करें',
    selectRole: 'अपनी भूमिका चुनें',
    roleAdmin: 'एडमिन',
    roleFarmer: 'किसान',
    roleProvider: 'सेवा प्रदाता',
    emailOrPhone: 'ईमेल या फ़ोन नंबर',
    password: 'पासवर्ड',
    rememberMe: 'मुझे याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    loginBtn: 'लॉगिन',
    loggingIn: 'साइन इन हो रहा है...',
    orDivider: 'या',
    googleBtn: 'Google के साथ जारी रखें',
    noAccount: 'खाता नहीं है?',
    createAccountLink: 'खाता बनाएं',
    securityTitle: 'आपका डेटा सुरक्षित है',
    securityDesc: 'एन्क्रिप्टेड पासवर्ड और सुरक्षित सर्वर सत्र द्वारा संरक्षित।',
    signupTitle: 'अपना खाता बनाएं',
    signupSub: 'किसान या सेवा प्रदाता के रूप में पंजीकरण करें',
    signupRoleHint: 'एडमिन खाते सार्वजनिक रूप से नहीं बनाए जा सकते।',
    fullName: 'पूरा नाम',
    email: 'ईमेल पता',
    phone: 'फ़ोन नंबर',
    district: 'जिला',
    village: 'गांव / शहर',
    businessName: 'व्यवसाय / दुकान का नाम',
    address: 'व्यवसाय का पता',
    passwordHint: 'कम से कम 8 अक्षर',
    createAccountBtn: 'निःशुल्क खाता बनाएं',
    creatingAccount: 'खाता बन रहा है...',
    alreadyAccount: 'पहले से खाता है?',
    loginHereLink: 'यहाँ लॉगिन करें',
    googleSignupBtn: 'Google से साइन अप करें',
    forgotTitle: 'पासवर्ड रिकवरी',
    forgotDesc: 'खाता रिकवरी निर्देशों के लिए अपना ईमेल दर्ज करें।',
    forgotSubmit: 'रिकवरी विकल्प देखें',
  },
  mr: {
    leftHeadline: 'उत्तम उद्याची शेती',
    leftTagline: 'आधुनिक शेतीसाठी स्मार्ट उपाय. आत्मविश्वासाने पीक आरोग्य आणि उत्पादन वाढवा.',
    pillar1Title: 'स्मार्ट शेती',
    pillar1Desc: 'डेटा आधारित निर्णय',
    pillar2Title: 'पीक आरोग्य',
    pillar2Desc: 'पिकांचे संरक्षण व देखरेख',
    pillar3Title: 'चांगले उत्पादन',
    pillar3Desc: 'शाश्वत उत्पादकता',
    brandSubtitle: 'जोडा. पिकवा. प्रगती करा.',
    backHome: 'मुख्यपृष्ठावर परत जा',
    backLogin: 'लॉगिनवर परत जा',
    welcomeTitle: 'पुन्हा स्वागत आहे!',
    welcomeSub: 'तुमचा शेतीचा प्रवास सुरू ठेवण्यासाठी लॉगिन करा',
    selectRole: 'तुमची भूमिका निवडा',
    roleAdmin: 'अॅडमिन',
    roleFarmer: 'शेतकरी',
    roleProvider: 'सेवा प्रदाता',
    emailOrPhone: 'ईमेल किंवा फोन नंबर',
    password: 'पासवर्ड',
    rememberMe: 'मला लक्षात ठेवा',
    forgotPassword: 'पासवर्ड विसरलात?',
    loginBtn: 'लॉगिन',
    loggingIn: 'साइन इन होत आहे...',
    orDivider: 'किंवा',
    googleBtn: 'Google सह सुरू ठेवा',
    noAccount: 'खाते नाही का?',
    createAccountLink: 'खाते तयार करा',
    securityTitle: 'तुमचा डेटा सुरक्षित आहे',
    securityDesc: 'एनक्रिप्टेड पासवर्ड आणि सुरक्षित सर्व्हर सत्राद्वारे संरक्षित.',
    signupTitle: 'नवीन खाते तयार करा',
    signupSub: 'शेतकरी किंवा सेवा प्रदाता म्हणून नोंदणी करा',
    signupRoleHint: 'अॅडमिन खाते सार्वजनिकपणे तयार करता येत नाही.',
    fullName: 'पूर्ण नाव',
    email: 'ईमेल पत्ता',
    phone: 'फोन नंबर',
    district: 'जिल्हा',
    village: 'गाव / शहर',
    businessName: 'व्यवसाय / दुकानाचे नाव',
    address: 'व्यवसायाचा पत्ता',
    passwordHint: 'किमान 8 अक्षरे',
    createAccountBtn: 'मोफत खाते तयार करा',
    creatingAccount: 'खाते तयार होत आहे...',
    alreadyAccount: 'आधीच खाते आहे?',
    loginHereLink: 'येथे लॉगिन करा',
    googleSignupBtn: 'Google सह नोंदणी करा',
    forgotTitle: 'पासवर्ड पुनर्प्राप्ती',
    forgotDesc: 'माहितीसाठी तुमचा नोंदणीकृत ईमेल प्रविष्ट करा.',
    forgotSubmit: 'पर्याय तपासा',
  },
  te: {
    leftHeadline: 'మంచి రేపటి కోసం వ్యవసాయం',
    leftTagline: 'ఆధునిక వ్యవసాయానికి స్మార్ట్ పరిష్కారాలు. పంట ఆరోగ్యం మరియు దిగుబడిని విశ్వాసంతో పెంచుకోండి.',
    pillar1Title: 'స్మార్ట్ వ్యవసాయం',
    pillar1Desc: 'డేటా ఆధారిత నిర్ణయాలు',
    pillar2Title: 'పంట ఆరోగ్యం',
    pillar2Desc: 'పంటల రక్షణ మరియు పర్యవేక్షణ',
    pillar3Title: 'మెరుగైన దిగుబడి',
    pillar3Desc: 'స్థిరమైన ఉత్పాదకత',
    brandSubtitle: 'కలపండి. పండించండి. ఎదగండి.',
    backHome: 'హోమ్‌కు తిరిగి వెళ్ళండి',
    backLogin: 'లాగిన్‌కు తిరిగి వెళ్ళండి',
    welcomeTitle: 'మళ్ళీ స్వాగతం!',
    welcomeSub: 'మీ వ్యవసాయ ప్రయాణాన్ని కొనసాగించడానికి లాగిన్ చేయండి',
    selectRole: 'మీ పాత్రను ఎంచుకోండి',
    roleAdmin: 'అడ్మిన్',
    roleFarmer: 'రైతు',
    roleProvider: 'సేవా ప్రదాత',
    emailOrPhone: 'ఇమెయిల్ లేదా ఫోన్ నంబర్',
    password: 'పాస్‌వర్డ్',
    rememberMe: 'నన్ను గుర్తుంచుకో',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    loginBtn: 'లాగిన్',
    loggingIn: 'సైన్ ఇన్ అవుతోంది...',
    orDivider: 'లేదా',
    googleBtn: 'Google తో కొనసాగండి',
    noAccount: 'ఖాతా లేదా?',
    createAccountLink: 'ఖాతా సృష్టించండి',
    securityTitle: 'మీ డేటా సురక్షితంగా ఉంది',
    securityDesc: 'ఎన్‌క్రిప్టెడ్ పాస్‌వర్డ్ మరియు సురక్షిత సర్వర్ సెషన్‌తో రక్షణ.',
    signupTitle: 'మీ ఖాతాను సృష్టించండి',
    signupSub: 'రైతు లేదా సేవా ప్రదాతగా నమోదు చేసుకోండి',
    signupRoleHint: 'అడ్మిన్ ఖాతాలను పబ్లిక్‌గా సృష్టించలేరు.',
    fullName: 'పూర్తి పేరు',
    email: 'ఇమెయిల్ చిరునామా',
    phone: 'ఫోన్ నంబర్',
    district: 'జిల్లా',
    village: 'గ్రామం / పట్టణం',
    businessName: 'వ్యాపారం / దుకాణం పేరు',
    address: 'వ్యాపార చిరునామా',
    passwordHint: 'కనీసం 8 అక్షరాలు',
    createAccountBtn: 'ఉచిత ఖాతా సృష్టించండి',
    creatingAccount: 'ఖాతా సృష్టించబడుతోంది...',
    alreadyAccount: 'ఇప్పటికే ఖాతా ఉందా?',
    loginHereLink: 'ఇక్కడ లాగిన్ చేయండి',
    googleSignupBtn: 'Google తో సైన్ అప్ చేయండి',
    forgotTitle: 'పాస్‌వర్డ్ రికవరీ',
    forgotDesc: 'రికవరీ సూచనల కోసం మీ ఇమెయిల్ నమోదు చేయండి.',
    forgotSubmit: 'ఎంపికలను తనిఖీ చేయండి',
  },
};
