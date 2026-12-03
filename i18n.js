// English / Tamil / Sinhala text for the public page
export const LANGS = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "si", label: "සිංහල" },
];

const T = {
  collected:   { en: "Collected", ta: "சேகரிக்கப்பட்டது", si: "එකතු වූ මුදල" },
  target:      { en: "Target", ta: "இலக்கு", si: "ඉලක්කය" },
  remaining:   { en: "Still needed", ta: "இன்னும் தேவை", si: "තවත් අවශ්‍යයි" },
  donations:   { en: "Donations", ta: "நன்கொடைகள்", si: "පරිත්‍යාග" },
  reached:     { en: "Target reached — JazakAllah Khairan!", ta: "இலக்கு எட்டப்பட்டது — ஜஸாகல்லாஹு கைரன்!", si: "ඉලක්කය සපුරා ඇත — ජසාකල්ලාහු ඛයිරන්!" },
  donateNow:   { en: "Donate now", ta: "நன்கொடை செய்ய", si: "පරිත්‍යාග කරන්න" },
  shareWa:     { en: "Share on WhatsApp", ta: "WhatsApp இல் பகிர", si: "WhatsApp හි බෙදාගන්න" },
  copyLink:    { en: "Copy link", ta: "இணைப்பை நகலெடு", si: "සබැඳිය පිටපත් කරන්න" },
  bankDetails: { en: "Bank details", ta: "வங்கி விவரங்கள்", si: "බැංකු විස්තර" },
  bank:        { en: "Bank", ta: "வங்கி", si: "බැංකුව" },
  branch:      { en: "Branch", ta: "கிளை", si: "ශාඛාව" },
  accName:     { en: "Account name", ta: "கணக்கு பெயர்", si: "ගිණුමේ නම" },
  accNo:       { en: "Account number", ta: "கணக்கு எண்", si: "ගිණුම් අංකය" },
  copyAcc:     { en: "Copy account number", ta: "கணக்கு எண்ணை நகலெடு", si: "ගිණුම් අංකය පිටපත් කරන්න" },
  afterDonate: {
    en: "After donating, send your payment slip to one of the contacts below. Your donation will then be added to the tracker.",
    ta: "நன்கொடை செய்த பின், உங்கள் பணம் செலுத்திய ரசீதை கீழே உள்ள ஒருவருக்கு அனுப்புங்கள். அதன் பின் உங்கள் நன்கொடை இங்கே சேர்க்கப்படும்.",
    si: "පරිත්‍යාග කළ පසු, ඔබගේ ගෙවීම් රිසිට්පත පහත සඳහන් අයෙකුට එවන්න. ඉන්පසු ඔබගේ පරිත්‍යාගය මෙහි එක් කරනු ලැබේ.",
  },
  contact:     { en: "Contact", ta: "தொடர்பு", si: "සම්බන්ධ වන්න" },
  call:        { en: "Call", ta: "அழைக்க", si: "අමතන්න" },
  sendSlip:    { en: "Send slip", ta: "ரசீதை அனுப்ப", si: "රිසිට්පත එවන්න" },
  slipMsg:     {
    en: "Assalamu Alaikum. I have donated to the Janaza Ambulance Fund. Here is my payment slip.",
    ta: "அஸ்ஸலாமு அலைக்கும். ஜனாஸா அம்புலன்ஸ் நிதிக்கு நன்கொடை செய்தேன். இதோ என் ரசீது.",
    si: "අස්සලාමු අලෛකුම්. මම ජනාසා ගිලන් රථ අරමුදලට පරිත්‍යාග කළෙමි. මෙන්න මගේ රිසිට්පත.",
  },
  recent:      { en: "Recent donations", ta: "சமீபத்திய நன்கொடைகள்", si: "මෑත පරිත්‍යාග" },
  anonymous:   { en: "Anonymous donor", ta: "பெயர் குறிப்பிடாதவர்", si: "නම නොකියූ දායකයා" },
  none:        { en: "No donations yet — be the first.", ta: "இன்னும் நன்கொடைகள் இல்லை — முதலாவதாக இருங்கள்.", si: "තවම පරිත්‍යාග නැත — පළමුවැන්නා වන්න." },
  loading:     { en: "Loading…", ta: "ஏற்றுகிறது…", si: "පූරණය වෙමින්…" },
  copied:      { en: "Copied!", ta: "நகலெடுக்கப்பட்டது!", si: "පිටපත් විය!" },
  loadError:   { en: "Could not load live data. Please refresh.", ta: "தரவை ஏற்ற முடியவில்லை. மீண்டும் முயலவும்.", si: "දත්ත ලබාගත නොහැක. නැවත උත්සාහ කරන්න." },
  demo:        {
    en: "Demo mode — sample numbers, saved only in this browser.",
    ta: "மாதிரி பயன்முறை — மாதிரி எண்கள், இந்த உலாவியில் மட்டும்.",
    si: "ආදර්ශන ප්‍රකාරය — නියැදි දත්ත, මෙම බ්‍රව්සරයේ පමණි.",
  },
};

const KEY = "janazaFundLang";
let lang = "en";
try { lang = localStorage.getItem(KEY) || "en"; } catch {}
if (!LANGS.some(l => l.code === lang)) lang = "en";

export const getLang = () => lang;
export function setLang(code) {
  lang = code;
  try { localStorage.setItem(KEY, code); } catch {}
}
export const t = key => (T[key] && (T[key][lang] || T[key].en)) || key;
export const pick = obj => (obj && (obj[lang] || obj.en)) || "";

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.body.dataset.lang = lang;
  root.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
}
