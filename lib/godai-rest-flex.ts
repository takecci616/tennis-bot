// ============================================================
// テニススクール(GODAI)のお休みの結果カード(Flex Message。2026-12-13 本人依頼。それまでは文字だけの返信)。
//
//   buildRestResultFlex(status, lesson, coach?) → カード
//
//   Worker(「はい」への返信・締切のお断り)と Pi(登録が長引いたときの後追いの push)の両方が使うので lib に置く。
//   形は自動予約・振替の結果カードと同じ: 帯の色 = してほしいこと(緑: 良い知らせ / 琥珀: 対応が要る / 灰: うまくいかなかった)、
//   1 件の明細は表(日時・コーチを太字)、赤は理由だけ、お願いは薄い琥珀の箱。説明文は置かない。
//   コーチの名前だけ出す(コース名は出さない = 本人指定。名前が分からないときだけコース名で代える)。
//   通知に出る文字(altText)は、これまでの文字だけの返信(lib/godai-rest.ts の restResultText)そのまま。
//   帯・表の寸法と色は worker/src/flex.ts・booking/src/result-flex.ts と同じ値(変えるときは 3 か所そろえる)。
// ============================================================
import type { messagingApi } from '@line/bot-sdk'; // 型だけ借りる(実行時には読み込まない)
import { restResultText, restSlotText } from './godai-rest.ts';
import type { RestLesson } from './godai-rest.ts';

type FlexBox = messagingApi.FlexBox;
type FlexComponent = messagingApi.FlexComponent;

const COLOR_OK = '#15803D'; // 緑
const COLOR_FAIL = '#6B7280'; // 灰
const COLOR_ACT = '#9A3412'; // 琥珀
const COLOR_REASON = '#DC2626'; // 理由の赤
const COLOR_TEXT = '#111827';
const COLOR_LABEL = '#6B7280';

const header = (title: string, bg: string): FlexBox => ({
  type: 'box',
  layout: 'horizontal',
  backgroundColor: bg,
  paddingAll: '14px',
  paddingStart: '16px',
  paddingEnd: '16px',
  contents: [{ type: 'text', text: title, color: '#FFFFFF', weight: 'bold', size: 'lg', flex: 1, gravity: 'center', adjustMode: 'shrink-to-fit' }],
});
const row = (k: string, v: string, { strong = false, color = COLOR_TEXT }: { strong?: boolean; color?: string } = {}): FlexBox => ({
  type: 'box',
  layout: 'horizontal',
  margin: 'md',
  contents: [
    { type: 'text', text: k, size: 'sm', color: COLOR_LABEL, flex: 2 },
    { type: 'text', text: v || '-', size: 'sm', color, flex: 5, wrap: true, ...(strong ? { weight: 'bold' } : {}) },
  ],
});
const noteBox = (text: string): FlexBox => ({
  type: 'box',
  layout: 'vertical',
  margin: 'md',
  backgroundColor: '#FFF7E6',
  cornerRadius: 'md',
  paddingAll: '10px',
  contents: [{ type: 'text', text, size: 'sm', color: '#8A4B00', wrap: true }],
});

const TITLE_FAIL = '🛌 お休みにできなかったッポ…';
const ASK_MYPAGE = 'スクールのマイページから操作してほしいクル';
const ASK_PHONE = 'スクールに電話で連絡してほしいクル';

// 結果ごとの帯(題・色)と、理由・お願い
function look(status: string): { title: string; color: string; reason?: string; ask?: string } {
  switch (status) {
    case 'done':
      return { title: '🛌 お休みにしたッポ', color: COLOR_OK };
    case 'dry':
      return { title: '🛌 (お試し)確認画面まで進めたッポ', color: COLOR_FAIL, reason: '登録はしていないッポ' };
    case 'not_open':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: 'もうお休みか振替になっているッポ' };
    case 'not_found':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: '受講予定に見つからなかったッポ…', ask: '「おやすみ」からやり直してほしいクル' };
    case 'no_button':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: '締切を過ぎたかもしれないッポ', ask: ASK_PHONE };
    case 'closed':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: '締切(開始の 30 分前)を過ぎているッポ', ask: ASK_PHONE };
    case 'unknown':
      return { title: '🛌 お休みを確かめてほしいクル', color: COLOR_ACT, reason: '登録を送ったけど、結果を確かめられなかったッポ…', ask: 'スクールのマイページで確かめてほしいクル' };
    case 'auth':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: 'スクールのサイトにログインできなかったッポ…', ask: ASK_MYPAGE };
    case 'off':
      return { title: TITLE_FAIL, color: COLOR_FAIL, reason: 'お休みの機能はいま止まっているッポ', ask: ASK_MYPAGE };
    default:
      return { title: TITLE_FAIL, color: COLOR_FAIL, ask: ASK_MYPAGE };
  }
}

export function buildRestResultFlex(status: string, l: RestLesson, coach = ''): messagingApi.FlexMessage {
  const t = look(status);
  const rows: FlexComponent[] = [
    row('日時', restSlotText({ date: l.date, start: l.start, name: '' }).trim(), { strong: true }),
    coach ? row('コーチ', coach, { strong: true }) : row('コース', l.name, { strong: true }),
    ...(t.reason ? [row('理由', t.reason, { strong: true, color: COLOR_REASON })] : []),
    ...(t.ask ? [noteBox(t.ask)] : []),
  ];
  return {
    type: 'flex',
    altText: restResultText(status, l).replaceAll('\n', ' / ').slice(0, 400),
    contents: {
      type: 'bubble',
      size: 'mega',
      header: header(t.title, t.color),
      body: { type: 'box', layout: 'vertical', paddingAll: '16px', paddingTop: '12px', backgroundColor: '#FFFFFF', contents: rows },
    },
  };
}
