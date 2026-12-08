import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { logoLockup, logoSymbol, logoSymbolSmall } from './logo.data';

export type LogoVariant = 'color' | 'inverse' | 'mono';
export type LogoLayout = 'horizontal' | 'symbol';

interface Layer {
  role: 'sun' | 'far' | 'mid' | 'near';
  d: string;
}

const FILLS: Record<LogoVariant, Record<Layer['role'] | 'text', string>> = {
  color: {
    sun: 'var(--color-logo-sun)',
    far: 'var(--color-logo-hill-far)',
    mid: 'var(--color-logo-hill-mid)',
    near: 'var(--color-logo-hill-near)',
    text: 'var(--color-logo-text)',
  },
  inverse: {
    sun: 'var(--color-logo-inverse-sun)',
    far: 'var(--color-logo-inverse-hill-far)',
    mid: 'var(--color-logo-inverse-hill-mid)',
    near: 'var(--color-logo-inverse-hill-near)',
    text: 'var(--color-logo-inverse-text)',
  },
  mono: {
    sun: 'currentColor',
    far: 'currentColor',
    mid: 'currentColor',
    near: 'currentColor',
    text: 'currentColor',
  },
};

function circlePath({ cx, cy, r }: { cx: number; cy: number; r: number }): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

let nextId = 0;

/** Logo de la marca. La altura la define el contenedor: `<app-logo class="h-12" />`. */
@Component({
  selector: 'app-logo',
  host: { class: 'block' },
  templateUrl: './logo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly variant = input<LogoVariant>('color');
  readonly layout = input<LogoLayout>('horizontal');
  /** Símbolo simplificado, para tamaños menores a 48 px. */
  readonly compact = input(false);
  readonly label = input('Vivero Campoverde');

  protected readonly lockup = logoLockup;
  protected readonly uid = `logo-${nextId++}`;

  protected readonly isLockup = computed(() => this.layout() === 'horizontal');
  protected readonly isMono = computed(() => this.variant() === 'mono');
  protected readonly fills = computed(() => FILLS[this.variant()]);
  protected readonly width = computed(() => (this.isLockup() ? logoLockup.width : 256));
  protected readonly height = computed(() => (this.isLockup() ? logoLockup.height : 256));
  protected readonly gap = computed(() => (this.compact() ? 18 : 14));

  protected readonly layers = computed<Layer[]>(() => {
    const symbol = this.compact() ? logoSymbolSmall : logoSymbol;
    const roles: Layer['role'][] = this.compact() ? ['mid', 'near'] : ['far', 'mid', 'near'];
    return [
      { role: 'sun', d: circlePath(symbol.sun) },
      ...symbol.hills.map((d, i) => ({ role: roles[i], d })),
    ];
  });
}
