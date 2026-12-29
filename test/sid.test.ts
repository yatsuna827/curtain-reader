import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEMS, MOVES, SPECIES } from '../src/data.ts';
import { blockOrder, candidateDigits, parseCodes, sidCode, type Individual } from '../src/sid.ts';

const random = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(map: ReadonlyMap<string, T>) => [...map.values()][random(map.size)];

const draw = (individual: Individual, tid: number, sid: number): boolean[][] => {
  const blocks = [0, 1, 2, 3].map(() => Buffer.alloc(12));
  const [a, b, , d] = blocks;
  a.writeUInt16LE(1 + random(411), 0);
  a.writeUInt16LE(individual.item, 2);
  a.writeUInt32LE(individual.level ** 3, 4); // 経験値タイプ0
  a[9] = 70;
  const moves = [MOVES.get('はたく'), ...individual.moves];
  moves.forEach((move, i) => {
    b.writeUInt16LE(move?.id ?? 0, i * 2);
    b[8 + i] = move?.pp ?? 0;
  });
  d[1] = random(200);
  d.writeUInt16LE(individual.level + individual.version * 128 + individual.ball * 2048 + individual.gender * 32768, 2);
  const ability = individual.species.dual ? individual.pid % 2 : 0;
  const { c, d: spd, s } = individual.ivs;
  d.writeUInt32LE(random(32768) + s * 2 ** 15 + c * 2 ** 20 + spd * 2 ** 25 + ability * 2 ** 31, 4);

  const data = Buffer.alloc(96);
  data.writeUInt32LE(individual.pid, 8);
  data.writeUInt16LE(tid, 12);
  data.writeUInt16LE(sid, 14);
  Buffer.concat(blockOrder(individual.pid).map((i) => blocks[i])).copy(data, 40);
  for (let i = 40; i < 88; i++) data[i] ^= data[8 + (i % 4)] ^ data[12 + (i % 4)];
  return Array.from({ length: 24 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => ((data[r * 4 + (c >> 1)] >> ((c & 1) * 4)) & 15) !== 0),
  );
};

const randomIndividual = (): Individual => ({
  pid: random(2 ** 32),
  species: { growth: 0, dual: random(2) === 0 },
  item: random(2) ? pick(ITEMS) : 0,
  moves: [pick(MOVES), pick(MOVES), random(2) ? pick(MOVES) : undefined],
  level: 1 + random(100),
  version: 1 + random(5),
  ball: 1 + random(12),
  gender: random(2),
  ivs: { c: random(32), d: random(32), s: random(32) },
});

test('同じ裏IDの個体のコードをANDすると、裏IDだけが残る', () => {
  for (let n = 0; n < 200; n++) {
    const sid = random(65536);
    const tid = random(65536);
    const digits = [12, 8, 4, 0].map((shift) => (sid >> shift) & 15);
    let rest = [0xffff, 0xffff, 0xffff, 0xffff];
    for (let i = 0; i < 100; i++) {
      const individual = randomIndividual();
      const code = sidCode(draw(individual, tid, sid), individual);
      assert.match(code ?? '', /^[0-9A-F]{4}(-[0-9A-F]{4}){3}$/);
      const masks = code!.split('-').map((mask) => parseInt(mask, 16));
      rest = rest.map((mask, digit) => mask & masks[digit]);
    }
    assert.deepEqual(
      rest,
      digits.map((v) => 0x8000 >> v),
    );
  }
});

test('模様と入力が矛盾していればnullを返す', () => {
  const individual = randomIndividual();
  const noise = draw(individual, 12345, 0x1234);
  // 全部透明なら鍵が0に決まるが、IDの行の透明とは両立しない
  individual.pid = 0xffff0000;
  assert.equal(
    sidCode(
      noise.map((row) => row.map(() => false)),
      individual,
    ),
    null,
  );
});

test('ブロックの並び', () => {
  assert.deepEqual(blockOrder(0), [0, 1, 2, 3]);
  assert.deepEqual(blockOrder(1), [0, 1, 3, 2]);
  assert.deepEqual(blockOrder(23), [3, 2, 1, 0]);
});

test('ROMから書き出したデータ', () => {
  assert.equal(SPECIES.size, 386);
  assert.equal(MOVES.size, 354);
  assert.deepEqual(SPECIES.get('コラッタ'), { growth: 0, dual: true });
  assert.equal(MOVES.get('10まんボルト')?.pp, 15);
  assert.equal(ITEMS.get('オボンのみ'), 142);
});

test('コードの読み取りと候補の絞り込み', () => {
  const text = '7FF2-5CFE-7BF4-0010 ゴルバット D6F4F7B9\r\n\n78ff-0400-075f-747f\n';
  const { codes, invalidLines } = parseCodes(text);
  assert.deepEqual(invalidLines, []);
  assert.deepEqual(candidateDigits(codes), [[1, 2, 3, 4, 8, 9, 10, 11, 14], [5], [6, 7, 9, 11, 13], [11]]);

  assert.deepEqual(parseCodes('7FF2-5CFE-7BF4-0010\n7FF2-5CFE-7BF4\n7FF2-5CFE-7BF4-00100').invalidLines, [2, 3]);
});
