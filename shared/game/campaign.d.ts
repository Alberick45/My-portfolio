import type { Level } from './engine';

export interface Stage { name: string; tasks: string[] }
export interface District { id: string; name: string; blurb: string; stages: Stage[] }
export const DISTRICTS: District[];
export const CAMPAIGN_SIZE: number;
export function campaignInfo(seq: number): { district: District; districtIdx: number; stage: Stage; stageIdx: number; n: number; seq: number };
export function getCampaignLevel(id: string): Level | undefined;
