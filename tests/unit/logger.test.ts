import { afterEach, describe, expect, it, vi } from 'vitest';
import { isDebugEnabled, logger } from '../../src/shared/logger.ts';

const originalDebug = process.env.DEBUG;
const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.DEBUG = originalDebug;
  process.env.NODE_ENV = originalNodeEnv;
  vi.restoreAllMocks();
});

describe('logger.debug / H2.2', () => {
  it('escribe DEBUG cuando DEBUG=true y no es producción', () => {
    process.env.DEBUG = 'true';
    process.env.NODE_ENV = 'development';
    expect(isDebugEnabled()).toBe(true);

    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.debug('ping');
    expect(spy).toHaveBeenCalledOnce();
    expect(String(spy.mock.calls[0]?.[0])).toContain('DEBUG ping');
  });

  it('no escribe DEBUG en producción aunque DEBUG=true', () => {
    process.env.DEBUG = 'true';
    process.env.NODE_ENV = 'production';
    expect(isDebugEnabled()).toBe(false);

    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.debug('no debe salir');
    expect(spy).not.toHaveBeenCalled();
  });

  it('no escribe DEBUG si DEBUG no es true', () => {
    process.env.DEBUG = 'false';
    process.env.NODE_ENV = 'development';
    expect(isDebugEnabled()).toBe(false);

    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.debug('silencio');
    expect(spy).not.toHaveBeenCalled();
  });
});
