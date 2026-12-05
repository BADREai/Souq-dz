export type WilayaDef = { code: number; ar: string; fr: string };
export type CommuneDef = { ar: string; fr: string };

export const WILAYAS: WilayaDef[] = [
  { code: 1, ar: "أدرار", fr: "Adrar" },
  { code: 2, ar: "الشلف", fr: "Chlef" },
  { code: 3, ar: "الأغواط", fr: "Laghouat" },
  { code: 4, ar: "أم البواقي", fr: "Oum El Bouaghi" },
  { code: 5, ar: "باتنة", fr: "Batna" },
  { code: 6, ar: "بجاية", fr: "Béjaïa" },
  { code: 7, ar: "بسكرة", fr: "Biskra" },
  { code: 8, ar: "بشار", fr: "Béchar" },
  { code: 9, ar: "البليدة", fr: "Blida" },
  { code: 10, ar: "البويرة", fr: "Bouira" },
  { code: 11, ar: "تمنراست", fr: "Tamanrasset" },
  { code: 12, ar: "تبسة", fr: "Tébessa" },
  { code: 13, ar: "تلمسان", fr: "Tlemcen" },
  { code: 14, ar: "تيارت", fr: "Tiaret" },
  { code: 15, ar: "تيزي وزو", fr: "Tizi Ouzou" },
  { code: 16, ar: "الجزائر", fr: "Alger" },
  { code: 17, ar: "الجلفة", fr: "Djelfa" },
  { code: 18, ar: "جيجل", fr: "Jijel" },
  { code: 19, ar: "سطيف", fr: "Sétif" },
  { code: 20, ar: "سعيدة", fr: "Saïda" },
  { code: 21, ar: "سكيكدة", fr: "Skikda" },
  { code: 22, ar: "سيدي بلعباس", fr: "Sidi Bel Abbès" },
  { code: 23, ar: "عنابة", fr: "Annaba" },
  { code: 24, ar: "قالمة", fr: "Guelma" },
  { code: 25, ar: "قسنطينة", fr: "Constantine" },
  { code: 26, ar: "المدية", fr: "Médéa" },
  { code: 27, ar: "مستغانم", fr: "Mostaganem" },
  { code: 28, ar: "المسيلة", fr: "M'Sila" },
  { code: 29, ar: "معسكر", fr: "Mascara" },
  { code: 30, ar: "ورقلة", fr: "Ouargla" },
  { code: 31, ar: "وهران", fr: "Oran" },
  { code: 32, ar: "البيض", fr: "El Bayadh" },
  { code: 33, ar: "إليزي", fr: "Illizi" },
  { code: 34, ar: "برج بوعريريج", fr: "Bordj Bou Arréridj" },
  { code: 35, ar: "بومرداس", fr: "Boumerdès" },
  { code: 36, ar: "الطارف", fr: "El Tarf" },
  { code: 37, ar: "تندوف", fr: "Tindouf" },
  { code: 38, ar: "تيسمسيلت", fr: "Tissemsilt" },
  { code: 39, ar: "الوادي", fr: "El Oued" },
  { code: 40, ar: "خنشلة", fr: "Khenchela" },
  { code: 41, ar: "سوق أهراس", fr: "Souk Ahras" },
  { code: 42, ar: "تيبازة", fr: "Tipaza" },
  { code: 43, ar: "ميلة", fr: "Mila" },
  { code: 44, ar: "عين الدفلى", fr: "Aïn Defla" },
  { code: 45, ar: "النعامة", fr: "Naâma" },
  { code: 46, ar: "عين تموشنت", fr: "Aïn Témouchent" },
  { code: 47, ar: "غرداية", fr: "Ghardaïa" },
  { code: 48, ar: "غليزان", fr: "Relizane" },
  { code: 49, ar: "تيميمون", fr: "Timimoun" },
  { code: 50, ar: "برج باجي مختار", fr: "Bordj Badji Mokhtar" },
  { code: 51, ar: "أولاد جلال", fr: "Ouled Djellal" },
  { code: 52, ar: "بني عباس", fr: "Béni Abbès" },
  { code: 53, ar: "عين صالح", fr: "In Salah" },
  { code: 54, ar: "عين قزام", fr: "In Guezzam" },
  { code: 55, ar: "تقرت", fr: "Touggourt" },
  { code: 56, ar: "جانت", fr: "Djanet" },
  { code: 57, ar: "المغير", fr: "El M'Ghair" },
  { code: 58, ar: "المنيعة", fr: "El Meniaa" },
];

const EXTRA: Record<number, CommuneDef[]> = {
  5: [
    { ar: "باتنة", fr: "Batna" },
    { ar: "عين التوتة", fr: "Aïn Touta" },
    { ar: "بريكة", fr: "Barika" },
  ],
  6: [
    { ar: "بجاية", fr: "Béjaïa" },
    { ar: "أقبو", fr: "Akbou" },
    { ar: "القصر", fr: "El Kseur" },
  ],
  7: [
    { ar: "بسكرة", fr: "Biskra" },
    { ar: "طولقة", fr: "Tolga" },
  ],
  9: [
    { ar: "البليدة", fr: "Blida" },
    { ar: "بوفاريك", fr: "Boufarik" },
    { ar: "أولاد يعيش", fr: "Ouled Yaïch" },
  ],
  13: [
    { ar: "تلمسان", fr: "Tlemcen" },
    { ar: "مغنية", fr: "Maghnia" },
    { ar: "المنصورة", fr: "Mansourah" },
  ],
  15: [
    { ar: "تيزي وزو", fr: "Tizi Ouzou" },
    { ar: "أزفون", fr: "Azazga" },
    { ar: "ذراع بن خدة", fr: "Draâ Ben Khedda" },
  ],
  16: [
    { ar: "الجزائر الوسطى", fr: "Alger Centre" },
    { ar: "القصبة", fr: "Casbah" },
    { ar: "باب الوادي", fr: "Bab El Oued" },
    { ar: "حيدرة", fr: "Hydra" },
    { ar: "بئر مراد رايس", fr: "Bir Mourad Raïs" },
    { ar: "باب الزوار", fr: "Bab Ezzouar" },
    { ar: "الدار البيضاء", fr: "Dar El Beïda" },
    { ar: "بوزريعة", fr: "Bouzaréah" },
    { ar: "الحراش", fr: "El Harrach" },
    { ar: "دالي إبراهيم", fr: "Dely Ibrahim" },
    { ar: "شراقة", fr: "Chéraga" },
    { ar: "زرالدة", fr: "Zéralda" },
  ],
  17: [
    { ar: "الجلفة", fr: "Djelfa" },
    { ar: "عين وسارة", fr: "Aïn Oussara" },
    { ar: "مسعد", fr: "Messaad" },
  ],
  19: [
    { ar: "سطيف", fr: "Sétif" },
    { ar: "العلمة", fr: "El Eulma" },
    { ar: "عين ولمان", fr: "Aïn Oulmene" },
  ],
  23: [
    { ar: "عنابة", fr: "Annaba" },
    { ar: "الحجار", fr: "El Hadjar" },
    { ar: "سيدي عمار", fr: "Sidi Amar" },
  ],
  25: [
    { ar: "قسنطينة", fr: "Constantine" },
    { ar: "الخروب", fr: "El Khroub" },
    { ar: "عين السمارة", fr: "Aïn Smara" },
  ],
  27: [
    { ar: "مستغانم", fr: "Mostaganem" },
    { ar: "مازاغران", fr: "Mazagran" },
  ],
  30: [
    { ar: "ورقلة", fr: "Ouargla" },
    { ar: "حاسي مسعود", fr: "Hassi Messaoud" },
  ],
  31: [
    { ar: "وهران", fr: "Oran" },
    { ar: "السانية", fr: "Es Sénia" },
    { ar: "بئر الجير", fr: "Bir El Djir" },
    { ar: "أرزيو", fr: "Arzew" },
    { ar: "عين الترك", fr: "Aïn El Turk" },
  ],
  35: [
    { ar: "بومرداس", fr: "Boumerdès" },
    { ar: "برج منايل", fr: "Bordj Menaïel" },
    { ar: "الثنية", fr: "Thenia" },
  ],
  42: [
    { ar: "تيبازة", fr: "Tipaza" },
    { ar: "القليعة", fr: "Koléa" },
    { ar: "شرشال", fr: "Cherchell" },
  ],
  47: [
    { ar: "غرداية", fr: "Ghardaïa" },
    { ar: "القرارة", fr: "El Guerrara" },
    { ar: "متليلي", fr: "Metlili" },
  ],
};

export function communesFor(code: number): CommuneDef[] {
  if (EXTRA[code]) return EXTRA[code];
  const w = WILAYAS.find((item) => item.code === code);
  return w ? [{ ar: w.ar, fr: w.fr }] : [];
}

export const POPULAR_WILAYAS = [16, 31, 25, 19, 9, 23, 15, 6];
