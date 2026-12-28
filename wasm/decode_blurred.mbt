///|
/// ぼけが及ぶ範囲 (ドット)
const REACH : Int32 = 2

///|
/// 1ピクセルに混ざりうる、1方向のドットの数
const SPAN : Int32 = 5

///|
priv struct Pixel {
  x : Double
  y : Double
  luma : Double
}

///|
/// 1方向について、あるピクセルに周囲の各ドットが混ざる割合。weights[i] が first+i 番目のドットの分
priv struct Axis {
  mut first : Int32
  weights : FixedArray[Double]
}

///|
fn Axis::Axis() -> Axis {
  { first: 0, weights: FixedArray::make(SPAN, 0), }
}

///|
fn Axis::set(self : Axis, at : Double, sigma~ : Double) -> Unit {
  self.first = at.floor().to_int() - REACH
  let start = normal_cdf((self.first.to_double() - at) / sigma)
  for i in 0..<SPAN; previous = start {
    let next = normal_cdf(((self.first + i + 1).to_double() - at) / sigma)
    self.weights[i] = next - previous
    continue next
  }
}

///|
/// ぼけの写り方
priv struct Blur {
  map : Homography
  sigma_x : Double
  sigma_y : Double
  // 何百万回も使うのでAxisは使い回す
  h : Axis
  v : Axis
}

///|
fn Blur::aim(self : Blur, pixel : Pixel) -> Unit {
  let (x, y) = self.map.apply(pixel.x, pixel.y)
  self.h.set(x, sigma=self.sigma_x)
  self.v.set(y, sigma=self.sigma_y)
}

///|
fn Blur::render(
  self : Blur,
  pixel : Pixel,
  colors : FixedArray[Double],
) -> Double {
  self.aim(pixel)
  let { h, v, .. } = self
  for k in 0..<(SPAN * SPAN); sum = 0.0 {
    let i = k % SPAN
    let j = k / SPAN
    let w = v.weights[j] * h.weights[i]
    continue if w > 1.0e-4 {
        sum + w * colors[base_color(h.first + i, v.first + j)]
      } else {
        sum
      }
  } nobreak {
    sum
  }
}

///|
fn collect_pixels(
  photo : Photo,
  corners : FixedArray[Double],
  map : Homography,
) -> (Array[Pixel], Array[Pixel]) {
  fn bounds(axis : Int32, size : Int32) -> (Int32, Int32) {
    let values = [ for i in 0..<4 => corners[i * 2 + axis] ]
    let low = values.fold(init=values[0], (a, b) => a.min(b))
    let high = values.fold(init=values[0], (a, b) => a.max(b))
    (
      low.floor().to_int().clamp(min=0, max=size),
      high.ceil().to_int().clamp(min=0, max=size),
    )
  }

  fn beside(x : Double, edge : Int32) {
    x > (edge - REACH).to_double() && x < (edge + COLUMNS + REACH).to_double()
  }

  let (min_x, max_x) = bounds(0, photo.width)
  let (min_y, max_y) = bounds(1, photo.height)
  let reference : Array[Pixel] = []
  let curtain : Array[Pixel] = []
  for py in min_y..<max_y {
    for px in min_x..<max_x {
      let x = px.to_double() + 0.5
      let y = py.to_double() + 0.5
      let (gx, gy) = map.apply(x, y)
      // 範囲の端は、外側のドットや人物の色が混ざるので使わない
      if gx < (X0 + 1).to_double() ||
        gx > (X1 - 2).to_double() ||
        gy < (Y0 + 1).to_double() ||
        gy > (Y1 - 1).to_double() {
        continue
      }
      let near_curtain = gy > (TOP - REACH).to_double() &&
        gy < (TOP + ROWS + REACH).to_double() &&
        (beside(gx, LEFT) || beside(gx, RIGHT))
      let group = if near_curtain { curtain } else { reference }
      group.push({ x, y, luma: luma_of(photo.at(px, py)), })
    }
  }
  (reference, curtain)
}

///|
/// 色番号ごとに、画像での輝度を求める
fn fit_colors(
  blur : Blur,
  pixels : Array[Pixel],
) -> FixedArray[Double] raise Unsolvable {
  let model = pixels.map(p => blur.render(p, palette_luma))
  let count = pixels.length().to_double()
  let mean_model = model.fold(init=0.0, (sum, m) => sum + m) / count
  let mean_seen = pixels.fold(init=0.0, (sum, p) => sum + p.luma) / count
  let gain = for i, p in pixels; num = 0.0, den = 0.0 {
    let d = model[i] - mean_model
    continue num + d * (p.luma - mean_seen), den + d * d
  } nobreak {
    num / den
  }
  let n = palette.length()
  // 映像では暗い色がつぶれるなど一次式から外れるので、色ごとに求め直す。
  let linear = palette_luma.map(l => mean_seen + gain * (l - mean_model))
  // カーテンの外にほとんど現れない色は決められないので、一次式の値に寄せる
  let ata : FixedArray[Double] = [
    for i in 0..<(n * n) => if i / n == i % n { 1 } else { 0 }
  ]
  let atb : FixedArray[Double] = FixedArray::make(n, 0)
  let share : FixedArray[Double] = FixedArray::make(n, 0)
  for p in pixels {
    share.fill(0)
    blur.aim(p)
    let { h, v, .. } = blur
    for j in 0..<SPAN {
      for i in 0..<SPAN {
        share[base_color(h.first + i, v.first + j)] += v.weights[j] *
          h.weights[i]
      }
    }
    let rest = for k in 0..<n; rest = p.luma {
      continue rest - share[k] * linear[k]
    } nobreak {
      rest
    }
    for r in 0..<n {
      if share[r] != 0 {
        atb[r] += share[r] * rest
        for c in 0..<n {
          ata[r * n + c] += share[r] * share[c]
        }
      }
    }
  }
  let difference = solve(ata, atb)
  [
    for k in 0..<n => linear[k] + difference[k]
  ]
}

///|
/// 1ドットが数ピクセルしかない画像用。四隅の位置も詰め直して返す
fn decode_blurred(
  photo : Photo,
  initial : Location,
) -> (Location, Array[Reading]) raise Unsolvable {
  let dot = dot_size(initial.corners)
  let rough = Homography(from=initial.corners, to=anchors)
  let (reference, curtain) = collect_pixels(photo, initial.corners, rough)
  guard !reference.is_empty() else { raise Unsolvable }
  let every = (reference.length() + 1999) / 2000
  let used = [ for i, p in reference if i % every == 0 => p ]
  let h = Axis()
  let v = Axis()
  /// paramsは四隅の8個の値に、横・縦のぼけの強さを続けたもの
  fn blur_of(params : FixedArray[Double]) -> Blur raise Unsolvable {
    let map = Homography(from=params, to=anchors)
    { map, sigma_x: params[8], sigma_y: params[9], h, v, }
  }

  let params : FixedArray[Double] = [
    for i in 0..<10 => if i < 8 { initial.corners[i] } else { 0.4 }
  ]
  let steps : FixedArray[Double] = [
    for i in 0..<10 => if i < 8 { dot / 2 } else { 0.2 }
  ]
  let score = climb(params, steps~, halvings=6, q => {
    if q[8] < 0.02 || q[9] < 0.02 || q[8] > 1.2 || q[9] > 1.2 {
      return -1
    }
    let blur = blur_of(q) catch { Unsolvable => return -1 }
    correlate(used.length(), i => {
      (blur.render(used[i], palette_luma), used[i].luma)
    })
  })
  // 隣のドットの色が混ざるので、ぼけを含めた予測画像を作り、実際の画像に最も合う模様を探す
  let blur = blur_of(params)
  let pattern = Pattern(blur, curtain, fit_colors(blur, reference))
  pattern.optimize()
  ({ corners: [ for i in 0..<8 => params[i] ], score, }, pattern.readings())
}
