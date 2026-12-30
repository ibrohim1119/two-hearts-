export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward = 1)
  run: boolean;
  jumpPressed: boolean;
  interactHeld: boolean;
  interactPressed: boolean;
  camDeltaX: number;
  camDeltaY: number;
  wheelDelta: number;
}

export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private camDx = 0;
  private camDy = 0;
  private wheelDelta = 0;
  private isDraggingMouse = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Mobile virtual input state
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchRun = false;
  private touchInteractHeld = false;

  public onPause?: () => void;

  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
  private boundMouseDown = (e: MouseEvent) => this.handleMouseDown(e);
  private boundMouseMove = (e: MouseEvent) => this.handleMouseMove(e);
  private boundMouseUp = () => { this.isDraggingMouse = false; };
  private boundWheel = (e: WheelEvent) => { this.wheelDelta += e.deltaY; };

  public attach(domElement: HTMLElement): void {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
    domElement.addEventListener('wheel', this.boundWheel, { passive: true });
  }

  public detach(domElement: HTMLElement): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    domElement.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    domElement.removeEventListener('wheel', this.boundWheel);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  public addTouchCameraDelta(dx: number, dy: number): void {
    this.camDx += dx * 1.4;
    this.camDy += dy * 1.4;
  }

  public triggerTouchJump(): void {
    this.jumpQueued = true;
  }

  public setTouchRun(run: boolean): void {
    this.touchRun = run;
  }

  public setTouchInteract(held: boolean): void {
    if (held && !this.touchInteractHeld) this.interactQueued = true;
    this.touchInteractHeld = held;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    if (code === 'Escape') {
      this.onPause?.();
      return;
    }
    if (!this.keys.has(code)) {
      if (code === 'Space') {
        e.preventDefault();
        this.jumpQueued = true;
      }
      if (code === 'KeyE') {
        this.interactQueued = true;
      }
    }
    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (e.button === 0 || e.button === 2) {
      this.isDraggingMouse = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (document.pointerLockElement) {
      this.camDx += e.movementX;
      this.camDy += e.movementY;
      return;
    }
    if (!this.isDraggingMouse) return;
    this.camDx += e.clientX - this.lastMouseX;
    this.camDy += e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  }

  public consume(): InputState {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky -= 1;

    const moveX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : kx;
    const moveY = Math.abs(this.touchMoveY) > 0.05 ? this.touchMoveY : ky;

    const state: InputState = {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveY: Math.max(-1, Math.min(1, moveY)),
      run: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchRun,
      jumpPressed: this.jumpQueued,
      interactHeld: this.keys.has('KeyE') || this.touchInteractHeld,
      interactPressed: this.interactQueued,
      camDeltaX: this.camDx,
      camDeltaY: this.camDy,
      wheelDelta: this.wheelDelta,
    };

    this.jumpQueued = false;
    this.interactQueued = false;
    this.camDx = 0;
    this.camDy = 0;
    this.wheelDelta = 0;
    return state;
  }
}
