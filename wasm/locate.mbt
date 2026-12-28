///|
/// 探索する傾きの上限 (度)
const MAX_TILT : Int32 = 9

///|
/// 見つかった窓の位置。cornersはanchorsの各点の画像上の位置
priv struct Location {
  corners : FixedArray[Double]
  score : Double
}

///|
/// 粗い探索で見つけた候補。(x, y) は位置合わせに使う範囲の左上、dotは1ドットの大きさ、tiltは傾き (ラジアン)
priv struct Candidate {
  x : Double
  y : Double
  dot : Double
  tilt : Double
  score : Double
}

///|
/// 2x2ドットを1マスとする粗いテンプレート。カーテンにかかるマスは除く
priv struct Template {
  width : Int32
  height : Int32
  cells : Array[(Int32, Int32)]
  luma : FixedArray[Double]
}

///|
fn Template::Template() -> Template {
  let width = (X1 - X0) / 2
  let height = (Y1 - Y0) / 2
  let cells : Array[(Int32, Int32)] = []
  // 先頭4分の1だけでもテンプレート全体に散らばるように、1つ飛ばしで4回に分けて並べる
  for phase in 0..<4 {
    for j in 0..<height {
      for i in 0..<width {
        if i % 2 + j % 2 * 2 == phase &&
          !dots_in(i, j).any(dot => in_curtain(dot.0, dot.1)) {
          cells.push((i, j))
        }
      }
    }
  }
  let luma : FixedArray[Double] = [
    for (i, j) in cells => {
      dots_in(i, j).fold(init=0.0, (sum, dot) => {
        sum + palette_luma[base_color(dot.0, dot.1)] / 4
      })
    }
  ]
  { width, height, cells, luma, }
}

///|
fn dots_in(i : Int32, j : Int32) -> FixedArray[(Int32, Int32)] {
  let x = X0 + i * 2
  let y = Y0 + j * 2
  [(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)]
}

///|
/// テンプレートの先頭n個のマスと、格子のoriginから始まる部分との相関
fn grid_correlation(
  grid : FixedArray[Double],
  origin~ : Int32,
  offsets~ : FixedArray[Int32],
  template~ : FixedArray[Double],
  n : Int32,
) -> Double {
  // 総当たりで何百万回も呼ぶので、correlateを使わずに配列を直接読む
  for i in 0..<n; a = 0.0, b = 0.0, aa = 0.0, bb = 0.0, ab = 0.0 {
    let p = grid[origin + offsets[i]]
    let q = template[i]
    continue a + p, b + q, aa + p * p, bb + q * q, ab + p * q
  } nobreak {
    correlation_of(n, a, b, aa, bb, ab)
  }
}

///|
fn search(photo : Photo, box : BoxAverager) -> Array[Candidate] {
  let template = Template()
  let { width: tw, height: th, .. } = template
  let count = template.cells.length()
  let w = photo.width.to_double()
  let h = photo.height.to_double()
  let candidates : Array[Candidate] = []
  let max_dot = (w / (X1 - X0).to_double()).min(h / (Y1 - Y0).to_double())
  let min_dot = (w.max(h) / 480).max(1)
  for dot = min_dot; dot <= max_dot * 1.05; dot = dot * 1.06 {
    for step in -(MAX_TILT / 3)..<=(MAX_TILT / 3) {
      let tilt = (step * 3).to_double() * @math.PI / 180
      let cos = @math.cos(tilt)
      let sin = @math.sin(tilt)
      let cell = dot * 2
      // 傾けた格子が画像全体を覆うように、画像の中心から対角線の半分まで広げる
      let half = (@math.hypot(w, h) / 2 / cell).ceil().to_int()
      let n = half * 2
      let grid = FixedArray::make(n * n, 0.0)
      for j in 0..<n {
        for i in 0..<n {
          let gx = ((i - half).to_double() + 0.5) * cell
          let gy = ((j - half).to_double() + 0.5) * cell
          grid[j * n + i] = box.average(
            w / 2 + gx * cos - gy * sin,
            h / 2 + gx * sin + gy * cos,
            cell,
          )
        }
      }
      let offsets : FixedArray[Int32] = [
        for (i, j) in template.cells => j * n + i
      ]
      let right_x = tw.to_double() * cell * cos
      let right_y = tw.to_double() * cell * sin
      let down_x = -th.to_double() * cell * sin
      let down_y = th.to_double() * cell * cos
      let margin = 3.0 * dot
      fn inside(x : Double, y : Double) {
        x >= -margin && y >= -margin && x <= w + margin && y <= h + margin
      }

      for j in 0..<=(n - th) {
        for i in 0..<=(n - tw) {
          let gx = (i - half).to_double() * cell
          let gy = (j - half).to_double() * cell
          let x = w / 2 + gx * cos - gy * sin
          let y = h / 2 + gx * sin + gy * cos
          if !(inside(x, y) &&
            inside(x + right_x, y + right_y) &&
            inside(x + down_x, y + down_y) &&
            inside(x + right_x + down_x, y + right_y + down_y)) {
            continue
          }
          // 4分の1のマスで見込みを調べてから、全マスで計算する
          let origin = j * n + i
          let correlation = n => {
            grid_correlation(grid, origin~, offsets~, template=template.luma, n)
          }
          if correlation(count / 4) < 0.35 {
            continue
          }
          let score = correlation(count)
          if score > 0.5 {
            candidates.push({ x, y, dot, tilt, score, })
          }
        }
      }
    }
  }
  candidates.sort_by((a, b) => b.score.compare(a.score))
  candidates
}

///|
fn Candidate::is_near(self : Candidate, other : Candidate) -> Bool {
  @math.hypot(self.x - other.x, self.y - other.y) < 2 * other.dot &&
  @math.ln(self.dot / other.dot).abs() < 0.03 &&
  (self.tilt - other.tilt).abs() < 0.03
}

///|
/// params = [x, y, 横のドットの大きさ, 縦のドットの大きさ, 傾き] から四隅を求める
fn params_to_corners(params : FixedArray[Double]) -> FixedArray[Double] {
  let cos = @math.cos(params[4])
  let sin = @math.sin(params[4])
  let corners = FixedArray::make(8, 0.0)
  for i in 0..<4 {
    let dx = (anchors[i * 2] - X0.to_double()) * params[2]
    let dy = (anchors[i * 2 + 1] - Y0.to_double()) * params[3]
    corners[i * 2] = params[0] + dx * cos - dy * sin
    corners[i * 2 + 1] = params[1] + dx * sin + dy * cos
  }
  corners
}

///|
fn alignment(
  box : BoxAverager,
  corners : FixedArray[Double],
  dot : Double,
) -> Double {
  let map = Homography(from=anchors, to=corners) catch {
    Unsolvable => return -1
  }
  correlate(refs.length(), i => {
    let (x, y) = refs[i]
    let (px, py) = map.apply(x.to_double() + 0.5, y.to_double() + 0.5)
    (box.average(px, py, dot * 0.7), palette_luma[base_color(x, y)])
  })
}

///|
/// 画像の中から窓を探す。最も一致する場所を返すので、窓かどうかはscoreで判断する
fn locate(photo : Photo) -> Location? {
  let box = BoxAverager(photo)
  // 同じ場所の候補ばかりにならないように間引く
  let picked : Array[Candidate] = []
  for candidate in search(photo, box) {
    if picked.length() >= 24 {
      break
    }
    if !picked.any(p => p.is_near(candidate)) {
      picked.push(candidate)
    }
  }
  let refined = picked.map(c => {
    // ゲームキューブの映像のように縦横比が崩れていることがあるので、大きさは縦横で分ける
    let params : FixedArray[Double] = [c.x, c.y, c.dot, c.dot, c.tilt]
    let steps : FixedArray[Double] = [
      c.dot,
      c.dot,
      c.dot * 0.04,
      c.dot * 0.04,
      0.02,
    ]
    let score = climb(params, steps~, halvings=5, p => {
      alignment(box, params_to_corners(p), p[2])
    })
    (params, score)
  })
  refined.sort_by((a, b) => b.1.compare(a.1))
  // 上位の候補で四隅を別々に動かし、遠近による歪みまで合わせる
  for (params, _) in refined[:3]; best = None {
    let dot = params[2]
    let corners = params_to_corners(params)
    let score = climb(corners, steps=FixedArray::make(8, dot), halvings=6, c => {
      alignment(box, c, dot)
    })
    continue match best {
        Some({ score: s, .. }) if s >= score => best
        _ => Some({ corners, score, })
      }
  } nobreak {
    best
  }
}
