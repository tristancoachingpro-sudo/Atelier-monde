import { User, MapPin, Shield, Wand2, Gem, PawPrint, ScrollText, Sparkles, type LucideIcon } from "lucide-react";

/** Types livrés par défaut : icône cohérente. Les types créés par l'utilisateur (Religion,
 * Créature…) gardent leur symbole libre, faute de pouvoir deviner une icône pertinente. */
const ICONES_DEFAUT: Record<string, LucideIcon> = {
  personnage: User,
  lieu: MapPin,
  faction: Shield,
  pouvoir: Wand2,
  objet: Gem,
  espece: PawPrint,
  axiome: ScrollText,
};

export function IconeType({ type, symbole, size = 16 }: { type: string; symbole?: string; size?: number }) {
  const Icone = ICONES_DEFAUT[type];
  if (Icone) return <Icone size={size} strokeWidth={1.6} />;
  if (symbole) return <span style={{ fontSize: size * 0.85, lineHeight: 1 }}>{symbole}</span>;
  return <Sparkles size={size} strokeWidth={1.6} />;
}
