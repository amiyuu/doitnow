// 集計と互換性のテストで使う、改良前の形の記録（2026年12月、端末のローカル時刻）
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const NOW = at(15, 12);
const FIXTURE = [
  { id: "A", title: "英語レポート3", firstStep: "ファイルを開く", yaranakyaAt: at(15, 8), startableAt: at(15, 8), chakushuAt: at(15, 10), completedAt: at(15, 11), iyasa: 4 },
  { id: "B", title: "英語レポート2", firstStep: "ファイルを開く", yaranakyaAt: at(14, 8), startableAt: at(14, 8), chakushuAt: at(14, 9), iyasa: null },
  { id: "C", title: "統計の課題", firstStep: null, yaranakyaAt: at(13, 8), startableAt: at(13, 8), chakushuAt: at(13, 9), iyasa: 5 },
  { id: "D", title: "古い課題", firstStep: null, yaranakyaAt: at(1, 8), startableAt: at(1, 8), chakushuAt: at(1, 9), iyasa: null },
  { id: "E", title: "フォーム記入", firstStep: null, yaranakyaAt: at(15, 9), startableAt: at(15, 9), chakushuAt: null, iyasa: null },
];
module.exports = { at, NOW, FIXTURE };
