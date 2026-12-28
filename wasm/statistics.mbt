///|
fn correlate(n : Int32, pair : (Int32) -> (Double, Double)) -> Double {
  for i in 0..<n; a = 0.0, b = 0.0, aa = 0.0, bb = 0.0, ab = 0.0 {
    let (p, q) = pair(i)
    continue a + p, b + q, aa + p * p, bb + q * q, ab + p * q
  } nobreak {
    correlation_of(n, a, b, aa, bb, ab)
  }
}

///|
/// 累計から相関係数を求める。どちらかの値がほぼ一定なら0
fn correlation_of(
  n : Int32,
  a : Double,
  b : Double,
  aa : Double,
  bb : Double,
  ab : Double,
) -> Double {
  let n = n.to_double()
  let v = (n * aa - a * a) * (n * bb - b * b)
  if v > 1.0e-6 {
    (n * ab - a * b) / v.sqrt()
  } else {
    0
  }
}

///|
/// valuesを1つずつ増減して、scoreが上がる限り進める。1巡して上がらなくなるたびに増減の幅を半分にする。
/// valuesを書き換え、最後のscoreを返す
fn climb(
  values : FixedArray[Double],
  steps~ : FixedArray[Double],
  halvings~ : Int32,
  score : (FixedArray[Double]) -> Double,
) -> Double {
  let mut best = score(values)
  fn try_move(i : Int32, delta : Double) -> Bool {
    let before = values[i]
    values[i] = before + delta
    let s = score(values)
    if s > best {
      best = s
      true
    } else {
      values[i] = before
      false
    }
  }

  for _ in 0..<halvings; scale = 1.0 {
    for ;; {
      let improved = for i, step in steps; improved = false {
        let backward = try_move(i, -step * scale)
        let forward = try_move(i, step * scale)
        continue improved || backward || forward
      } nobreak {
        improved
      }
      if !improved {
        break
      }
    }
    continue scale / 2
  }
  best
}

///|
/// 標準正規分布の累積分布関数の近似 (Zelen & Severo)
fn normal_cdf(x : Double) -> Double {
  if x > 6 {
    return 1
  }
  if x < -6 {
    return 0
  }
  let t = 1.0 / (1.0 + 0.2316419 * x.abs())
  let polynomial = 0.3193815 +
    t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))
  let tail = 0.3989423 * @math.exp(-x * x / 2) * t * polynomial
  if x > 0 {
    1 - tail
  } else {
    tail
  }
}
