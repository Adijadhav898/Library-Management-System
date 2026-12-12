import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';

const TOTAL = 368;
const WHEEL_SPEED = 0.12;
const TOUCH_SPEED = 0.18;
const KEY_STEP = 6;
const SMOOTH = 0.12;
const MAX_IN_FLIGHT = 6;

@Component({
  selector: 'app-scroll-animation',
  template: `
    <canvas #stage role="img" aria-label="Library animation"></canvas>
    <div #loader class="loader"></div>
    <div #hint class="hint">Scroll Down ↓</div>
  `,
  styleUrl: './scroll-animation.scss',
})
export class ScrollAnimation implements OnDestroy {
  private readonly stage = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');
  private readonly loader = viewChild.required<ElementRef<HTMLDivElement>>('loader');
  private readonly hint = viewChild.required<ElementRef<HTMLDivElement>>('hint');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly zone = inject(NgZone);

  private frames: Array<HTMLImageElement | undefined> = new Array(TOTAL);
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private loaded = 0;
  private target = 0;
  private smooth = 0;
  private current = -1;
  private raf = 0;
  private lastY: number | null = null;
  private cursor = 0;
  private inFlight = 0;
  private stopped = false;
  private readonly retryTimers = new Set<number>();
  private readonly activeImages = new Set<HTMLImageElement>();
  private readonly order: number[] = [];

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    let deltaY = event.deltaY;
    if (event.deltaMode === 1) deltaY *= 16;
    else if (event.deltaMode === 2) deltaY *= this.height;
    this.move(deltaY * WHEEL_SPEED);
  };

  private readonly onTouchStart = (event: TouchEvent): void => {
    this.lastY = event.touches[0]?.clientY ?? null;
  };

  private readonly onTouchMove = (event: TouchEvent): void => {
    event.preventDefault();
    const y = event.touches[0]?.clientY;
    if (y === undefined) return;
    if (this.lastY !== null) this.move((this.lastY - y) * TOUCH_SPEED);
    this.lastY = y;
  };

  private readonly onTouchEnd = (): void => {
    this.lastY = null;
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key;
    if (key === 'ArrowDown' || key === 'PageDown' || key === ' ' || key === 'ArrowRight') {
      event.preventDefault();
      this.move(key === 'ArrowDown' || key === 'ArrowRight' ? KEY_STEP : KEY_STEP * 5);
    } else if (key === 'ArrowUp' || key === 'PageUp' || key === 'ArrowLeft') {
      event.preventDefault();
      this.move(key === 'ArrowUp' || key === 'ArrowLeft' ? -KEY_STEP : -KEY_STEP * 5);
    } else if (key === 'Home') {
      event.preventDefault();
      this.move(-TOTAL);
    } else if (key === 'End') {
      event.preventDefault();
      this.move(TOTAL);
    }
  };

  private readonly onResize = (): void => this.resize();

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      this.zone.runOutsideAngular(() => this.initialize());
    });
  }

  ngOnDestroy(): void {
    this.stopped = true;
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('wheel', this.onWheel);
      window.removeEventListener('touchstart', this.onTouchStart);
      window.removeEventListener('touchmove', this.onTouchMove);
      window.removeEventListener('touchend', this.onTouchEnd);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('resize', this.onResize);

      if (this.raf) window.cancelAnimationFrame(this.raf);
      for (const timer of this.retryTimers) window.clearTimeout(timer);
    }
    this.raf = 0;
    this.retryTimers.clear();
    for (const image of this.activeImages) image.src = '';
    this.activeImages.clear();
    this.frames = [];
  }

  private initialize(): void {
    const canvas = this.stage().nativeElement;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (this.ctx) this.ctx.imageSmoothingQuality = 'high';

    window.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('touchstart', this.onTouchStart, { passive: true });
    window.addEventListener('touchmove', this.onTouchMove, { passive: false });
    window.addEventListener('touchend', this.onTouchEnd, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.onResize, { passive: true });

    this.resize();
    this.loadFrames();
  }

  private nearest(index: number): HTMLImageElement | null {
    for (let distance = 0; distance < TOTAL; distance++) {
      const before = this.frames[index - distance];
      if (before) return before;
      const after = this.frames[index + distance];
      if (after) return after;
    }
    return null;
  }

  private draw(index: number): void {
    const image = this.nearest(index);
    if (!image || !this.ctx) return;
    const scale = Math.max(this.width / image.naturalWidth, this.height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    this.ctx.drawImage(
      image,
      (this.width - drawWidth) / 2,
      (this.height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
  }

  private tick = (): void => {
    this.smooth += (this.target - this.smooth) * SMOOTH;
    if (Math.abs(this.target - this.smooth) < 0.02) this.smooth = this.target;
    const index = Math.round(this.smooth);
    if (index !== this.current) {
      this.current = index;
      this.draw(index);
    }
    this.raf = this.smooth !== this.target ? window.requestAnimationFrame(this.tick) : 0;
  };

  private kick(): void {
    if (!this.raf) this.raf = window.requestAnimationFrame(this.tick);
  }

  private move(deltaFrames: number): void {
    this.target = Math.min(TOTAL - 1, Math.max(0, this.target + deltaFrames));
    if (Math.abs(deltaFrames) > 0 && this.target > 1) {
      this.hint().nativeElement.classList.add('hide');
    } else if (this.target <= 1) {
      this.hint().nativeElement.classList.remove('hide');
    }
    this.kick();
  }

  private resize(): void {
    const canvas = this.stage().nativeElement;
    const width = Math.round(window.innerWidth);
    const height = Math.round(window.innerHeight);
    if (width === this.width && height === this.height) return;

    this.width = width;
    this.height = height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(this.width * dpr);
    canvas.height = Math.round(this.height * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.ctx) this.ctx.imageSmoothingQuality = 'high';
    this.draw(this.current < 0 ? 0 : this.current);
  }

  private loadFrames(): void {
    for (let index = 0; index < TOTAL; index += 8) this.order.push(index);
    for (let index = 0; index < TOTAL; index++) {
      if (index % 8) this.order.push(index);
    }
    this.pump();
  }

  private pump(): void {
    while (!this.stopped && this.inFlight < MAX_IN_FLIGHT && this.cursor < this.order.length) {
      const index = this.order[this.cursor++];
      this.inFlight++;
      const image = new Image();
      image.decoding = 'async';
      this.activeImages.add(image);
      let retries = 0;

      const load = (): void => {
        if (this.stopped) return;
        image.src = `frames/frame_${String(index + 1).padStart(4, '0')}.webp${retries ? `?r=${retries}` : ''}`;
        image.decode().then(() => {
          if (this.stopped) return;
          this.frames[index] = image;
          this.loaded++;
          this.loader().nativeElement.style.width = `${(this.loaded / TOTAL) * 100}%`;
          if (this.loaded >= TOTAL) this.loader().nativeElement.style.opacity = '0';
          if (this.current < 0) {
            this.current = 0;
            this.draw(0);
          } else if (Math.abs(index - this.current) <= 4) {
            this.draw(this.current);
          }
          this.finishImage(image);
        }).catch(() => {
          if (this.stopped) return;
          if (++retries <= 2) {
            const timer = window.setTimeout(() => {
              this.retryTimers.delete(timer);
              load();
            }, 400 * retries);
            this.retryTimers.add(timer);
          } else {
            console.error('Frame failed:', index + 1);
            this.loaded++;
            this.loader().nativeElement.style.width = `${(this.loaded / TOTAL) * 100}%`;
            if (this.loaded >= TOTAL) this.loader().nativeElement.style.opacity = '0';
            this.finishImage(image);
          }
        });
      };

      load();
    }
  }

  private finishImage(image: HTMLImageElement): void {
    this.activeImages.delete(image);
    this.inFlight--;
    this.pump();
  }
}
