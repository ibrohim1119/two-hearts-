import * as THREE from 'three';

export class ThirdPersonCamera {
  public yaw = Math.PI;
  public pitch = 0.28;
  public distance = 7.4;
  public sensitivity = 1.0;
  private currentPos = new THREE.Vector3(0, 4, 18);
  private currentLook = new THREE.Vector3(0, 1.2, 12);
  private minPitch = -0.15;
  private maxPitch = 1.1;

  public rotate(dx: number, dy: number): void {
    this.yaw -= dx * 0.0055 * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + dy * 0.0042 * this.sensitivity,
      this.minPitch,
      this.maxPitch
    );
  }

  public zoom(delta: number): void {
    this.distance = THREE.MathUtils.clamp(this.distance + delta * 0.008, 3.8, 12.5);
  }

  public update(
    camera: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    dt: number,
    options?: {
      indoor?: boolean;
      insideCottage?: { clampCameraWorld: (pos: THREE.Vector3) => void } | null;
      menuMode?: boolean;
      menuAngle?: number;
      endingMode?: boolean;
    }
  ): void {
    const inAnyInterior = Boolean(options?.indoor || options?.insideCottage);
    const smooth = 1 - Math.exp(-(inAnyInterior ? 13 : 8) * dt);

    if (options?.menuMode) {
      const a = options.menuAngle || 0;
      const desired = new THREE.Vector3(Math.sin(a) * 5.2, 2.35 + Math.sin(a * 0.7) * 0.2, 12 + Math.cos(a) * 4.8);
      const look = new THREE.Vector3(0, 1.25, 11.4);
      this.currentPos.lerp(desired, smooth * 0.5);
      this.currentLook.lerp(look, smooth * 0.5);
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      return;
    }

    if (options?.endingMode) {
      const desired = new THREE.Vector3(target.x + 2.8, target.y + 2.6, target.z + 7.2);
      const look = new THREE.Vector3(target.x, target.y + 3.4, target.z - 12);
      this.currentPos.lerp(desired, smooth * 0.4);
      this.currentLook.lerp(look, smooth * 0.4);
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      return;
    }

    const dist = options?.insideCottage
      ? Math.min(this.distance, 3.6)
      : options?.indoor
      ? Math.min(this.distance, 5.2)
      : this.distance;
    const effPitch = options?.insideCottage ? THREE.MathUtils.clamp(this.pitch, -0.05, 0.42) : this.pitch;
    const hDist = Math.cos(effPitch) * dist;
    const vDist = Math.sin(effPitch) * dist;

    const desiredPos = new THREE.Vector3(
      target.x + Math.sin(this.yaw) * hDist,
      target.y + 1.45 + vDist,
      target.z + Math.cos(this.yaw) * hDist
    );

    desiredPos.y = Math.max(0.7, desiredPos.y);
    if (options?.insideCottage) {
      options.insideCottage.clampCameraWorld(desiredPos);
    } else if (options?.indoor) {
      desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -5.0, 5.0);
      desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, -4.6, 4.8);
      desiredPos.y = Math.min(desiredPos.y, 4.1);
    }

    const desiredLook = new THREE.Vector3(target.x, target.y + 1.15, target.z);
    this.currentPos.lerp(desiredPos, smooth);
    this.currentLook.lerp(desiredLook, smooth);
    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);
  }

  public snapTo(pos: THREE.Vector3, look: THREE.Vector3): void {
    this.currentPos.copy(pos);
    this.currentLook.copy(look);
  }
}
