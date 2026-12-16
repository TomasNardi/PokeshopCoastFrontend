import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const prefetch = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch }) }));

import IntentPrefetch from '@/components/layout/IntentPrefetch';

describe('IntentPrefetch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    prefetch.mockClear();
    render(<><IntentPrefetch /><a href="/tienda/charizard">Charizard</a></>);
  });
  afterEach(() => vi.useRealTimers());

  it('no descarga nada por solo abrir la página', () => {
    vi.advanceTimersByTime(10_000);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('no descarga al tocar para scrollear', () => {
    fireEvent.touchStart(screen.getByText('Charizard'));
    vi.advanceTimersByTime(1000);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('descarga una vez si el mouse se queda sobre el link', () => {
    fireEvent.pointerOver(screen.getByText('Charizard'));
    vi.advanceTimersByTime(100);
    expect(prefetch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(prefetch).toHaveBeenCalledTimes(1);
  });
});
