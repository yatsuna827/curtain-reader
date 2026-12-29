import assert from 'node:assert/strict';
import test from 'node:test';
import { LEARNSETS, SPECIES } from '../src/data.ts';
import { parseIndividual, wildMoves } from '../src/wild.ts';

test('野生個体のわざ', () => {
  assert.deepEqual(wildMoves('ゴルバット', 40), ['かみつく', 'つばさでうつ', 'あやしいひかり', 'エアカッター']);
  assert.deepEqual(wildMoves('ドゴーム', 40).slice(1), ['ちょうおんぱ', 'ふみつけ', 'いやなおと']);
  assert.deepEqual(wildMoves('ゴニョニョ', 36).slice(1), ['ふみつけ', 'いやなおと', 'ほえる']);

  assert.deepEqual(wildMoves('コイキング', 5), ['はねる']);
  assert.deepEqual(wildMoves('', 5), []);
  assert.deepEqual([...LEARNSETS.keys()], [...SPECIES.keys()]);
});

test('乱数調整ツールの行', () => {
  const expected = { species: 'ゴニョニョ', level: '36', pid: '2175576E', c: '8', d: '29', s: '27' };
  assert.deepEqual(parseIndividual('ゴニョニョ\t36\t2175576E\tなまいき\t24\t27\t8\t8\t29\t27\n'), expected);
  assert.deepEqual(
    parseIndividual('ゴニョニョ    36    2175576E    なまいき    24    27    8    8    29    27'),
    expected,
  );
  for (const text of [
    '',
    'ゴニョニョ',
    'ゴニョゴニョ 36 2175576E なまいき 24 27 8 8 29 27',
    'ゴニョニョ 0 2175576E なまいき 24 27 8 8 29 27',
    'ゴニョニョ 36 2175576G なまいき 24 27 8 8 29 27',
    'ゴニョニョ 36 2175576E なまいき 24 27 8 8 29',
    'ゴニョニョ 36 2175576E なまいき 24 27 8 8 29 32',
  ]) {
    assert.equal(parseIndividual(text), null, text);
  }
});
