import { GraphicsPreset } from '@shared/types';

export interface QualityConfig {
  preset: GraphicsPreset;
  maxPixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  shadowType: 'basic' | 'pcfsoft';
  snowMultiplier: number;
  envDetail: number; // 0.5, 0.8, 1.0
  antialias: boolean;
  toneMappingExposure: number;
}

export const QUALITY_PRESETS: Record<GraphicsPreset, QualityConfig> = {
  low: {
    preset: 'low',
    maxPixelRatio: 1.25,
    shadows: false,
    shadowMapSize: 512,
    shadowType: 'basic',
    snowMultiplier: 0.45,
    envDetail: 0.6,
    antialias: false,
    toneMappingExposure: 1.08,
  },
  medium: {
    preset: 'medium',
    maxPixelRatio: 1.75,
    shadows: true,
    shadowMapSize: 1024,
    shadowType: 'pcfsoft',
    snowMultiplier: 0.8,
    envDetail: 0.85,
    antialias: true,
    toneMappingExposure: 1.12,
  },
  high: {
    preset: 'high',
    maxPixelRatio: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    shadowType: 'pcfsoft',
    snowMultiplier: 1.25,
    envDetail: 1.0,
    antialias: true,
    toneMappingExposure: 1.15,
  },
};

export function detectRecommendedPreset(): GraphicsPreset {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
  if (isMobile && (cores <= 4 || mem <= 3)) return 'low';
  if (isMobile) return 'medium';
  if (cores >= 8 && mem >= 8) return 'high';
  return 'medium';
}
