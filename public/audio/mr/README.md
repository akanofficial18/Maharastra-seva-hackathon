# Marathi Voice Recording Scripts (`public/audio/mr/`)

> **Important Status Note:** None of the five `.mp3` recordings below are bundled in the repository yet.
> SukshmaVedh does **not** ship placeholder/fake MP3 files and **never** silently falls back to a Hindi (`hi-IN`) or English (`en-*`) voice when Marathi (`mr-IN`) is selected.
> Once real native Marathi recordings are placed at the exact paths below, the frontend automatically detects them (via `HEAD` + `Content-Type: audio/*`) and plays them in Community Health Cards, ASHA Field Home, and Help Centre → Audio Diagnostics.

## Recommended Recording Technical Specs
- **Format**: `.mp3` (MPEG-1 Layer III), Mono, `44.1 kHz`, `64–96 kbps` CBR
- **Voice & Pace**: Native Marathi speaker (clear rural Maharashtra diction), calm instructional pace (~0.9× natural speed), minimal background noise, 0.3s lead-in and lead-out silence.
- **Verification**: After adding the files, open **Help Centre → Marathi, Hindi & English Audio Diagnostics** in the running web app and confirm each row changes from `MISSING FILE` to `VERIFIED AUDIO`.

---

## 1. Full Medicine Course Completion
- **Exact Path**: `public/audio/mr/antibiotic_completion.mp3`
- **Used In**: Community Health Card (`card-antibiotic-course`) & Audio Diagnostics
- **Verbatim Marathi Script**:
  > औषधांचा पूर्ण कोर्स वेळेवर पूर्ण करा. औषधे अर्धवट सोडू नका. उरलेली औषधे इतर कोणालाही देऊ नका.
- **Extended Card Reading (Optional Longer Take)**:
  > औषधांचा पूर्ण कोर्स वेळेवर पूर्ण करा. औषधे अर्धवट सोडल्यास जंतू अधिक चिवट होतात आणि नंतर बरे होण्यास जास्त वेळ लागतो. प्राथमिक आरोग्य केंद्रातील डॉक्टर किंवा आरोग्य सेवकांनी सांगितलेले सर्व दिवस औषध घ्या. उरलेली औषधे तपासणीशिवाय इतर कोणालाही देऊ नका. ताप किंवा जखमेची सूज परत आल्यास तात्काळ आशा ताई किंवा फिरत्या दवाखान्याशी संपर्क साधा.
- **English Reference**: Finish your full medicine course on time. Do not stop medicines early. Never share leftover medicines with anyone else.

---

## 2. Clean Water & Safe Wound Care
- **Exact Path**: `public/audio/mr/wound_hygiene.mp3`
- **Used In**: Community Health Card (`card-wound-hygiene`)
- **Verbatim Marathi Script**:
  > जखम स्वच्छ आणि कोरडी ठेवा. पट्टी बदलण्यापूर्वी साबणाने हात धुवा आणि जखमेवर माती किंवा राख लावू नका.
- **Extended Card Reading (Optional Longer Take)**:
  > स्वच्छ पाणी आणि जखमेची सुरक्षित काळजी. जखम स्वच्छ आणि कोरडी ठेवल्यास घरातील इतर सदस्यांना संसर्ग पसरत नाही. पट्टीला हात लावण्यापूर्वी साबण आणि स्वच्छ पाण्याने हात धुवा. उघडी जखम स्वच्छ कापड किंवा आरोग्य सेवकांनी दिलेल्या पट्टीने झाकून ठेवा. उघड्या जखमेवर माती, राख किंवा कच्चा पाला लावणे टाळा.
- **English Reference**: Keep wounds clean and dry. Wash hands with soap before changing bandages and do not apply mud or ash to open wounds.

---

## 3. Anonymized Village Sample Journey & Cold Chain
- **Exact Path**: `public/audio/mr/sample_journey.mp3`
- **Used In**: Community Health Card (`card-sample-journey`)
- **Verbatim Marathi Script**:
  > नमुन्यावर तुमचे नाव नसते तर फक्त सांकेतिक कोड असतो. २४ तासांत थंड पेटीतून नमुना प्रयोगशाळेत पोहोचवला जातो.
- **Extended Card Reading (Optional Longer Take)**:
  > गावातून प्रयोगशाळेपर्यंत नमुन्याचा सुरक्षित प्रवास. नमुने वैयक्तिक नावाशिवाय केवळ सांकेतिक कोडसह थंड पेटीतून जिल्हा प्रयोगशाळेत पाठवले जातात. आरोग्य सेवक नमुन्यावर फक्त सांकेतिक कोड नोंदवतात, कोणतीही वैयक्तिक ओळख नाही. अचूक तपासणीसाठी आइस-बॉक्स थंड ठेवून २४ तासांच्या आत प्रयोगशाळेत पोहोचवा. प्रयोगशाळेची गुणवत्ता तपासणी पूर्ण झाल्यावर स्थिती तुमच्या आरोग्य केंद्राकडे परत येते.
- **English Reference**: Your sample carries only an anonymous code, not your name. It is transported in a cooled box to the laboratory within 24 hours.

---

## 4. ASHA / CHW Sample Registration & QR Label Guide
- **Exact Path**: `public/audio/mr/asha_sample_registration.mp3`
- **Used In**: ASHA / CHW Field Home (`AshaFieldView.tsx` — Register Sample tab)
- **Verbatim Marathi Script**:
  > गोळा केलेला नमुना नोंदवा. सांकेतिक नमुना कोड टाका, प्राथमिक आरोग्य केंद्र व गावाचे नाव निवडा, नमुन्याचा प्रकार निवडा, आइस-बॉक्स तपासा आणि क्यूआर कोड पाहण्यासाठी सेव्ह करा. रुग्णाचे नाव कधीही लिहू नका.
- **English Reference**: Register a collected sample. Enter the anonymous sample code, select the Primary Health Centre and village name, choose the sample type, check the ice box, and tap Save to view the QR code. Never write patient names.

---

## 5. ASHA / CHW PHC Handover Guide
- **Exact Path**: `public/audio/mr/asha_phc_handover.mp3`
- **Used In**: ASHA / CHW Field Home (`AshaFieldView.tsx` — PHC Handover tab)
- **Verbatim Marathi Script**:
  > नमुना प्राथमिक आरोग्य केंद्रात किंवा कुरिअरकडे देताना, स्थिती नोंदवण्यासाठी पीएचसीला सुपूर्द किंवा प्रयोगशाळेकडे रवाना बटण दाबा.
- **English Reference**: When handing over a sample at the Primary Health Centre or to the courier, tap "Handed Over at PHC" or "Sent to Lab Courier" to record its status.
