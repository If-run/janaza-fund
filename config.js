// ================================================================
//  EDIT THIS FILE ONLY — all your society details live here.
// ================================================================
export const CONFIG = {
  // Society name in each language (shown in the header)
  org: {
    name: {
      en: "Janaza Society",
      ta: "ஜனாஸா சங்கம்",
      si: "ජනාසා සමිතිය",
    },
    fundTitle: {
      en: "Janaza Transport Ambulance Fund",
      ta: "ஜனாஸா போக்குவரத்து அம்புலன்ஸ் நிதி",
      si: "ජනාසා ප්‍රවාහන ගිලන් රථ අරමුදල",
    },
    footer: "Jummah Mosque · Janaza Society · Sri Lanka",
  },

  currency: "Rs.",
  defaultTarget: 6000000, // used until an admin saves a target

  // Bank details shown to donors
  bank: {
    bank: "Bank name",
    branch: "Branch",
    accountName: "Account name",
    accountNumber: "0000000000",
  },

  // People donors send their payment slip to.
  // phone: full number with country code, digits only (94771234567)
  contacts: [
    { name: "Contact person 1", role: "Treasurer", phone: "94700000000" },
    { name: "Contact person 2", role: "Secretary", phone: "94700000000" },
  ],

  // ---------------------------------------------------------------
  // Firebase web config. Leave apiKey empty = DEMO MODE
  // (data saved only in the visitor's browser).
  // Paste your values from Firebase console → Project settings → Your apps.
  // ---------------------------------------------------------------
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  },
};
