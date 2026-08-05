import { User, MapPin, Shield, Church, Palette, Wand2, Gem, PawPrint, ScrollText, type LucideIcon } from "lucide-react";
import type { TypeEntite } from "@/types/entites";

export const ICONE_TYPE: Record<TypeEntite, LucideIcon> = {
  personnage: User,
  lieu: MapPin,
  faction: Shield,
  religion: Church,
  culture: Palette,
  pouvoir: Wand2,
  objet: Gem,
  espece: PawPrint,
  axiome: ScrollText,
};
