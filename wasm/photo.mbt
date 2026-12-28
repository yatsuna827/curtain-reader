///|
/// 入力画像。1ピクセルを 0xRRGGBB で持つ
priv struct Photo {
  width : Int32
  height : Int32
  pixels : FixedArray[Int32]
}

///|
/// 範囲外は黒とみなす
fn Photo::at(self : Photo, x : Int32, y : Int32) -> Int32 {
  if x >= 0 && y >= 0 && x < self.width && y < self.height {
    self.pixels[y * self.width + x]
  } else {
    0
  }
}

///|
fn red(rgb : Int32) -> Double {
  ((rgb >> 16) & 255).to_double()
}

///|
fn green(rgb : Int32) -> Double {
  ((rgb >> 8) & 255).to_double()
}

///|
fn blue(rgb : Int32) -> Double {
  (rgb & 255).to_double()
}

///|
fn luma_of(rgb : Int32) -> Double {
  luma(red(rgb), green(rgb), blue(rgb))
}

///|
/// 矩形の平均輝度を一定時間で求めるための累積和
priv struct BoxAverager {
  width : Int32
  height : Int32
  sum : FixedArray[Double]
}

///|
fn BoxAverager::BoxAverager(photo : Photo) -> BoxAverager {
  let { width, height, pixels, } = photo
  let stride = width + 1
  let sum = FixedArray::make(stride * (height + 1), 0.0)
  for y in 0..<height {
    for x in 0..<width; row = 0.0 {
      let row = row + luma_of(pixels[y * width + x])
      sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1] + row
      continue row
    }
  }
  { width, height, sum, }
}

///|
fn round(x : Double) -> Int32 {
  (x + 0.5).floor().to_int()
}

///|
/// (cx, cy) を中心とする一辺sizeの正方形の平均輝度。範囲外は端の色とみなす
fn BoxAverager::average(
  self : BoxAverager,
  cx : Double,
  cy : Double,
  size : Double,
) -> Double {
  let { width, height, sum, } = self
  let half = size / 2
  let left = round(cx - half).clamp(min=0, max=width - 1)
  let top = round(cy - half).clamp(min=0, max=height - 1)
  let right = round(cx + half).clamp(min=left + 1, max=width)
  let bottom = round(cy + half).clamp(min=top + 1, max=height)
  let stride = width + 1
  (
    sum[bottom * stride + right] -
    sum[top * stride + right] -
    sum[bottom * stride + left] +
    sum[top * stride + left]
  ) /
  ((right - left) * (bottom - top)).to_double()
}
