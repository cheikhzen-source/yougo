// Données de simulation pour la démo

// Position initiale (Dakar, Sénégal)
export const DEFAULT_CENTER = {
  lat: 14.6937,
  lng: -17.4441
};

// Simule un trajet entre pickup et dropoff
export const generateRoutePoints = (pickup, dropoff, steps = 20) => {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    points.push({
      lat: pickup.lat + (dropoff.lat - pickup.lat) * progress,
      lng: pickup.lng + (dropoff.lng - pickup.lng) * progress
    });
  }
  return points;
};

// Adresses populaires pour l'autocomplétion
export const POPULAR_LOCATIONS = [
  { name: "Plateau", address: "Plateau, Dakar", lat: 14.6759, lng: -17.4644 },
  { name: "Almadies", address: "Les Almadies, Dakar", lat: 14.7438, lng: -17.5082 },
  { name: "Yoff", address: "Yoff, Dakar", lat: 14.7500, lng: -17.4833 },
  { name: "Parcelles Assainies", address: "Parcelles Assainies, Dakar", lat: 14.7708, lng: -17.4294 },
  { name: "Ouakam", address: "Ouakam, Dakar", lat: 14.7197, lng: -17.4833 },
  { name: "Mermoz", address: "Mermoz, Dakar", lat: 14.7094, lng: -17.4669 },
  { name: "Point E", address: "Point E, Dakar", lat: 14.6944, lng: -17.4597 },
  { name: "Liberté 6", address: "Liberté 6, Dakar", lat: 14.7031, lng: -17.4561 },
  { name: "HLM", address: "HLM, Dakar", lat: 14.7269, lng: -17.4547 },
  { name: "Médina", address: "Médina, Dakar", lat: 14.6817, lng: -17.4503 },
];

// Icônes SVG pour les marqueurs
export const CAR_ICON = `
  <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
    <circle cx="20" cy="20" r="18" fill="#FFC107" stroke="#1A1A1A" stroke-width="2"/>
    <path d="M12 18 L16 14 L24 14 L28 18 L28 26 L26 26 L26 24 L14 24 L14 26 L12 26 Z" fill="#1A1A1A"/>
    <circle cx="16" cy="26" r="2" fill="#1A1A1A"/>
    <circle cx="24" cy="26" r="2" fill="#1A1A1A"/>
    <rect x="16" y="16" width="8" height="4" fill="white" opacity="0.5"/>
  </svg>
`;

export const PIN_ICON = `
  <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 0 C7.163 0 0 7.163 0 16 C0 28 16 40 16 40 S32 28 32 16 C32 7.163 24.837 0 16 0 Z" fill="#00C853"/>
    <circle cx="16" cy="16" r="6" fill="white"/>
  </svg>
`;