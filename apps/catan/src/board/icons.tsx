import type { Resource } from '../../shared/types';
import brickCard from '../assets/resource-cards/brick.webp';
import grainCard from '../assets/resource-cards/grain.webp';
import lumberCard from '../assets/resource-cards/lumber.webp';
import oreCard from '../assets/resource-cards/ore.webp';
import woolCard from '../assets/resource-cards/wool.webp';
import brickIcon from '../assets/resource-icons/brick.webp';
import grainIcon from '../assets/resource-icons/grain.webp';
import lumberIcon from '../assets/resource-icons/lumber.webp';
import oreIcon from '../assets/resource-icons/ore.webp';
import woolIcon from '../assets/resource-icons/wool.webp';

/**
 * The supplied artwork is shared through SVG so it stays consistent in HTML
 * panels and inside the SVG harbour markers.
 */
function ResourceIcon({ src }: { src: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <image href={src} width="100" height="100" preserveAspectRatio="xMidYMid meet" />
    </svg>
  );
}

export function BrickIcon() {
  return <ResourceIcon src={brickIcon} />;
}

export function LumberIcon() {
  return <ResourceIcon src={lumberIcon} />;
}

export function WoolIcon() {
  return <ResourceIcon src={woolIcon} />;
}

export function GrainIcon() {
  return <ResourceIcon src={grainIcon} />;
}

export function OreIcon() {
  return <ResourceIcon src={oreIcon} />;
}

export const RESOURCE_ICON: Record<Resource, () => JSX.Element> = {
  brick: BrickIcon,
  lumber: LumberIcon,
  wool: WoolIcon,
  grain: GrainIcon,
  ore: OreIcon,
};

export const RESOURCE_NAME: Record<Resource, string> = {
  brick: 'Brick',
  lumber: 'Lumber',
  wool: 'Wool',
  grain: 'Grain',
  ore: 'Ore',
};

export const RESOURCE_COLOR: Record<Resource, string> = {
  brick: 'var(--brick)',
  lumber: 'var(--lumber)',
  wool: 'var(--wool)',
  grain: 'var(--grain)',
  ore: 'var(--ore)',
};

export const RESOURCE_CARD_IMAGE: Record<Resource, string> = {
  brick: brickCard,
  lumber: lumberCard,
  wool: woolCard,
  grain: grainCard,
  ore: oreCard,
};

export const RESOURCE_ICON_IMAGE: Record<Resource, string> = {
  brick: brickIcon,
  lumber: lumberIcon,
  wool: woolIcon,
  grain: grainIcon,
  ore: oreIcon,
};

export function ResourceGlyph({ resource }: { resource: Resource }) {
  const Icon = RESOURCE_ICON[resource];
  return <Icon />;
}
