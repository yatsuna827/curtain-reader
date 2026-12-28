///|
priv suberror Unsolvable {
  Unsolvable
}

///|
/// 連立一次方程式 Ax=b を解く。aは行優先で、aもbも書き換える
fn solve(
  a : FixedArray[Double],
  b : FixedArray[Double],
) -> FixedArray[Double] raise Unsolvable {
  let n = b.length()
  fn swap(xs : FixedArray[Double], i : Int32, j : Int32) {
    let t = xs[i]
    xs[i] = xs[j]
    xs[j] = t
  }

  for c in 0..<n {
    let pivot = for r in (c + 1)..<n; p = c {
      continue if a[r * n + c].abs() > a[p * n + c].abs() { r } else { p }
    } nobreak {
      p
    }
    guard a[pivot * n + c].abs() >= 1.0e-9 else { raise Unsolvable }
    if pivot != c {
      for k in 0..<n {
        swap(a, c * n + k, pivot * n + k)
      }
      swap(b, c, pivot)
    }
    for r in 0..<n {
      if r != c {
        let f = a[r * n + c] / a[c * n + c]
        for k in c..<n {
          a[r * n + k] -= f * a[c * n + k]
        }
        b[r] -= f * b[c]
      }
    }
  }
  [
    for i in 0..<n => b[i] / a[i * n + i]
  ]
}

///|
priv struct Homography {
  coefficients : FixedArray[Double]
}

///|
/// 4点fromを4点toに写す射影変換。点は x, y を交互に並べる
fn Homography::Homography(
  from~ : FixedArray[Double],
  to~ : FixedArray[Double],
) -> Homography raise Unsolvable {
  let a : FixedArray[Double] = FixedArray::make(64, 0)
  for i in 0..<4 {
    let x = from[i * 2]
    let y = from[i * 2 + 1]
    for k in 0..<2 {
      let row = i * 2 + k
      a[row * 8 + k * 3] = x
      a[row * 8 + k * 3 + 1] = y
      a[row * 8 + k * 3 + 2] = 1
      a[row * 8 + 6] = -to[row] * x
      a[row * 8 + 7] = -to[row] * y
    }
  }
  { coefficients: solve(a, [ for i in 0..<8 => to[i] ]), }
}

///|
fn Homography::apply(
  self : Homography,
  x : Double,
  y : Double,
) -> (Double, Double) {
  let h = self.coefficients
  let d = h[6] * x + h[7] * y + 1
  ((h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d)
}

///|
/// 四隅の上辺の長さから求めた、1ドットの大きさ (ピクセル)
fn dot_size(corners : FixedArray[Double]) -> Double {
  @math.hypot(corners[2] - corners[0], corners[3] - corners[1]) /
  (X1 - X0).to_double()
}
