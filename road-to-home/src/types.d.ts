declare module 'n8ao' {
  import type { Camera, Color, Scene } from 'three';
  import { Pass } from 'postprocessing';
  export class N8AOPostPass extends Pass {
    constructor(scene: Scene, camera: Camera, width?: number, height?: number);
    configuration: { aoRadius: number; distanceFalloff: number; intensity: number; color: Color; gammaCorrection: boolean; halfRes: boolean; depthAwareUpsampling: boolean; screenSpaceRadius: boolean };
    setQualityMode(mode: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'): void;
  }
}
declare module '@fontsource-variable/overpass';
declare module '@fontsource-variable/sofia-sans-extra-condensed';
