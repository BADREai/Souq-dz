export type CategoryDef = {
  id: string;
  ar: string;
  fr: string;
  icon: string;
  sort: number;
};

export const CATEGORIES: CategoryDef[] = [
  { id: "phones", ar: "الهواتف والإلكترونيات", fr: "Téléphones et électronique", icon: "Smartphone", sort: 1 },
  { id: "computers", ar: "الحواسيب والمعلوماتية", fr: "Informatique", icon: "Laptop", sort: 2 },
  { id: "vehicles", ar: "السيارات والدراجات", fr: "Véhicules", icon: "Car", sort: 3 },
  { id: "realestate", ar: "العقارات", fr: "Immobilier", icon: "Home", sort: 4 },
  { id: "furniture", ar: "الأثاث والمنزل", fr: "Maison et meubles", icon: "Sofa", sort: 5 },
  { id: "fashion", ar: "الملابس والأحذية", fr: "Mode", icon: "Shirt", sort: 6 },
  { id: "appliances", ar: "الأجهزة الكهرومنزلية", fr: "Électroménager", icon: "WashingMachine", sort: 7 },
  { id: "tools", ar: "الأدوات المهنية", fr: "Outillage", icon: "Wrench", sort: 8 },
  { id: "agriculture", ar: "المنتجات الفلاحية", fr: "Produits agricoles", icon: "Wheat", sort: 9 },
  { id: "animals", ar: "الحيوانات ومستلزماتها", fr: "Animaux", icon: "PawPrint", sort: 10 },
  { id: "sports", ar: "الرياضة والترفيه", fr: "Sport et loisirs", icon: "Dumbbell", sort: 11 },
  { id: "books", ar: "الكتب واللوازم المدرسية", fr: "Livres et fournitures", icon: "BookOpen", sort: 12 },
  { id: "construction", ar: "مواد البناء", fr: "Matériaux", icon: "Hammer", sort: 13 },
  { id: "kids", ar: "منتجات الأطفال", fr: "Enfants", icon: "Baby", sort: 14 },
  { id: "services", ar: "الخدمات", fr: "Services", icon: "Briefcase", sort: 15 },
  { id: "other", ar: "منتجات أخرى", fr: "Autres", icon: "Package", sort: 16 },
];

export function categoryById(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? null;
}
