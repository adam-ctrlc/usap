import { createElement } from "react";
import {
  BirdIcon,
  BugIcon,
  CatIcon,
  DogIcon,
  FishIcon,
  PandaIcon,
  PawPrintIcon,
  RabbitIcon,
  ShrimpIcon,
  SnailIcon,
  SquirrelIcon,
  TurtleIcon,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/** Animal key (from the server's random identity) -> icon. Keep in sync with api/src/chat/identity.ts. */
const ANIMAL_ICONS: Record<string, LucideIcon> = {
  cat: CatIcon,
  dog: DogIcon,
  bird: BirdIcon,
  fish: FishIcon,
  rabbit: RabbitIcon,
  snail: SnailIcon,
  squirrel: SquirrelIcon,
  turtle: TurtleIcon,
  panda: PandaIcon,
  shrimp: ShrimpIcon,
  beetle: BugIcon,
};

export const animalIcon = (animal?: string | null): LucideIcon => (animal && ANIMAL_ICONS[animal]) || PawPrintIcon;

/** Renders the icon for an animal key (falls back to a paw print). */
export function AnimalIcon({ animal, ...props }: { animal?: string | null } & LucideProps) {
  return createElement(animalIcon(animal), props);
}
