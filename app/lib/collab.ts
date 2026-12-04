import groups from '@/app/data/tft-set19-collabs.json';
import type { TftData } from './optimizer';

export const collabGroups: string[][] = groups;
export const collabTrait = '合奏';

export function withCollabMembers(data: TftData, memberIds: string[]): TftData {
  if (!memberIds.length) {
    return {
      ...data,
      champions: data.champions.filter(
        (champion) => champion.apiName !== 'DA_Sona19',
      ),
    };
  }
  const members = new Set(memberIds);
  return {
    ...data,
    champions: data.champions.map((champion) => {
      if (!members.has(champion.id) || champion.traitWeights[collabTrait])
        return champion;
      return {
        ...champion,
        traits: [...champion.traits, collabTrait],
        traitWeights: { ...champion.traitWeights, [collabTrait]: 1 },
      };
    }),
  };
}
