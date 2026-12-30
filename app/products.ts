
export type Product = {
  id: number;
  name: string;
  category: "Vêtements" | "Chaussures";
  price: number;
  image: string;
  description: string;
  sizes: string[];
  colors: string[];
  label?: string;
};

export const STORAGE_KEY = "mgs_market_products";

export const initialProducts: Product[] = [
  {
    id: 1,
    name: "T-shirt homme Premium",
    category: "Vêtements",
    price: 150000,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900",
    description: "T-shirt confortable et moderne pour homme.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Blanc", "Noir", "Bleu"],
    label: "Populaire",
  },
  {
    id: 2,
    name: "Chemise homme élégante",
    category: "Vêtements",
    price: 250000,
    image: "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=900",
    description: "Une chemise élégante pour vos sorties.",
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Blanc", "Bleu", "Noir"],
  },
  {
    id: 3,
    name: "Jean homme classique",
    category: "Vêtements",
    price: 280000,
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=900",
    description: "Jean moderne avec une coupe confortable.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Bleu", "Noir"],
    label: "Nouveau",
  },
  {
    id: 4,
    name: "Polo homme",
    category: "Vêtements",
    price: 180000,
    image: "https://images.unsplash.com/photo-1625910513413-5fc4e8d4a3b5?w=900",
    description: "Polo décontracté pour un style soigné.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Noir", "Blanc", "Bleu"],
  },
  {
    id: 5,
    name: "Baskets sport homme",
    category: "Chaussures",
    price: 400000,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
    description: "Des baskets sportives pour un look moderne.",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: ["Rouge", "Noir", "Blanc"],
    label: "Tendance",
  },
  {
    id: 6,
    name: "Baskets urbaines",
    category: "Chaussures",
    price: 350000,
    image: "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=900",
    description: "Des chaussures modernes pour vos déplacements.",
    sizes: ["40", "41", "42", "43", "44"],
    colors: ["Blanc", "Noir", "Gris"],
  },
  {
    id: 7,
    name: "Chaussures classiques",
    category: "Chaussures",
    price: 450000,
    image: "https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=900",
    description: "Une paire élégante pour les occasions formelles.",
    sizes: ["40", "41", "42", "43", "44"],
    colors: ["Noir", "Marron"],
  },
  {
    id: 8,
    name: "Pantalon homme chino",
    category: "Vêtements",
    price: 230000,
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900",
    description: "Un pantalon polyvalent pour un style élégant.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Noir", "Beige", "Bleu"],
  },
];

export const formatPrice = (price: number) =>
  new Intl.NumberFormat("fr-FR").format(price) + " GNF";
