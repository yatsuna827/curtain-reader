///|
/// 位置合わせに使う範囲 (ゲーム画面の座標)
const X0 : Int32 = 14

///|
const X1 : Int32 = 66

///|
const Y0 : Int32 = 29

///|
const Y1 : Int32 = 70

///|
const LEFT : Int32 = 32

///|
const RIGHT : Int32 = 56

///|
const TOP : Int32 = 40

///|
const ROWS : Int32 = 24

///|
const COLUMNS : Int32 = 8

///|
/// 位置合わせに使う範囲の四隅。左上から時計回りに x, y を並べたもの
let anchors : FixedArray[Double] = [14, 29, 66, 29, 66, 70, 14, 70]

///|
fn in_curtain(x : Int32, y : Int32) -> Bool {
  y >= TOP &&
  y < TOP + ROWS &&
  ((x >= LEFT && x < LEFT + COLUMNS) || (x >= RIGHT && x < RIGHT + COLUMNS))
}

///|
/// 左カーテン基準の列から、side (0=左 1=右) のカーテンでのx座標を求める。右カーテンは左カーテンの左右反転
fn column_to_x(side~ : Int32, column : Int32) -> Int32 {
  if side == 0 {
    LEFT + column
  } else {
    RIGHT + COLUMNS - 1 - column
  }
}

///|
/// 位置と色を合わせるのに使うドット。カーテンは除く
let refs : Array[(Int32, Int32)] = {
  let width = X1 - X0
  let dots = [
    for i in 0..<(width * (Y1 - Y0)) => (X0 + i % width, Y0 + i / width)
  ]
  dots.filter(dot => !in_curtain(dot.0, dot.1))
}
