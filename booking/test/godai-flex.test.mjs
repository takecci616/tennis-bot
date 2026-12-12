// テニススクール(GODAI)の振替の結果カード(src/godai-flex.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTransferResultFlex } from '../src/godai-flex.ts';
import { transferResultText } from '../../lib/godai-transfer.ts';

const SLOT = { date: '2026-12-11', start: '20:25', name: '金N2C', course: '5345', coach: '藤本 昇' };
const texts = (c) => (c.type === 'text' ? [c.text] : (c.contents ?? []).flatMap(texts));
const rowsOf = (m) => m.contents.body.contents.filter((c) => c.layout === 'horizontal').map((r) => r.contents.map((t) => t.text));

test('godai-flex: 成功は緑の帯 + 表(振替先・コーチ・振替元)。前日・当日だけ 330 円の注意。説明文は置かない', () => {
  const m = buildTransferResultFlex('done', SLOT, '2026-11-18', { paid: true });
  assert.equal(m.type, 'flex');
  assert.equal(m.contents.header.backgroundColor, '#15803D');
  assert.deepEqual(texts(m.contents.header), ['🔁 振替が完了だッポー！']);
  assert.deepEqual(rowsOf(m), [['振替先', '12/11(金) 20:25'], ['コーチ', '藤本 昇'], ['振替元', '11/18(水) のお休みの分']]);
  assert.deepEqual(texts(m.contents.body).slice(-1), ['⚠ 取り消すと 330 円かかるッポ(前日・当日のため)']);
  // 通知に出る文字は、文字だけの知らせと同じ内容(改行は区切りに)
  assert.equal(m.altText, transferResultText('done', SLOT, '2026-11-18', { paid: true }).replaceAll('\n', ' / '));
  const free = buildTransferResultFlex('done', SLOT, '2026-11-18');
  assert.equal(texts(free.contents.body).some((t) => t.includes('330')), false);
  assert.equal(texts(free.contents.body).some((t) => /カレンダー|見張りは解除/.test(t)), false);
});

test('godai-flex: 受ける回から振り替えたときは振替元にその回。コーチ名が無ければクラス名', () => {
  const m = buildTransferResultFlex('done', { ...SLOT, coach: undefined, source: '2026-12-16', sourceStart: '20:25' }, '');
  assert.deepEqual(rowsOf(m), [['振替先', '12/11(金) 20:25'], ['クラス', '金N2C'], ['振替元', '12/16(水) 20:25 の回']]);
});

test('godai-flex: うまくいかなかった結果は灰の帯 + 赤い理由。確かめが要る結果は琥珀の帯 + お願い。知らない結果は null', () => {
  const failed = buildTransferResultFlex('failed', SLOT);
  assert.equal(failed.contents.header.backgroundColor, '#6B7280');
  assert.deepEqual(rowsOf(failed).at(-1), ['理由', '3 回失敗したッポ…']);
  assert.equal(failed.contents.body.contents.find((c) => c.layout === 'horizontal' && c.contents[0].text === '理由').contents[1].color, '#DC2626');
  assert.deepEqual(texts(failed.contents.body).slice(-1), ['スクールのマイページから操作してほしいクル']);
  const unknown = buildTransferResultFlex('unknown', SLOT);
  assert.equal(unknown.contents.header.backgroundColor, '#9A3412');
  assert.deepEqual(texts(unknown.contents.body).slice(-1), ['スクールのマイページで確かめてほしいクル']);
  for (const st of ['dry', 'already', 'source_closed', 'no_source']) {
    const m = buildTransferResultFlex(st, SLOT);
    assert.equal(m.contents.header.backgroundColor, '#6B7280', st);
    assert.equal(rowsOf(m).at(-1)[0], '理由', st);
    assert.ok(m.altText.length > 0 && m.altText.length <= 400, st);
  }
  assert.equal(buildTransferResultFlex('full', SLOT), null);
  assert.equal(buildTransferResultFlex('???', SLOT), null);
});
