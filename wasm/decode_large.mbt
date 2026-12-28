///|
/// 1ドットの透明度 (0=黒 1=透明)。valueが左右のカーテンを合わせた判定、leftとrightがそれぞれの値
priv struct Reading {
  value : Double
  left : Double
  right : Double
}

///|
/// ゲーム画面の1ドットの色
fn sample(
  photo : Photo,
  map : Homography,
  x : Int32,
  y : Int32,
) -> (Double, Double, Double) {
  let n = 8
  let size = n.to_double()
  let count = size * size
  // にじみを避けて中央60%を平均する
  for i in 0..<(n * n); r = 0.0, g = 0.0, b = 0.0 {
    let (px, py) = map.apply(
      x.to_double() + 0.2 + 0.6 * ((i % n).to_double() + 0.5) / size,
      y.to_double() + 0.2 + 0.6 * ((i / n).to_double() + 0.5) / size,
    )
    let rgb = photo.at(px.floor().to_int(), py.floor().to_int())
    continue r + red(rgb), g + green(rgb), b + blue(rgb)
  } nobreak {
    (r / count, g / count, b / count)
  }
}

///|
/// 1ドットが十分大きく写った写真用。結果は行ごとに左カーテン基準の列の順で並べる
fn decode_large(
  photo : Photo,
  corners : FixedArray[Double],
) -> Array[Reading] raise Unsolvable {
  let map = Homography(from=anchors, to=corners)
  // ゲームの色 → 写真の色 を一次式で近似する (チャンネルごとに最小二乗)
  let ata = FixedArray::make(16, 0.0)
  let atb : FixedArray[FixedArray[Double]] = [
    for _ in 0..<3 => FixedArray::make(4, 0)
  ]
  for (x, y) in refs {
    let (r, g, b) = palette[base_color(x, y)]
    let v : FixedArray[Double] = [r, g, b, 1]
    let (sr, sg, sb) = sample(photo, map, x, y)
    for i in 0..<4 {
      for j in 0..<4 {
        ata[i * 4 + j] += v[i] * v[j]
      }
      atb[0][i] += v[i] * sr
      atb[1][i] += v[i] * sg
      atb[2][i] += v[i] * sb
    }
  }
  let kr = solve(ata.copy(), atb[0])
  let kg = solve(ata.copy(), atb[1])
  let kb = solve(ata, atb[2])
  fn clearness(x : Int32, y : Int32) -> Double {
    let (r, g, b) = palette[base_color(x, y)]
    let (sr, sg, sb) = sample(photo, map, x, y)
    // k[3] が黒の写り方なので、黒からの差で比べる
    for (k, seen) in [(kr, sr), (kg, sg), (kb, sb)]; num = 0.0, den = 0.0 {
      let expected = k[0] * r + k[1] * g + k[2] * b
      continue num + (seen - k[3]) * expected, den + expected * expected
    } nobreak {
      num / den
    }
  }

  [
    for i in 0..<(ROWS * COLUMNS) => {
      let y = TOP + i / COLUMNS
      let left = clearness(column_to_x(side=0, i % COLUMNS), y)
      let right = clearness(column_to_x(side=1, i % COLUMNS), y)
      // 画面の傷やほこりの反射は明るく写るだけなので、暗く写っている側を信じる
      { value: left.min(right), left, right, }
    }
  ]
}
