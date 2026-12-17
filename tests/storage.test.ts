import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { createStorage } = require('../electron/storage.cjs');

describe('armazenamento em disco', () => {
  it('primeiro uso, gravação atômica e releitura (simula reiniciar o app)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'jdi-'));
    const s1 = createStorage(dir);
    expect(s1.load()).toEqual({ data: null, warning: null });
    s1.save({ v: 1 });
    s1.save({ v: 2 });
    const s2 = createStorage(dir); // "reabriu"
    expect(s2.load().data).toEqual({ v: 2 });
    expect(JSON.parse(readFileSync(join(dir, 'data.json.bak'), 'utf8'))).toEqual({ v: 1 });
    expect(existsSync(join(dir, 'data.json.tmp'))).toBe(false);
  });

  it('arquivo corrompido: recupera a versão anterior e preserva o danificado', () => {
    const dir = mkdtempSync(join(tmpdir(), 'jdi-'));
    const s = createStorage(dir);
    s.save({ v: 1 });
    s.save({ v: 2 });
    writeFileSync(join(dir, 'data.json'), '{ quebrado');
    const res = s.load();
    expect(res.data).toEqual({ v: 1 });
    expect(res.warning).toMatch(/danificado/);
    expect(readdirSync(dir).some((f) => f.startsWith('data.corrompido-'))).toBe(true);
  });

  it('backup diário mantém só os mais recentes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'jdi-'));
    const s = createStorage(dir);
    s.save({ v: 1 });
    for (let i = 1; i <= 20; i++) s.dailyBackup(`2026-12-${String(i).padStart(2, '0')}`);
    const files = readdirSync(join(dir, 'backups'));
    expect(files).toHaveLength(14);
    expect(files.sort()[0]).toBe('auto-2026-12-07.json');
  });
});
