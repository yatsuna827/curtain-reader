///|
const BASE_X : Int32 = 10

///|
const BASE_Y : Int32 = 25

///|
const BASE_WIDTH : Int32 = 60

///|
/// ノイズのない左の窓まわりのドット絵。pictures/base.png の x=10〜69, y=25〜73 を書き写したもの。
/// 1文字が1ドットで、"#" は黒、"a" 以降は palette の1番目以降の色を表す。
let base_rows : ReadOnlyArray[String] = [
  "############################################################", "############################################################",
  "############################################################", "############################################################",
  "############################################################", "############################################################",
  "############################################################", "######aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "######bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "######bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "######aabbbbbbbbbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabbbb", "######ccabbbbbbbbbbaccccccccccccccccccccccccccccccccccccabbb",
  "######bdcabbbbbbbbacdabbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbdcabb", "######adbcaaaaaaaacadeaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadbcaa",
  "######adbbccccccccaedeaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadbbcc", "######adbbcaaaaaaceedeaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadbbca",
  "######adbbcaaaaaaceedeaffffffffffffffffffffffffffffffaadbbcd", "######adbbcaaaaaaceedeafddddddddddddddddddddddddddddfaadbbdb",
  "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbdb", "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbdb",
  "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbdg", "######adbbcaaaaaaceedeafdbbccccccccccccccccccccccbbdfaadbbdh",
  "######adbbcaaaaaaceedeafdbhhgggghgggggggggghgggghhbdfaadbbcd", "######adbbcaaaaaaceedeafdhbcggggcggggggggggcggggcbhdfaadbbca",
  "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbca", "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbca",
  "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbca", "######adbbcaaaaaaceedeafdbbcggggcggggggggggcggggcbbdfaadbbca",
  "######adbbcaaaaaaceedeafdbbccccccccccccccccccccccbbdfaadbbca", "######adbbcaaaaaaceedeafdbhhgggghgggggggggghgggghhbdfaadbbca",
  "######adbbcaaaaaaceedeafdhbcggggcggggggggggcggggcbhdfaadbbca", "######adbbcaaaaaaceedijidbbcggggcggggggggggcggggcbbdijadbbca",
  "######jdjbcaaaaaacejdiiidggckkkkckkkkkkkkkkckkkkcggdiijdjbca", "######fdhjcaaaaaacjidfffdggchhhhchhhhhhhhhhchhhhcggdfffdhjca",
  "######adhhcjjjjjjcifdfafdggchhhhchhhhhhhhhhchhhhcggdfaadhhcj", "######fdbhcffffffcfedfffdggddddddddddddddddddddddggdfffdbhcf",
  "######fdhbcffffffcefdfffdgdlllllllllllllllllllllldgdfffdhbcf", "######fdhhcaaaaaacffdfffddllllllllllllllllllllllllddfffdhhca",
  "######ddhhcffffffcffdddddlllllllllllllllllllllllllldddddhhcf", "######midhcffffffcfdimmmnllllllllllllllllllllllllllnmmmidhcf",
  "######mmidcffffffcdimmmmnllllllllllllllllllllllllllnmmmmidcf", "######mmmiddddddddimmmmmllllllllllllllllllllllllllllmmmmmidd",
  "######mmmmmmmmmmmmmmmmmmllllllllllllllllllllllllllllmmmmmmmm", "######mmmmmmmmmmmmmmmmmmllllllllllllllllllllllllllllmmmmmmmm",
  "######mmmmmmmmmmmmmmmmmnllllllllllllllllllllllllllllnmmmmmmm", "######mmmmmmmmmmmmmmmmmnllllllllllllllllllllllllllllnmmmmmmm",
  "######mmmmmmmmmmmmmmmmmnllllllllllllllllllllllllllllnmmmmmmm", "######mmmmmmmmnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "######mmmmmmmmnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
]

///|
/// 0番目は黒
let palette : ReadOnlyArray[(Double, Double, Double)] = [
  (0, 0, 0),
  (232, 232, 184),
  (248, 248, 248),
  (168, 168, 184),
  (64, 72, 104),
  (208, 208, 152),
  (112, 168, 104),
  (200, 232, 232),
  (168, 208, 192),
  (160, 160, 144),
  (192, 192, 184),
  (168, 208, 240),
  (240, 176, 128),
  (200, 136, 96),
  (232, 160, 104),
]

///|
let base_colors : FixedArray[Int32] = [
  for i in 0..<(BASE_WIDTH * base_rows.length()) => {
    match base_rows[i / BASE_WIDTH][i % BASE_WIDTH] {
      '#' => 0
      c => c.to_int() - 'a' + 1
    }
  }
]

///|
/// ノイズのない画面の色番号。窓まわり以外は黒とみなす
fn base_color(x : Int32, y : Int32) -> Int32 {
  let i = x - BASE_X
  let j = y - BASE_Y
  if i is (0..<BASE_WIDTH) && j >= 0 && j < base_rows.length() {
    base_colors[j * BASE_WIDTH + i]
  } else {
    0
  }
}

///|
fn luma(r : Double, g : Double, b : Double) -> Double {
  0.299 * r + 0.587 * g + 0.114 * b
}

///|
let palette_luma : FixedArray[Double] = [
  for (r, g, b) in palette => luma(r, g, b)
]
