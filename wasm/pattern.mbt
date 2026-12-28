///|
/// あるドットが黒になったとき、周囲のピクセルがどれだけ暗くなるか
priv struct Effect {
  pixels : Array[Int32]
  deltas : Array[Double]
}

///|
/// 推定中の模様。residualは、実際の画像から今の模様での予測を引いた差。
/// effectsはドットごとに左カーテン、右カーテンの順で並べる
priv struct Pattern {
  black : FixedArray[Bool]
  effects : FixedArray[Effect]
  residual : FixedArray[Double]
  // costで同じピクセルを二重に数えないための印
  seen : FixedArray[Int32]
  mut stamp : Int32
}

///|
fn Pattern::Pattern(
  blur : Blur,
  pixels : Array[Pixel],
  colors : FixedArray[Double],
) -> Pattern {
  let effects : FixedArray[Effect] = [
    for _ in 0..<(ROWS * COLUMNS * 2) => { pixels: [], deltas: [], }
  ]
  let residual : FixedArray[Double] = [
    for p in pixels => p.luma - blur.render(p, colors)
  ]
  for index, p in pixels {
    blur.aim(p)
    let { h, v, .. } = blur
    for j in 0..<SPAN {
      for i in 0..<SPAN {
        let x = h.first + i
        let y = v.first + j
        if !in_curtain(x, y) {
          continue
        }
        let (side, column) = if x < RIGHT {
          (0, x - LEFT)
        } else {
          (1, RIGHT + COLUMNS - 1 - x)
        }
        let effect = effects[((y - TOP) * COLUMNS + column) * 2 + side]
        effect.pixels.push(index)
        effect.deltas.push(
          v.weights[j] * h.weights[i] * (colors[0] - colors[base_color(x, y)]),
        )
      }
    }
  }
  {
    black: FixedArray::make(ROWS * COLUMNS, false),
    effects,
    residual,
    seen: FixedArray::make(pixels.length(), 0),
    stamp: 0,
  }
}

///|
fn Pattern::flip(self : Pattern, dot : Int32) -> Unit {
  let sign = if self.black[dot] { 1.0 } else { -1.0 }
  for side in 0..<2 {
    let { pixels, deltas, } = self.effects[dot * 2 + side]
    for i, pixel in pixels {
      self.residual[pixel] += sign * deltas[i]
    }
  }
  self.black[dot] = !self.black[dot]
}

///|
fn Pattern::cost(self : Pattern, dots : ArrayView[Int32]) -> Double {
  self.stamp += 1
  let mut sum = 0.0
  for dot in dots {
    for side in 0..<2 {
      for pixel in self.effects[dot * 2 + side].pixels {
        if self.seen[pixel] != self.stamp {
          self.seen[pixel] = self.stamp
          sum += self.residual[pixel] * self.residual[pixel]
        }
      }
    }
  }
  sum
}

///|
fn Pattern::try_flip(self : Pattern, dots : ArrayView[Int32]) -> Bool {
  let before = self.cost(dots)
  for dot in dots {
    self.flip(dot)
  }
  let improved = self.cost(dots) < before - 1.0e-6
  if !improved {
    for dot in dots {
      self.flip(dot)
    }
  }
  improved
}

///|
/// 反転を試して、差の二乗和が減らなくなるまで繰り返す
fn Pattern::optimize(self : Pattern) -> Unit {
  for _ in 0..<100 {
    let improved = for dot in 0..<(ROWS * COLUMNS); improved = false {
      let alone = self.try_flip([dot])
      // 隣り合う2ドットの入れ替わりで行き詰まらないように、2ドット同時の反転も試す
      let with_right = dot % COLUMNS < COLUMNS - 1 &&
        self.try_flip([dot, dot + 1])
      let with_below = dot / COLUMNS < ROWS - 1 &&
        self.try_flip([dot, dot + COLUMNS])
      continue improved || alone || with_right || with_below
    } nobreak {
      improved
    }
    if !improved {
      break
    }
  }
}

///|
/// ほかのドットを固定したときの、そのドットの透明度。sidesは使うカーテン (0=左 1=右)。
/// 対応するピクセルがなければNaN
fn Pattern::clearness(
  self : Pattern,
  dot : Int32,
  sides~ : ArrayView[Int32],
) -> Double {
  let mut num = 0.0
  let mut den = 0.0
  for side in sides {
    let { pixels, deltas, } = self.effects[dot * 2 + side]
    for i, pixel in pixels {
      let d = deltas[i]
      num += d * (self.residual[pixel] + (if self.black[dot] { d } else { 0 }))
      den += d * d
    }
  }
  if den > 1 {
    1 - num / den
  } else {
    @double.not_a_number
  }
}

///|
fn Pattern::readings(self : Pattern) -> Array[Reading] {
  [
    for dot in 0..<(ROWS * COLUMNS) => {
      let value = self.clearness(dot, sides=[0, 1])
      fn one_side(side : Int32) {
        let clearness = self.clearness(dot, sides=[side])
        if clearness.is_nan() {
          value
        } else {
          clearness
        }
      }

      { value, left: one_side(0), right: one_side(1), }
    }
  ]
}
