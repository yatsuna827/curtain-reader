///|
/// エミュレータの実際の画面 (pictures/target.png) に出ていた模様
let emulator_pattern : ReadOnlyArray[String] = [
  "........", "........", "########", "########", "#.####.#", "####..#.", ".####.#.",
  "########", "####....", "####....", "########", "########", "########", "########",
  "########", "########", "#.######", "########", "########", "########", "########",
  "########", "........", "........",
]

///|
let blank : ReadOnlyArray[String] = [ for _ in 0..<ROWS => "........" ]

///|
fn screen(
  pattern : ReadOnlyArray[String],
  x : Int32,
  y : Int32,
) -> (Double, Double, Double) {
  if in_curtain(x, y) {
    let column = if x < RIGHT { x - LEFT } else { RIGHT + COLUMNS - 1 - x }
    if pattern[y - TOP][column] == '#' {
      return (0, 0, 0)
    }
  }
  if x >= BASE_X + BASE_WIDTH || y >= BASE_Y + base_rows.length() {
    (168, 168, 160)
  } else {
    palette[base_color(x, y)]
  }
}

///|
priv struct Shot {
  width : Int32
  height : Int32
  /// 1ドットの大きさ (ピクセル)
  dot : Double
  /// 傾き (度)
  tilt : Double
  /// ゲーム画面の左上の位置
  origin : (Double, Double)
  perspective : Double
}

///|
fn Shot::take(
  self : Shot,
  color : (Int32, Int32) -> (Double, Double, Double),
) -> Unit {
  let { width, height, dot, tilt, origin: (ox, oy), perspective, } = self
  let cos = @math.cos(tilt * @math.PI / 180)
  let sin = @math.sin(tilt * @math.PI / 180)
  let samples = 3
  allocate(width, height)
  let mut seed = 1L
  fn noisy(value : Double, gain : Double) -> Int32 {
    seed = seed * 48271 % 2147483647
    let noise = (seed.to_double() / 2147483647 - 0.5) * 30
    (45.0 + value * gain + noise).to_int().clamp(min=0, max=255)
  }

  for i in 0..<(width * height) {
    let (r, g, b) = for s in 0..<(samples * samples); r = 0.0, g = 0.0, b = 0.0 {
      fn offset(k : Int32) {
        ((k.to_double() + 0.5) / samples.to_double() - 0.5) * dot * 0.8
      }

      let px = (i % width).to_double() + offset(s % samples) - ox
      let py = (i / width).to_double() + offset(s / samples) - oy
      let scale = dot * (1 + perspective * px / width.to_double())
      let gx = ((px * cos + py * sin) / scale).floor().to_int()
      let gy = ((-px * sin + py * cos) / scale).floor().to_int()
      if gx < 0 || gy < 0 || gx >= 240 || gy >= 160 {
        continue r, g, b
      }
      let (cr, cg, cb) = color(gx, gy)
      continue r + cr, g + cg, b + cb
    } nobreak {
      let count = (samples * samples).to_double()
      (r / count, g / count, b / count)
    }
    set_pixel(i, (noisy(r, 0.7) << 16) | (noisy(g, 0.6) << 8) | noisy(b, 0.75))
  }
}

///|
fn assert_reads(pattern : ReadOnlyArray[String]) -> Unit raise {
  assert_true(extract())
  for r in 0..<ROWS {
    let row = [ for c in 0..<COLUMNS => if is_noise(r, c) { "#" } else { "." } ]
    assert_eq("\{r}: \{row.join("")}", "\{r}: \{pattern[r]}")
  }
}

///|
fn Shot::check(self : Shot) -> Unit raise {
  for pattern in [emulator_pattern, blank] {
    self.take((x, y) => screen(pattern, x, y))
    assert_reads(pattern)
  }
}

///|
test "read an emulator screenshot" {
  for pattern in [emulator_pattern, blank] {
    allocate(240, 160)
    for i in 0..<(240 * 160) {
      let (r, g, b) = screen(pattern, i % 240, i / 240)
      set_pixel(i, (r.to_int() << 16) | (g.to_int() << 8) | b.to_int())
    }
    assert_reads(pattern)
  }
}

///|
test "read the whole screen from the front" {
  Shot::{
    width: 1600,
    height: 1200,
    dot: 6,
    tilt: 0,
    origin: (80, 120),
    perspective: 0,
  }.check()
}

///|
test "read a tilted photo" {
  Shot::{
    width: 1600,
    height: 1200,
    dot: 6,
    tilt: 4,
    origin: (150, 60),
    perspective: 0.05,
  }.check()
}

///|
test "read a portrait close-up" {
  Shot::{
    width: 1200,
    height: 1600,
    dot: 14,
    tilt: -5,
    origin: (-100, 0),
    perspective: -0.08,
  }.check()
}

///|
test "read a small close-up" {
  Shot::{
    width: 900,
    height: 700,
    dot: 12,
    tilt: 7,
    origin: (-60, -200),
    perspective: 0.05,
  }.check()
}

///|
test "read blurred small dots" {
  Shot::{
    width: 1000,
    height: 750,
    dot: 4,
    tilt: -8,
    origin: (20, 120),
    perspective: 0,
  }.check()
}

///|
test "report that there is no window" {
  let shot : Shot = {
    width: 1000,
    height: 700,
    dot: 6,
    tilt: 2,
    origin: (0, 0),
    perspective: 0,
  }
  shot.take((x, y) => {
    if x % 16 < 2 || y % 16 < 2 {
      (200, 200, 190)
    } else {
      (160, 160, 152)
    }
  })
  assert_false(extract())
  allocate(0, 0)
  assert_false(extract())
}
