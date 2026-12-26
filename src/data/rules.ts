/* 服装指数のルール。数字を直すときは、このファイルだけを直す。

   tenki.jp の服装指数を基準にした表。tenki.jp の予報49日分（姫路・那覇・札幌・富良野）で、
   朝＝最低気温・昼＝最高気温として合わせ、98件中92件が一致。公式の計算式ではない。 */
export const RULES = {
  /** 服装指数。below＝この気温（℃）未満、temp＝指数で入れたときに置きかえる気温 */
  index: [
    { below: -3, index: 0, temp: -5, label: "何を着ても寒い" },
    { below: 0, index: 10, temp: -2, label: "とても寒い" },
    { below: 3, index: 20, temp: 1, label: "ダウンで防寒" },
    { below: 7, index: 30, temp: 5, label: "コートが必要" },
    { below: 12, index: 40, temp: 9, label: "裏地付きのコート" },
    { below: 20, index: 50, temp: 16, label: "薄手の上着" },
    { below: 23, index: 60, temp: 21, label: "長袖で快適" },
    { below: 28, index: 70, temp: 25, label: "半袖＋羽織り" },
    { below: 30, index: 80, temp: 29, label: "半袖1枚" },
    { below: 33, index: 90, temp: 31, label: "かなり暑い" },
    { below: 999, index: 100, temp: 35, label: "とても暑い" },
  ],

  /** 気温帯（体感℃）。寒い順に 0〜7 の番号で呼び、服の一覧（clothes.ts）もこの番号を使う */
  bands: [
    { below: 3, label: "3℃未満", fine: "ダウンコート", rough: "防寒具", idx: "0〜20" },
    { below: 7, label: "3〜7℃", fine: "冬物コート", rough: "防寒具〜上着", idx: "30" },
    { below: 12, label: "7〜12℃", fine: "トレンチ・薄手のコート", rough: "上着", idx: "40" },
    { below: 16, label: "12〜16℃", fine: "セーター", rough: "薄手の上着", idx: "50" },
    { below: 20, label: "16〜20℃", fine: "カーディガン", rough: "薄手の上着〜薄手の長袖", idx: "50" },
    { below: 23, label: "20〜23℃", fine: "長袖シャツ", rough: "薄手の長袖", idx: "60" },
    { below: 30, label: "23〜30℃", fine: "半袖シャツ", rough: "半袖", idx: "70〜80" },
    { below: 99, label: "30℃以上", fine: "半袖（室内は羽織り）", rough: "半袖", idx: "90〜100" },
  ],

  /** 暑さ・寒さの感じ方（体感に足す℃） */
  feel: [
    { value: -3, label: "かなり寒がり" },
    { value: -2, label: "寒がり" },
    { value: 0, label: "ふつう" },
    { value: 2, label: "暑がり" },
    { value: 3, label: "かなり暑がり" },
  ],

  /** 湿度（%）・風速（m/s）がわからないときの値 */
  defaultHumidity: 60,
  defaultWind: 2,

  /** いる場所の補正（℃）。cool＝冷房は最大この温度、warm＝暖房は最低この温度、none＝空調なしに足す値 */
  place: { cool: 24, warm: 22, none: 0 },

  /** 中間着のルール（仮の値。体感℃） */
  middle: {
    /** いちばん寒い時間がこれ未満なら中間着を着る */
    below: 16,
    /** これ未満なら軽い上着・暖かい上着・ダウンも足す */
    light: 10,
    warm: 5,
    down: 0,
    /** その時間がこれ以上なら、中間着の前を開ける・ぬぐ */
    open: 16,
    off: 20,
    /** 上着は、これ未満の時間に着る */
    outer: 12,
    /** 「薄着に・厚着に」で動かす幅 */
    step: 4,
  },

  /** 傘と雨の強さ */
  rain: {
    /** 7〜23時の降水確率（%）がこれ以上なら、傘の札を出す */
    fold: 40,
    /** 雨の量がわからないときだけ、確率がこれ以上で折りたたみではなく傘にする */
    umbrella: 70,
    /** 1時間の雨の量（mm）の境目。小雨・雨・強い雨・激しい雨に分ける（仮の値）。
        20mmからは傘をさしていてもぬれる、という気象庁の目安に合わせた */
    levels: [1, 10, 20],
  },

  /** どんな日か。外の体感の平均（℃）が upTo 以下なら、その日。
      key は背景色の名前で、styles/tokens.css の data-temp と合わせる */
  days: [
    { upTo: 7, key: "cold", label: "寒い日" },
    { upTo: 14, key: "cool", label: "肌寒い日" },
    { upTo: 22, key: "mild", label: "ちょうどいい日" },
    { upTo: 27, key: "warm", label: "暖かい日" },
    { upTo: 99, key: "hot", label: "暑い日" },
  ],
};
