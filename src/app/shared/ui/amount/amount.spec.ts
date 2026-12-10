import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Amount } from '.';

describe('Amount', () => {
  let fixture: ComponentFixture<Amount>;
  const root = () => fixture.nativeElement as HTMLElement;
  const animated = () => root().querySelector('.rise') !== null;
  const set = async (value: number) => {
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Amount);
    await set(5);
  });

  it('shows the amount without animating at first', () => {
    expect(root().textContent!.trim()).toBe('$5.00');
    expect(animated()).toBe(false);
  });

  it('animates when it goes up', async () => {
    await set(7.5);
    expect(root().textContent!.trim()).toBe('$7.50');
    expect(animated()).toBe(true);
  });

  it('stays still when it goes down', async () => {
    await set(7.5);
    await set(2.5);
    expect(root().textContent!.trim()).toBe('$2.50');
    expect(animated()).toBe(false);
  });
});
