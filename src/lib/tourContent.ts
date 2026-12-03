import { getRolePermissions } from './permissions.ts';
import type { AppScreen, AuthUser, TribalLanguageCode, UserRole } from '../types/hvisa.ts';

export type TourPageKey =
  | 'public_home'
  | 'public_login'
  | 'overview'
  | 'dashboard'
  | 'experiments'
  | 'analysis'
  | 'qa'
  | 'reports'
  | 'samples'
  | 'phc_network'
  | 'field_ops'
  | 'audit_logs'
  | 'help'
  | 'settings';

export interface TourActionItem {
  label: string;
  desc: string;
}

export interface TourStep {
  id: string;
  pageKey: TourPageKey;
  pageTitle: string;
  title: string;
  body: string;
  actions?: TourActionItem[];
  tip?: string;
  targetSelector?: string;
  targetScreen?: AppScreen;
  publicAction?: 'home' | 'login';
  publicSectionId?: string;
}

export interface TourUiLabels {
  dialogAria: string;
  scopeLabel: string;
  thisPageTab: string;
  thisPageSub: (stepsOnPage: number) => string;
  allPagesTab: (pageCount: number) => string;
  allPagesSub: (totalSteps: number) => string;
  browseAllPrompt: (pageCount: number) => string;
  stepCounter: (step: number, total: number) => string;
  listenBtn: string;
  stopListenBtn: string;
  loadingVoiceBtn: string;
  highlightBtn: string;
  jumpToPageLabel: string;
  whatYouCanDoLabel: string;
  skipBtn: string;
  restartBtn: string;
  prevBtn: string;
  nextBtn: string;
  finishBtn: string;
  closeAria: string;
  keyboardHint: string;
}

const UI_LABELS: Record<TribalLanguageCode, TourUiLabels> = {
  en: {
    dialogAria: 'Interactive Page-by-Page Guide',
    scopeLabel: 'Choose what to tour:',
    thisPageTab: 'This Page Only',
    thisPageSub: (n) => `${n} ${n === 1 ? 'step' : 'steps'} on this screen`,
    allPagesTab: (p) => `All ${p} Pages`,
    allPagesSub: (s) => `Full guide (${s} steps)`,
    browseAllPrompt: (p) => `Explore other screens: Switch to All ${p} Pages →`,
    stepCounter: (s, t) => `Step ${s} of ${t}`,
    listenBtn: 'Listen',
    stopListenBtn: 'Stop Voice',
    loadingVoiceBtn: 'Loading...',
    highlightBtn: 'Show on Screen',
    jumpToPageLabel: 'Jump directly to any page:',
    whatYouCanDoLabel: 'What each button & part does:',
    skipBtn: 'Close',
    restartBtn: 'Restart',
    prevBtn: 'Back',
    nextBtn: 'Next',
    finishBtn: 'Got It',
    closeAria: 'Close tour',
    keyboardHint: 'Tip: Use Left / Right arrow keys or click any element on the page while touring.',
  },
  hi: {
    dialogAria: 'हर पेज का आसान इंटरैक्टिव गाइड',
    scopeLabel: 'गाइड का दायरा चुनें:',
    thisPageTab: 'केवल यह पेज',
    thisPageSub: (n) => `इस स्क्रीन के ${n} चरण`,
    allPagesTab: (p) => `सभी ${p} पेज`,
    allPagesSub: (s) => `पूरा गाइड (${s} चरण)`,
    browseAllPrompt: (p) => `बाकी स्क्रीन भी देखें: सभी ${p} पेज खोलें →`,
    stepCounter: (s, t) => `चरण ${s} / ${t}`,
    listenBtn: 'सुनें',
    stopListenBtn: 'रोकें',
    loadingVoiceBtn: 'तैयार...',
    highlightBtn: 'स्क्रीन पर दिखाएं',
    jumpToPageLabel: 'सीधे किसी भी पेज पर जाएं:',
    whatYouCanDoLabel: 'यहां हर बटन और हिस्से का काम:',
    skipBtn: 'बंद करें',
    restartBtn: 'शुरू से',
    prevBtn: 'पीछे',
    nextBtn: 'आगे',
    finishBtn: 'समझ गया',
    closeAria: 'गाइड बंद करें',
    keyboardHint: 'सुझाव: आप कीबोर्ड के तीर (← / →) से भी आगे-पीछे जा सकते हैं।',
  },
  mr: {
    dialogAria: 'प्रत्येक पानाचा सोपा संवादात्मक मार्गदर्शक',
    scopeLabel: 'मार्गदर्शक कसे पहायचे ते निवडा:',
    thisPageTab: 'फक्त हे पान',
    thisPageSub: (n) => `या स्क्रीनवर ${n} पायऱ्या`,
    allPagesTab: (p) => `सर्व ${p} पाने`,
    allPagesSub: (s) => `संपूर्ण मार्गदर्शक (${s} पायऱ्या)`,
    browseAllPrompt: (p) => `इतर पानेही पाहा: सर्व ${p} पाने उघडा →`,
    stepCounter: (s, t) => `पायरी ${s} / ${t}`,
    listenBtn: 'ऐका',
    stopListenBtn: 'थांबा',
    loadingVoiceBtn: 'तयार...',
    highlightBtn: 'स्क्रीनवर दाखवा',
    jumpToPageLabel: 'थेट कोणत्याही पानावर जा:',
    whatYouCanDoLabel: 'येथील प्रत्येक बटण आणि भागाचे काम:',
    skipBtn: 'बंद करा',
    restartBtn: 'पुन्हा सुरू',
    prevBtn: 'मागे',
    nextBtn: 'पुढे',
    finishBtn: 'समजले',
    closeAria: 'मार्गदर्शक बंद करा',
    keyboardHint: 'टीप: टूर सुरू असताना तुम्ही स्क्रीनवरील बटणांवरही थेट क्लिक करू शकता.',
  },
};

export function getTourUiLabels(lang: TribalLanguageCode): TourUiLabels {
  return UI_LABELS[lang] ?? UI_LABELS.en;
}

export function resolveCurrentTourPage(opts: {
  currentUser: AuthUser | null;
  viewMode: 'public' | 'workspace';
  showAuthScreen: boolean;
  activeScreen: AppScreen;
}): TourPageKey {
  if (!opts.currentUser) {
    return opts.showAuthScreen ? 'public_login' : 'public_home';
  }
  if (opts.viewMode === 'public') {
    return 'public_home';
  }
  switch (opts.activeScreen) {
    case 'overview':
      return 'overview';
    case 'experiments':
      return 'experiments';
    case 'analysis':
      return 'analysis';
    case 'qa':
      return 'qa';
    case 'reports':
      return 'reports';
    case 'samples':
      return 'samples';
    case 'phc_network':
      return 'phc_network';
    case 'field_ops':
    case 'outreach':
      return 'field_ops';
    case 'audit_logs':
      return 'audit_logs';
    case 'help':
      return 'help';
    case 'settings':
      return 'settings';
    case 'dashboard':
    default:
      return 'dashboard';
  }
}

export function buildPublicInteractiveTourSteps(lang: TribalLanguageCode): TourStep[] {
  if (lang === 'mr') {
    return [
      {
        id: 'pub-home-1',
        pageKey: 'public_home',
        pageTitle: 'मुख्यपृष्ठ',
        title: 'सूक्ष्मवेध म्हणजे काय? (सोप्या शब्दांत)',
        body: 'ही वेबसाइट प्रयोगशाळेतील कर्मचाऱ्यांना जीवाणू (bacteria) प्रतिजैविक औषधाला कसा प्रतिसाद देतात हे तपासण्यास आणि गावातून प्रयोगशाळेत येणाऱ्या नमुन्यांचा सुरक्षित मागोवा ठेवण्यास मदत करते.',
        actions: [
          { label: '3D Surface / 2D Curve', desc: 'उजवीकडील ग्राफ ड्रॅग करून 3D मध्ये फिरवा किंवा 2D वक्र पहा.' },
          { label: 'मराठीत ऐका', desc: 'मुख्य माहिती मराठी आवाजात ऐकण्यासाठी हे बटण दाबा.' },
          { label: 'A- / A / A+ आणि भाषा', desc: 'वरच्या पट्टीतून अक्षरांचा आकार किंवा English / हिन्दी / मराठी बदला.' },
        ],
        tip: 'हे संशोधन आणि गुणवत्ता तपासणी साधन आहे — डॉक्टरांच्या सल्ल्याचा पर्याय नाही.',
        targetSelector: '#home',
        publicAction: 'home',
        publicSectionId: 'home',
      },
      {
        id: 'pub-home-2',
        pageKey: 'public_home',
        pageTitle: 'मुख्यपृष्ठ',
        title: 'PAP-AUC चाचणी सोप्या शब्दांत कशी चालते?',
        body: 'नमुन्यातील जीवाणू व्हँकोमायसिन औषधाच्या वाढत्या पातळीवर किती टिकतात हे मोजले जाते आणि त्यांची तुलना मानक Mu3 नमुन्याशी केली जाते.',
        actions: [
          { label: '< 0.90 (हिरवा पट्टा)', desc: 'नेहमीच्या मर्यादेखाली — विशेष प्रतिरोध आढळला नाही.' },
          { label: '0.90 – 1.30 (पिवळा पट्टा)', desc: 'hVISA शी सुसंगत — तज्ज्ञ तपासणी आवश्यक.' },
          { label: '> 1.30 (लाल पट्टा)', desc: 'उच्च श्रेणी — तातडीने तज्ज्ञ पुनरावलोकन आवश्यक.' },
        ],
        tip: 'तळाशी असलेल्या ठिपक्यांच्या शब्दांवर (उदा. PAP-AUC, hVISA) क्लिक करून सोपा अर्थ वाचा.',
        targetSelector: '#pap-auc-explained',
        publicAction: 'home',
        publicSectionId: 'pap-auc-explained',
      },
      {
        id: 'pub-home-3',
        pageKey: 'public_home',
        pageTitle: 'मुख्यपृष्ठ',
        title: 'गावातून प्रयोगशाळेपर्यंत नमुना कसा प्रवास करतो?',
        body: 'गावातील नमुन्यावर रुग्णाचे नाव नसते — फक्त एक गुप्त कोड आणि QR लेबल असते. शीतपेटीतून (cold box) नमुना PHC मार्गे जिल्हा प्रयोगशाळेत पोहोचतो.',
        actions: [
          { label: '५ पायऱ्यांचा प्रवास', desc: 'प्रत्येक पायरीवर क्लिक करून पुढे किंवा मागे पहा.' },
          { label: 'फोटो गॅलरी', desc: 'प्रयोगशाळा आणि ग्रामीण आरोग्य सेवा कशा काम करतात ते स्लाइड करून पहा.' },
        ],
        targetSelector: '#sample-journey',
        publicAction: 'home',
        publicSectionId: 'sample-journey',
      },
      {
        id: 'pub-home-4',
        pageKey: 'public_home',
        pageTitle: 'मुख्यपृष्ठ',
        title: 'हे पोर्टल कोण वापरते आणि लॉगिन कसे करावे?',
        body: 'लॅब विश्लेषक, सूक्ष्मजीवशास्त्रज्ञ (Reviewer), ऑडिटर, PHC समन्वयक आणि आशा सेविका यांना त्यांच्या कामानुसार वेगवेगळे स्क्रीन दिसतात.',
        actions: [
          { label: 'Login / Demo Access', desc: 'सराव करण्यासाठी डेमो खात्याने लगेच आत जा किंवा खऱ्या खात्यात साइन इन करा.' },
          { label: 'Register', desc: 'नवीन कर्मचाऱ्यांसाठी खाते तयार करा.' },
        ],
        targetSelector: '#who-uses',
        publicAction: 'home',
        publicSectionId: 'who-uses',
      },
      {
        id: 'pub-login-1',
        pageKey: 'public_login',
        pageTitle: 'लॉगिन / डेमो',
        title: 'लॉगिन, फेस कॅमेरा किंवा डेमो खाते निवडा',
        body: 'तुमच्याकडे आधीच पासवर्ड किंवा फेस लॉक असल्यास येथे साइन इन करा. किंवा थेट पाहण्यासाठी खालील "Demo Access" बटणांवर क्लिक करून सराव मोडमध्ये प्रवेश करा.',
        actions: [
          { label: 'Password / Face Camera', desc: 'प्रत्यक्ष कर्मचाऱ्यांच्या सुरक्षित लॉगिनसाठी.' },
          { label: 'One-Click Demo Access', desc: 'खऱ्या डेटाला हात न लावता नकली डेटावर सर्व वैशिष्ट्ये पहा.' },
        ],
        targetSelector: '#main-content',
        publicAction: 'login',
      },
    ];
  }

  if (lang === 'hi') {
    return [
      {
        id: 'pub-home-1',
        pageKey: 'public_home',
        pageTitle: 'होम पेज',
        title: 'सूक्ष्मवेध (SukshmaVedh) क्या करता है?',
        body: 'यह पोर्टल प्रयोगशाला कर्मचारियों को दवा के प्रति बैक्टीरिया की प्रतिक्रिया जांचने और गांव से लैब तक जाने वाले सैंपलों का सुरक्षित रिकॉर्ड रखने में मदद करता है।',
        actions: [
          { label: '3D Surface / 2D Curve', desc: 'दाईं ओर के ग्राफ़ को माउस से घुमाकर 3D में देखें या 2D वक्र चुनें।' },
          { label: 'हिन्दी में सुनें', desc: 'मुख्य जानकारी आवाज़ में सुनने के लिए यह बटन दबाएं।' },
          { label: 'A- / A / A+ और भाषा', desc: 'ऊपरी पट्टी से अक्षरों का आकार या भाषा (English / हिन्दी / मराठी) बदलें।' },
        ],
        tip: 'यह एक प्रयोगशाला गुणवत्ता व शोध उपकरण है — यह डॉक्टर के निर्णय की जगह नहीं लेता।',
        targetSelector: '#home',
        publicAction: 'home',
        publicSectionId: 'home',
      },
      {
        id: 'pub-home-2',
        pageKey: 'public_home',
        pageTitle: 'होम पेज',
        title: 'PAP-AUC जांच आसान शब्दों में कैसे काम करती है?',
        body: 'सैंपल के बैक्टीरिया को अलग-अलग वैंकोमाइसिन मात्रा में रखकर देखा जाता है और उनकी तुलना मानक Mu3 नियंत्रण से की जाती है।',
        actions: [
          { label: '< 0.90 (हरा)', desc: 'सामान्य सीमा से नीचे।' },
          { label: '0.90 – 1.30 (पीला)', desc: 'hVISA श्रेणी के अनुरूप — विशेषज्ञ समीक्षा आवश्यक।' },
          { label: '> 1.30 (लाल)', desc: 'उच्च श्रेणी — तत्काल विशेषज्ञ जांच आवश्यक।' },
        ],
        tip: 'बिंदुदार शब्दों (जैसे PAP-AUC, hVISA) पर क्लिक करके सरल अर्थ देखें।',
        targetSelector: '#pap-auc-explained',
        publicAction: 'home',
        publicSectionId: 'pap-auc-explained',
      },
      {
        id: 'pub-home-3',
        pageKey: 'public_home',
        pageTitle: 'होम पेज',
        title: 'गांव से जिला लैब तक सैंपल कैसे पहुंचता है?',
        body: 'सैंपल पर किसी व्यक्ति का नाम नहीं होता, केवल एक गुप्त कोड और QR लेबल होता है। ठंडे बॉक्स (cold chain) से यह PHC होते हुए लैब जाता है।',
        actions: [
          { label: '5-चरणीय यात्रा', desc: 'किसी भी चरण पर क्लिक करके उसकी जानकारी पढ़ें।' },
          { label: 'फोटो स्लाइडर', desc: 'लैब और ग्रामीण स्वास्थ्य कार्य की झलकियां देखें।' },
        ],
        targetSelector: '#sample-journey',
        publicAction: 'home',
        publicSectionId: 'sample-journey',
      },
      {
        id: 'pub-home-4',
        pageKey: 'public_home',
        pageTitle: 'होम पेज',
        title: 'कौन-से उपयोगकर्ता क्या कर सकते हैं?',
        body: 'लैब एनालिस्ट, रिव्यूअर, ऑडिटर, PHC कोऑर्डिनेटर और आशा कार्यकर्ता — हर भूमिका को केवल अपने काम से जुड़े पेज दिखाई देते हैं।',
        actions: [
          { label: 'Login / Demo Access', desc: 'ऊपर दाईं ओर Login दबाकर तुरंत डेमो खातों से अभ्यास करें।' },
          { label: 'Register', desc: 'नए कर्मचारी अपना मानक खाता बना सकते हैं।' },
        ],
        targetSelector: '#who-uses',
        publicAction: 'home',
        publicSectionId: 'who-uses',
      },
      {
        id: 'pub-login-1',
        pageKey: 'public_login',
        pageTitle: 'लॉगिन / डेमो',
        title: 'पासवर्ड, फेस कैमरा या 1-क्लिक डेमो चुनें',
        body: 'आप अपने पासवर्ड या कैमरा फेस लॉक से लॉगिन कर सकते हैं, या बिना असली डेटा बदले सीखने के लिए नीचे किसी भी Demo Role पर क्लिक करें।',
        actions: [
          { label: 'Password / Camera Login', desc: 'असली लैब व PHC उपयोगकर्ताओं के लिए सुरक्षित प्रवेश।' },
          { label: 'Demo Access', desc: 'किसी भी भूमिका (Analyst, Reviewer, ASHA आदि) में एक क्लिक से प्रवेश।' },
        ],
        targetSelector: '#main-content',
        publicAction: 'login',
      },
    ];
  }

  return [
    {
      id: 'pub-home-1',
      pageKey: 'public_home',
      pageTitle: 'Home Overview',
      title: 'What SukshmaVedh Does (In Simple Words)',
      body: 'This portal helps lab teams measure how bacteria survive different antibiotic strengths (PAP-AUC) and safely track coded field samples from village health centers to district laboratories.',
      actions: [
        { label: '3D Surface / 2D Curve', desc: 'Drag the right-side graph to rotate it in 3D, or switch to a flat 2D line chart.' },
        { label: 'Listen', desc: 'Hear this overview spoken aloud in English, Hindi, or Marathi.' },
        { label: 'A- / A / A+ & Language', desc: 'Change text size or switch between English, Hindi, and Marathi in the top bar.' },
      ],
      tip: 'This is a lab research and quality-assurance tool — never a substitute for a doctor.',
      targetSelector: '#home',
      publicAction: 'home',
      publicSectionId: 'home',
    },
    {
      id: 'pub-home-2',
      pageKey: 'public_home',
      pageTitle: 'Home Overview',
      title: 'How the PAP-AUC Test Works',
      body: 'Scientists grow bacteria across increasing doses of vancomycin and compare the survival curve area against the standard Mu3 reference strain run at the same time.',
      actions: [
        { label: 'Below 0.90 (Green)', desc: 'Below hVISA cutoff under the selected protocol.' },
        { label: '0.90 – 1.30 (Amber)', desc: 'Compatible with hVISA — needs expert microbiology review.' },
        { label: 'Above 1.30 (Red)', desc: 'Higher resistance band — flagged for priority expert review.' },
      ],
      tip: 'Click any dotted term (like PAP-AUC or Mu3) anywhere on the site for a quick plain-English definition.',
      targetSelector: '#pap-auc-explained',
      publicAction: 'home',
      publicSectionId: 'pap-auc-explained',
    },
    {
      id: 'pub-home-3',
      pageKey: 'public_home',
      pageTitle: 'Home Overview',
      title: 'How Village Samples Move Safely',
      body: 'Field samples never carry patient names — only an anonymous code and QR label. They travel in cold-chain containers through the PHC to the district lab.',
      actions: [
        { label: '5-Step Journey Stepper', desc: 'Click any stage (1 to 5) to see what happens at each handoff.' },
        { label: 'Visual Gallery', desc: 'Browse real lab & rural health workflow cards using the arrows.' },
      ],
      targetSelector: '#sample-journey',
      publicAction: 'home',
      publicSectionId: 'sample-journey',
    },
    {
      id: 'pub-home-4',
      pageKey: 'public_home',
      pageTitle: 'Home Overview',
      title: 'Who Uses This App & Safety Boundaries',
      body: 'Each person sees only the tools for their role: Lab Analysts enter counts, Reviewers approve results, Auditors check logs, PHC Coordinators track shipments, and ASHA workers log field pickups.',
      actions: [
        { label: 'Login / Demo Access', desc: 'Sign in with a real account or try safe synthetic demo accounts.' },
        { label: 'Register', desc: 'Create a standard staff account.' },
      ],
      targetSelector: '#who-uses',
      publicAction: 'home',
      publicSectionId: 'who-uses',
    },
    {
      id: 'pub-login-1',
      pageKey: 'public_login',
      pageTitle: 'Login & Demo Access',
      title: 'Choose How to Sign In or Practice',
      body: 'Use your assigned password or Camera Face Lock to access real records, or click any Demo Role button to explore safely with synthetic practice data.',
      actions: [
        { label: 'Password / Face Camera Tab', desc: 'Secure sign-in for registered laboratory and PHC staff.' },
        { label: 'Demo Access Buttons', desc: 'One click logs you into a practice sandbox — switch roles anytime from the top-right user menu.' },
      ],
      targetSelector: '#main-content',
      publicAction: 'login',
    },
  ];
}

export function buildWorkspaceInteractiveTourSteps(
  user: AuthUser,
  lang: TribalLanguageCode
): TourStep[] {
  const role: UserRole = user.role;
  const perms = getRolePermissions(role);
  const steps: TourStep[] = [];

  const isMr = lang === 'mr';
  const isHi = lang === 'hi';

  // 1. Dashboard / Role Home
  if (role === 'ASHA_CHW') {
    steps.push(
      {
        id: 'ws-asha-1',
        pageKey: 'dashboard',
        pageTitle: isMr ? 'आशा कार्यस्थळ' : isHi ? 'आशा कार्यस्थल' : 'ASHA Field Home',
        title: isMr
          ? 'आशा कार्यस्थळ: तुमचे रोजचे काम सोपे करण्यासाठी'
          : isHi
          ? 'आशा कार्यस्थल: आपका रोज़ाना काम आसान बनाने के लिए'
          : 'Your ASHA Field Home (Big Simple Buttons)',
        body: isMr
          ? 'येथे गावातील नमुना नोंदवणे, PHC ला देणे, नमुना कुठे पोहोचला ते पाहणे आणि मराठी आवाजात आरोग्य माहिती ऐकणे — सर्वकाही सोप्या बटणांवर आहे.'
          : isHi
          ? 'यहाँ गांव के सैंपल दर्ज करना, PHC को सौंपना, सैंपल की स्थिति देखना और स्थानीय भाषा में ऑडियो संदेश सुनना — सब आसान बटनों में है।'
          : 'This screen gives you 4 big buttons so you can log a village swab, hand it off to your PHC, check its lab status, or listen to audio health guides.',
        actions: [
          {
            label: isMr ? '१. नवीन नमुना नोंदवा' : isHi ? '1. नया सैंपल दर्ज करें' : '1. Register New Sample',
            desc: isMr
              ? 'गट निवडा, नमुना कोड टाका आणि त्वरित QR कोड मिळवा (नावाशिवाय).'
              : isHi
              ? 'ब्लॉक चुनें, कोड डालें और बिना नाम का QR लेबल बनाएं।'
              : 'Pick your cluster and get an anonymous QR label without entering any patient name.',
          },
          {
            label: isMr ? '२. PHC ला सुपूर्द करा' : isHi ? '2. PHC को सौंपें' : '2. Hand Over to PHC',
            desc: isMr
              ? 'फक्त एका क्लिकने नमुना पाठवल्याची नोंद करा.'
              : isHi
              ? 'एक क्लिक में सैंपल भेजने की जानकारी दर्ज करें।'
              : 'Record in one tap that the sample was handed over to PHC staff.',
          },
        ],
        tip: isMr
          ? 'इंटरनेट नसले तरी काळजी करू नका — नोंदी फोनमध्ये सुरक्षित राहतात आणि नेटवर्क येताच आपोआप अपलोड होतात.'
          : isHi
          ? 'नेटवर्क न होने पर भी डेटा फोन में सुरक्षित रहता है और इंटरनेट आने पर अपने आप सिंक हो जाता है।'
          : 'No signal? Your entries save safely offline and sync automatically when internet returns.',
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'dashboard',
      },
      {
        id: 'ws-asha-2',
        pageKey: 'dashboard',
        pageTitle: isMr ? 'आशा कार्यस्थळ' : isHi ? 'आशा कार्यस्थल' : 'ASHA Field Home',
        title: isMr
          ? 'आवाज मार्गदर्शक आणि डेमो खाते बदलणे'
          : isHi
          ? 'वॉइस गाइड और डेमो खाता बदलना'
          : 'Voice Guide & Switching Demo Accounts',
        body: isMr
          ? '"ऐका" बटण दाबून तुम्ही मराठीत सूचना ऐकू शकता. तसेच वरच्या उजव्या कोपऱ्यातील नावावर क्लिक करून तुम्ही थेट इतर डेमो खात्यांमध्ये जाऊ शकता.'
          : isHi
          ? '"सुनें" बटन दबाकर आप हिन्दी/मराठी में निर्देश सुन सकते हैं। ऊपर दाईं ओर अपने नाम के मेनू से आप सीधे दूसरे डेमो खाते में भी जा सकते हैं।'
          : 'Tap the Listen button anytime to hear step-by-step instructions aloud. If you are in Demo mode, open your name menu at the top right to jump to any other demo role.',
        targetSelector: '[data-tour="user-menu"]',
        targetScreen: 'dashboard',
      }
    );
  } else if (role === 'PHC_COORDINATOR') {
    steps.push(
      {
        id: 'ws-phc-1',
        pageKey: 'dashboard',
        pageTitle: isMr ? 'PHC डॅशबोर्ड' : isHi ? 'PHC डैशबोर्ड' : 'PHC Dashboard',
        title: isMr
          ? 'PHC नमुन्यांची स्थिती एका नजरेत'
          : isHi
          ? 'PHC सैंपल की स्थिति एक नज़र में'
          : 'Track All PHC Samples at a Glance',
        body: isMr
          ? 'येथे किती नमुने नोंदवले गेले, किती पाठवायचे बाकी आहेत, किती प्रवासात आहेत आणि शीतपेटीतील (cold-chain) कोणताही इशारा आहे का ते लगेच दिसते.'
          : isHi
          ? 'यहाँ कितने सैंपल दर्ज हुए, कितने भेजने बाकी हैं, कितने रास्ते में हैं और कोल्ड-चेन का कोई अलर्ट है या नहीं — सब एक साथ दिखता है।'
          : 'See counts of Registered, Pending Dispatch, In Transit, Received at Lab, and Cold-Chain Alerts right at the top.',
        actions: [
          {
            label: isMr ? 'QR / नमुना शोधा' : isHi ? 'QR / सैंपल खोजें' : 'QR / Sample Lookup',
            desc: isMr
              ? 'कोणताही नमुना कोड टाकून त्याचा संपूर्ण ९-टप्प्यांचा प्रवास पहा.'
              : isHi
              ? 'कोई भी कोड डालकर उसकी पूरी 9-चरणीय यात्रा देखें।'
              : 'Type or scan any code to inspect its complete 9-stage timeline.',
          },
          {
            label: isMr ? 'त्वरित पाठवा (Dispatch)' : isHi ? 'त्वरित भेजें (Dispatch)' : 'Quick Dispatch',
            desc: isMr
              ? 'तयार नमुने एका क्लिकवर जिल्हा प्रयोगशाळेकडे रवाना करा.'
              : isHi
              ? 'तैयार सैंपल को एक क्लिक में जिला लैब भेजें।'
              : 'Mark prepared samples as dispatched toward the referral lab in one click.',
          },
        ],
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'dashboard',
      }
    );
  } else {
    steps.push(
      {
        id: 'ws-dash-1',
        pageKey: 'dashboard',
        pageTitle: isMr ? 'डॅशबोर्ड' : isHi ? 'डैशबोर्ड' : 'Dashboard',
        title: isMr
          ? 'तुमचा मुख्य कार्य-सारांश (Dashboard)'
          : isHi
          ? 'आपका मुख्य डैशबोर्ड (सरल सारांश)'
          : 'Your Main Overview & Live Metrics',
        body: isMr
          ? 'हा स्क्रीन तुम्हाला एकूण प्रयोग, गुणवत्ता तपासणीची (QA) स्थिती, पुनरावलोकनासाठी प्रलंबित चाचण्या आणि अलीकडील प्रयोग दाखवतो.'
          : isHi
          ? 'यह पेज आपको कुल प्रयोग, QA स्थिति, समीक्षा के लिए बाकी रन और हालिया प्रयोग एक जगह दिखाता है।'
          : 'This screen gives you a clear summary of total lab runs, items needing review or QA checks, and your recent experiments.',
        actions: [
          {
            label: isMr ? 'कोणत्याही प्रयोगावर क्लिक करा' : isHi ? 'किसी भी रन पर क्लिक करें' : 'Click Any Run Row',
            desc: isMr
              ? 'त्या प्रयोगाचा डेटा, ग्राफ आणि रिपोर्ट थेट उघडण्यासाठी.'
              : isHi
              ? 'उस रन का डेटा, ग्राफ़ और रिपोर्ट तुरंत खोलने के लिए।'
              : 'Jump straight into that run’s colony counts, graphs, QA check, or report.',
          },
          ...(perms.canCreateExperiment
            ? [
                {
                  label: isMr ? 'नवीन प्रयोग / डेमो डेटा' : isHi ? 'नया प्रयोग / डेमो रन' : 'New Experiment / Load Demo',
                  desc: isMr
                    ? 'नवीन चाचणी सुरू करा किंवा नमुना सराव डेटा लोड करा.'
                    : isHi
                    ? 'नया प्रयोग शुरू करें या अभ्यास के लिए सैंपल डेटा लोड करें।'
                    : 'Start a fresh lab run or load a ready-made sample dataset.',
                },
              ]
            : []),
        ],
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'dashboard',
      },
      {
        id: 'ws-dash-2',
        pageKey: 'dashboard',
        pageTitle: isMr ? 'डॅशबोर्ड' : isHi ? 'डैशबोर्ड' : 'Dashboard',
        title: isMr
          ? 'डावा मेनू आणि झटपट डेमो खाते बदल'
          : isHi
          ? 'बायां नेविगेशन और डेमो स्विचर'
          : 'Left Navigation & Quick Account Menu',
        body: isMr
          ? 'डाव्या बाजूच्या मेनूमधून तुम्ही प्रयोग, PAP-AUC ग्राफ, गुणवत्ता तपासणी (QA) किंवा रिपोर्ट्स या पानांवर जाऊ शकता. डेमो खात्यात असाल तर वरच्या उजव्या मेनूतून थेट दुसरे डेमो खाते निवडता येते.'
          : isHi
          ? 'बाईं ओर की पट्टी से आप प्रयोग, PAP-AUC चार्ट, QA या रिपोर्ट्स पर जा सकते हैं। डेमो मोड में ऊपर दाईं ओर अपने नाम पर क्लिक करके सीधे दूसरा डेमो खाता चुनें।'
          : 'Use the left sidebar to switch between Experiments, Graphs, QA, Sample Tracking, Reports, and Help. In Demo mode, click your name at the top right to switch demo roles directly.',
        targetSelector: '[data-tour="sidebar-nav"]',
        targetScreen: 'dashboard',
      }
    );
  }

  // 2. Lab Pages
  if (perms.canViewLabRecords) {
    steps.push(
      {
        id: 'ws-exp-1',
        pageKey: 'experiments',
        pageTitle: isMr ? 'प्रयोग व CSV डेटा' : isHi ? 'प्रयोग व CSV अपलोड' : 'Experiments & Data',
        title: isMr
          ? 'प्रयोग निवडणे, कॉलनी मोजणी व CSV अपलोड'
          : isHi
          ? 'प्रयोग चुनना, कॉलोनी गिनती और CSV अपलोड'
          : 'Enter Plate Counts or Upload a CSV Spreadsheet',
        body: isMr
          ? 'येथे प्रत्येक व्हँकोमायसिन पातळीवर किती जीवाणू कॉलनी वाढल्या ते भरता येते किंवा CSV फाईल थेट अपलोड करून तपासता येते.'
          : isHi
          ? 'यहाँ आप प्रत्येक वैंकोमाइसिन स्तर पर कॉलोनी गिनती दर्ज कर सकते हैं या अपनी CSV स्प्रेडशीट अपलोड करके तुरंत जांच सकते हैं।'
          : 'Use the bar at the top to pick a run, then type colony counts directly into the table or upload a CSV file with preview and error checking.',
        actions: [
          {
            label: isMr ? 'वरचा Active Run निवडक' : isHi ? 'ऊपर Active Run चयन' : 'Active Run Picker (Top)',
            desc: isMr
              ? 'तुम्हाला हवा तो प्रयोग येथे निवडा — सर्व पाने त्याच प्रयोगाचा डेटा दाखवतील.'
              : isHi
              ? 'यहाँ से रन बदलें — सभी लैब पेज उसी रन का डेटा दिखाएंगे।'
              : 'Pick which run you are inspecting; all lab tabs stay synced to this run.',
          },
          {
            label: isMr ? 'CSV Import & Column Map' : isHi ? 'CSV अपलोड और कॉलम मैपिंग' : 'Upload CSV & Preview',
            desc: isMr
              ? 'चुका असलेली ओळ जतन होण्यापूर्वीच लाल रंगात दिसते.'
              : isHi
              ? 'सेव होने से पहले ही गलत या खाली सेल स्पष्ट दिख जाते हैं।'
              : 'Map columns and catch typos or missing dilutions before saving.',
          },
          {
            label: isMr ? 'Calculate PAP-AUC' : isHi ? 'PAP-AUC गणना करें' : 'Calculate PAP-AUC',
            desc: isMr
              ? 'डेटा पूर्ण झाल्यावर अचूक वक्र व गुणोत्तर काढण्यासाठी दाबा.'
              : isHi
              ? 'डेटा पूरा होने पर वक्र और अनुपात निकालने के लिए दबाएं।'
              : 'Computes log10 CFU/mL curves and Test/Mu3 ratios.',
          },
        ],
        targetSelector: '[data-tour="active-run-bar"]',
        targetScreen: 'experiments',
      },
      {
        id: 'ws-ana-1',
        pageKey: 'analysis',
        pageTitle: isMr ? 'PAP-AUC विश्लेषण' : isHi ? 'PAP-AUC विश्लेषण' : 'PAP-AUC Analysis',
        title: isMr
          ? '2D आणि 3D सर्व्हायव्हल ग्राफ व तुलना'
          : isHi
          ? '2D और 3D सर्वाइवल ग्राफ़ और तुलना'
          : 'Explore Interactive 2D & 3D PAP-AUC Curves',
        body: isMr
          ? 'येथे चाचणी केलेले नमुने आणि मानक Mu3 नियंत्रण यांचे वक्र एकाच वेळी 2D किंवा 3D पृष्ठभागावर पाहता येतात, तसेच दोन प्रयोगांची समोरासमोर तुलनाही करता येते.'
          : isHi
          ? 'यहाँ आप टेस्ट आइसोलेट और Mu3 नियंत्रण वक्रों को 2D या 3D रूप में देख सकते हैं, या दो अलग प्रयोगों की आमने-सामने तुलना कर सकते हैं।'
          : 'Inspect survival curves in 2D or 3D, check Test/Mu3 ratios against thresholds, and compare two runs side by side.',
        actions: [
          {
            label: isMr ? '2D वक्र / 3D पृष्ठभाग बटण' : isHi ? '2D वक्र / 3D सतह बटन' : '2D Curve / 3D Surface Toggle',
            desc: isMr
              ? 'होमपेजसारखा फिरवता येणारा 3D ग्राफ येथेही पाहण्यासाठी 3D निवडा.'
              : isHi
              ? 'होम पेज जैसा घुमाने वाला 3D ग्राफ़ यहाँ भी देखने के लिए 3D चुनें।'
              : 'Switch to 3D Surface to drag, rotate, zoom, and scrub concentrations just like the home page.',
          },
          {
            label: isMr ? 'तुलना मोड (Comparative)' : isHi ? 'तुलना मोड (Comparative)' : 'Single Run / Comparative Mode',
            desc: isMr
              ? 'वरच्या टॅबमधून एकाच वेळी दोन प्रयोग शेजारी शेजारी पहा.'
              : isHi
              ? 'शीर्ष टैब से एक साथ दो प्रयोग अगल-बगल देखें।'
              : 'Compare two separate lab runs, protocol versions, and curves side by side.',
          },
          {
            label: isMr ? 'Protocol Settings' : isHi ? 'प्रोटोकॉल सेटिंग्स' : 'Protocol Settings',
            desc: isMr
              ? 'Reviewers/Admins येथे व्हँकोमायसिन श्रेणी व मर्यादा अद्ययावत करू शकतात.'
              : isHi
              ? 'रिव्यूअर/एडमिन यहाँ सांद्रता और सीमा मान अपडेट कर सकते हैं।'
              : 'Reviewers & Admins can view version history or update thresholds with a documented reason.',
          },
        ],
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'analysis',
      },
      {
        id: 'ws-qa-1',
        pageKey: 'qa',
        pageTitle: isMr ? 'गुणवत्ता तपासणी (QA)' : isHi ? 'गुणवत्ता जांच (QA)' : 'Quality Assurance',
        title: isMr
          ? '९-नियमांची तपासणी व सोप्या शब्दांत इशारे'
          : isHi
          ? '9-नियम जांच और सरल शब्दों में चेतावनी'
          : '9-Rule Quality Check & Reviewer Sign-Off',
        body: isMr
          ? 'कोणतीही आकडेवारी चुकली असल्यास (उदा. Mu3 नियंत्रण नसणे किंवा 0 कॉलनी नियम न निवडणे), येथे स्पष्ट लाल/पिवळा इशारा मिळतो आणि एका क्लिकवर चुकलेल्या ओळीवर जाता येते.'
          : isHi
          ? 'यदि डेटा में कोई कमी हो (जैसे Mu3 नियंत्रण गायब होना या 0-कॉलोनी नियम), तो यहाँ लाल/पीली चेतावनी दिखती है और आप एक क्लिक में उस पंक्ति पर जा सकते हैं।'
          : 'Automatic checks verify Mu3 control, concentration grids, zero-colony rules, and metadata before results can be approved.',
        actions: [
          {
            label: isMr ? 'Explain Flag' : isHi ? 'फ़्लैग समझाएं' : 'Explain Flag',
            desc: isMr
              ? 'तांत्रिक इशाऱ्याचा अर्थ अगदी सोप्या भाषेत वाचण्यासाठी दाबा.'
              : isHi
              ? 'तकनीकी चेतावनी का आसान मतलब पढ़ने के लिए दबाएं।'
              : 'Get a plain-language explanation of why a QA flag appeared and how to fix it.',
          },
          {
            label: isMr ? 'Approve / Return' : isHi ? 'स्वीकृत / वापस करें' : 'Approve / Return Run',
            desc: isMr
              ? 'पुनरावलोकनकर्ते (Reviewers) टिप्पणीसह प्रयोग मंजूर किंवा परत पाठवू शकतात.'
              : isHi
              ? 'रिव्यूअर टिप्पणी के साथ प्रयोग को स्वीकृत या सुधार के लिए वापस भेज सकते हैं।'
              : 'Reviewers sign off completed runs or send them back with notes; every decision is logged.',
          },
        ],
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'qa',
      },
      {
        id: 'ws-rep-1',
        pageKey: 'reports',
        pageTitle: isMr ? 'रिपोर्ट्स व डाउनलोड' : isHi ? 'रिपोर्ट्स व डाउनलोड' : 'Reports & Exports',
        title: isMr
          ? 'PDF अहवाल, CSV डेटा आणि सामुदायिक सारांश'
          : isHi
          ? 'PDF रिपोर्ट, CSV डेटा और सरल सारांश'
          : 'Download PDF Reports, CSV Data & Community Summaries',
        body: isMr
          ? 'येथून तुम्ही प्रयोगशाळेचा संपूर्ण PDF अहवाल, कच्चा/गणना केलेला CSV डेटा आणि ग्रामीण कार्यकर्त्यांसाठी सोपा सारांश तयार करून ऐकू शकता.'
          : isHi
          ? 'यहाँ से आप लैब की पूरी PDF रिपोर्ट, कच्चा व गणना किया गया CSV डेटा डाउनलोड कर सकते हैं और समुदाय के लिए सरल सारांश सुन सकते हैं।'
          : 'Export print-ready PDF lab reports, raw or derived CSV files, and plain-language community summaries with voice readout.',
        actions: [
          {
            label: isMr ? 'Download PDF / Print' : isHi ? 'PDF डाउनलोड / प्रिंट' : 'Download PDF / Print',
            desc: isMr
              ? 'चार्ट, गुणोत्तर तक्ता आणि QA स्थितीसह स्वच्छ अहवाल तयार करा.'
              : isHi
              ? 'चार्ट, अनुपात तालिका और QA स्थिति के साथ साफ़ रिपोर्ट बनाएं।'
              : 'Generates a structured A4 PDF report including vector curves and review history.',
          },
          {
            label: isMr ? 'ऐका (Voice Readout)' : isHi ? 'सुनें (ऑडियो)' : 'Listen to Summary',
            desc: isMr
              ? 'मराठी, हिंदी किंवा इंग्रजीत सारांश थेट ऐका.'
              : isHi
              ? 'मराठी, हिन्दी या अंग्रेजी में सारांश सुनें।'
              : 'Hear the plain-language summary spoken in Marathi, Hindi, or English.',
          },
        ],
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'reports',
      }
    );
  }

  // 3. Field & PHC Outreach Pages
  if (perms.canViewOutreachRecords) {
    steps.push({
      id: 'ws-samples-1',
      pageKey: 'samples',
      pageTitle: isMr ? 'नमुना ट्रॅकिंग व QR' : isHi ? 'सैंपल ट्रैकिंग व QR' : 'Sample Tracking & QR',
      title: isMr
        ? 'नमुन्याचा ९-टप्प्यांचा प्रवास व ऑफलाइन सिंक'
        : isHi
        ? 'सैंपल की 9-चरणीय यात्रा और ऑफ़लाइन सिंक'
        : 'Track Samples, Print QR Codes & Work Offline',
      body: isMr
        ? 'प्रत्येक नमुन्याची गोपनीय नोंद करा, QR कोड तयार करा, शीतपेटी तापमान नोंदवा आणि इंटरनेट नसताना ऑफलाइन जतन करून नंतर सिंक करा.'
        : isHi
        ? 'हर सैंपल को गुमनाम कोड के साथ दर्ज करें, QR लेबल बनाएं, तापमान जांचें और इंटरनेट न होने पर ऑफ़लाइन सहेजकर बाद में सिंक करें।'
        : 'Log anonymized field pickups, print offline QR codes, check cold-chain evidence, and sync queued drafts when back online.',
      actions: [
        {
          label: isMr ? 'QR / कोड शोधा' : isHi ? 'QR / कोड खोजें' : 'QR Lookup',
          desc: isMr
            ? 'कोणताही नमुना कोड टाकून त्याची आत्ताची स्थिती पहा.'
            : isHi
            ? 'कोई भी कोड डालकर तुरंत वर्तमान स्थिति देखें।'
            : 'Inspect full chain-of-custody events for any authorized sample code.',
        },
        {
          label: isMr ? 'Offline Queue' : isHi ? 'ऑफ़लाइन कतार' : 'Offline Sync Queue',
          desc: isMr
            ? 'सिग्नल नसताना सेव्ह केलेले नमुने नेटवर्क येताच येथून पाठवा.'
            : isHi
            ? 'बिना नेटवर्क सहेजे गए सैंपल इंटरनेट आने पर यहाँ से सिंक करें।'
            : 'Stores drafts locally in your browser/device and syncs safely with conflict checks.',
        },
      ],
      targetSelector: '[data-tour="main-workspace"]',
      targetScreen: 'samples',
    });

    if (role !== 'ASHA_CHW') {
      steps.push({
        id: 'ws-phc-net-1',
        pageKey: 'phc_network',
        pageTitle: isMr ? 'PHC नेटवर्क' : isHi ? 'PHC नेटवर्क' : 'PHC Network',
        title: isMr
          ? 'सक्रिय PHC केंद्र, प्रयोगशाळा आणि शीत-साखळी स्थिती'
          : isHi
          ? 'सक्रिय PHC केंद्र, लैब और कोल्ड-चेन स्थिति'
          : 'Active PHC Clusters & Lab Dispatch Network',
        body: isMr
          ? 'कोणते ग्रामीण PHC गट कोणत्या जिल्हा प्रयोगशाळेशी जोडलेले आहेत, आणि डेमो विरुद्ध नोंदणीकृत केंद्रे कशी वेगळी आहेत ते येथे पहा.'
          : isHi
          ? 'देखें कि कौन-से ग्रामीण PHC क्लस्टर किस जिला लैब से जुड़े हैं और डेमो तथा पंजीकृत केंद्रों की स्थिति क्या है।'
          : 'Monitor connected rural PHC clusters, linked referral laboratories, delay warnings, and demo vs. registered facilities.',
        targetSelector: '[data-tour="main-workspace"]',
        targetScreen: 'phc_network',
      });
    }

    steps.push({
      id: 'ws-field-ops-1',
      pageKey: 'field_ops',
      pageTitle: isMr
        ? 'आरोग्य कार्ड्स व समुदाय सेवा'
        : isHi
        ? 'स्वास्थ्य कार्ड व आउटरीच'
        : role === 'ASHA_CHW'
        ? 'Audio Health Cards'
        : 'Field Outreach & Camps',
      title: isMr
        ? 'मराठी/हिंदी/इंग्रजी ऑडिओ आरोग्य कार्ड्स व शिबिरे'
        : isHi
        ? 'मराठी/हिन्दी/अंग्रेज़ी ऑडियो स्वास्थ्य कार्ड व शिविर'
        : 'Multilingual Audio Health Guides & Village Camps',
      body: isMr
        ? 'गावकऱ्यांना औषध पूर्ण का करावे आणि स्वच्छतेचे महत्त्व समजावून सांगण्यासाठी मोठ्या आवाजातील कार्ड्स येथे आहेत — आता सर्व ब्राउझरवर मराठी आवाजासह!'
        : isHi
        ? 'ग्रामीण परिवारों को दवा का पूरा कोर्स और स्वच्छता समझाने के लिए यहाँ ऑडियो कार्ड हैं — अब मराठी, हिन्दी और अंग्रेज़ी आवाज़ के साथ!'
        : 'Play plain-language community counseling cards aloud in Marathi, Hindi, or English, generate ASHA run summaries, and schedule mobile outreach camps.',
      actions: [
        {
          label: isMr ? 'मराठी / हिन्दी / English निवडा' : isHi ? 'मराठी / हिन्दी / English चुनें' : 'Language Switcher',
          desc: isMr
            ? 'भाषा बदलून "ऐका" दाबल्यास त्याच भाषेत स्पष्ट आवाज ऐकू येतो.'
            : isHi
            ? 'भाषा बदलकर "सुनें" दबाने पर उसी भाषा में साफ़ आवाज़ चलती है।'
            : 'Pick a language and press Listen — Marathi uses server-side voice synthesis when needed.',
        },
      ],
      targetSelector: '[data-tour="main-workspace"]',
      targetScreen: 'field_ops',
    });
  }

  // 4. Audit Logs
  if (perms.canViewAuditHistory) {
    steps.push({
      id: 'ws-audit-1',
      pageKey: 'audit_logs',
      pageTitle: isMr ? 'ऑडिट नोंदी' : isHi ? 'ऑडिट लॉग' : 'Audit Logs',
      title: isMr
        ? 'बदल न करता येणारा सुरक्षा व कृती इतिहास'
        : isHi
        ? 'अपरिवर्तनीय सुरक्षा और कार्य इतिहास'
        : 'Immutable System Audit History',
      body: isMr
        ? 'प्रत्येक लॉगिन, प्रयोगातील बदल, मर्यादा अद्ययावत करणे आणि पुनरावलोकन निर्णय येथे वेळ व वापरकर्त्याच्या भूमिकेसह कायमस्वरूपी नोंदवले जातात.'
        : isHi
        ? 'हर लॉगिन, प्रयोग संशोधन, प्रोटोकॉल सीमा बदलाव और समीक्षा निर्णय यहाँ समय और भूमिका के साथ स्थायी रूप से दर्ज रहते हैं।'
        : 'Every login, observation edit, protocol threshold update, and QA sign-off is permanently recorded with actor, timestamp, and reason.',
      targetSelector: '[data-tour="main-workspace"]',
      targetScreen: 'audit_logs',
    });
  }

  // 5. Help Centre
  steps.push({
    id: 'ws-help-1',
    pageKey: 'help',
    pageTitle: isMr ? 'मदत केंद्र' : isHi ? 'सहायता केंद्र' : 'Help Centre',
    title: isMr
      ? 'शब्दांचा सोपा अर्थ आणि ऑडिओ तपासणी'
      : isHi
      ? 'सरल शब्दकोश और ऑडियो जांच उपकरण'
      : 'Plain Glossary & Live Marathi/Hindi/English Voice Check',
    body: isMr
      ? 'कोणताही वैज्ञानिक शब्द समजला नसेल तर येथे शोधा. तसेच तुमच्या उपकरणावर मराठी, हिंदी आणि इंग्रजी आवाज नीट चालतो का ते येथे तपासा.'
      : isHi
      ? 'यदि कोई वैज्ञानिक शब्द कठिन लगे तो यहाँ सरल अर्थ खोजें। साथ ही जांचें कि आपके डिवाइस पर मराठी, हिन्दी और अंग्रेज़ी आवाज़ चल रही है या नहीं।'
      : 'Search plain-language definitions of technical terms anytime, follow your role checklist, and test live Marathi/Hindi/English audio playback.',
    targetSelector: '[data-tour="main-workspace"]',
    targetScreen: 'help',
  });

  // 6. Settings
  steps.push({
    id: 'ws-settings-1',
    pageKey: 'settings',
    pageTitle: isMr ? 'सेटिंग्ज' : isHi ? 'सेटिंग्स' : 'Settings',
    title: isMr
      ? 'भाषा, अक्षर आकार, फेस लॉक आणि खाते सुरक्षा'
      : isHi
      ? 'भाषा, फ़ॉन्ट आकार, फेस लॉक और खाता सुरक्षा'
      : 'Personal Preferences, Face Lock & Security Settings',
    body: isMr
      ? 'येथे तुमची पसंतीची भाषा, मोठे अक्षर, उच्च कॉन्ट्रास्ट मोड, पासवर्ड बदलणे आणि कॅमेरा फेस लॉगिन नियंत्रित करा. प्रशासकांना येथे कर्मचारी खाती व्यवस्थापित करता येतात.'
      : isHi
      ? 'यहाँ अपनी भाषा, अक्षरों का आकार, हाई कॉन्ट्रास्ट मोड, पासवर्ड और कैमरा फेस लॉगिन सेट करें। एडमिन यहीं से कर्मचारी खाते प्रबंधित कर सकते हैं।'
      : 'Customize your language, font size, high-contrast theme, password, and Camera Face Login. System Admins can also manage staff roles and locked accounts here.',
    targetSelector: '[data-tour="main-workspace"]',
    targetScreen: 'settings',
  });

  // 7. Embedded Overview (if visited)
  steps.push({
    id: 'ws-overview-1',
    pageKey: 'overview',
    pageTitle: isMr ? 'प्रकल्प ओळख' : isHi ? 'पोर्टल परिचय' : 'Portal Overview',
    title: isMr
      ? 'प्रकल्पाची संपूर्ण ओळख (कामाच्या आतच पहा)'
      : isHi
      ? 'पूरे पोर्टल का सरल परिचय (डैशबोर्ड के अंदर)'
      : 'Full Platform Overview Inside Your Workspace',
    body: isMr
      ? 'लॉगआउट न करता कधीही PAP-AUC पद्धत, नमुन्यांचा ५-टप्प्यांचा प्रवास आणि प्रणालीच्या मर्यादा येथे पुन्हा पाहता येतात.'
      : isHi
      ? 'बिना लॉगआउट किए आप यहाँ से कभी भी PAP-AUC विधि, सैंपल यात्रा और सीमाओं की पूरी जानकारी देख सकते हैं।'
      : 'Review the plain-language PAP-AUC guide, 3D curve preview, 5-stage sample journey, and scope limits anytime without signing out.',
    targetSelector: '[data-tour="main-workspace"]',
    targetScreen: 'overview',
  });

  return steps;
}
