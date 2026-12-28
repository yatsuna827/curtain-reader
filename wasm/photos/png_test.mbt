///|
priv struct Png {
  width : Int32
  height : Int32
  data : FixedArray[Byte]
}

///|
/// 8bit RGB、インターレースなしのPNGだけを読む。テスト用の画像はすべてこの形式
fn Png::decode(file : Bytes) -> Png raise {
  fn be32(at : Int32) {
    (file[at].to_int() << 24) |
    (file[at + 1].to_int() << 16) |
    (file[at + 2].to_int() << 8) |
    file[at + 3].to_int()
  }

  // 8バイトの署名に続けて、長さ(4) 種類(4) 中身 CRC(4) のチャンクが並ぶ。先頭は必ずIHDR
  let width = be32(16)
  let height = be32(20)
  guard file[24:29] == b"\x08\x02\x00\x00\x00" else {
    fail("8bit RGBのPNGではありません")
  }
  let compressed = @buffer.Buffer()
  for at = 8; at < file.length(); {
    let length = be32(at)
    if file[at + 4:at + 8] == b"IDAT" {
      compressed.write_bytesview(file[at + 8:at + 8 + length])
    }
    continue at + 12 + length
  }
  let raw = @zlib.decompress(compressed.contents())
  let stride = width * 3
  let data : FixedArray[Byte] = FixedArray::make(stride * height, 0)
  for y in 0..<height {
    let start = y * (stride + 1)
    let filter = raw[start]
    for i in 0..<stride {
      let left = if i >= 3 { data[y * stride + i - 3].to_int() } else { 0 }
      let up = if y > 0 { data[(y - 1) * stride + i].to_int() } else { 0 }
      let corner = if i >= 3 && y > 0 {
        data[(y - 1) * stride + i - 3].to_int()
      } else {
        0
      }
      let predicted = match filter {
        0 => 0
        1 => left
        2 => up
        3 => (left + up) / 2
        4 => paeth(left, up, corner)
        _ => fail("不正なフィルタです")
      }
      data[y * stride + i] = (raw[start + 1 + i].to_int() + predicted).to_byte()
    }
  }
  { width, height, data, }
}

///|
fn paeth(left : Int32, up : Int32, corner : Int32) -> Int32 {
  let estimate = left + up - corner
  let by_left = (estimate - left).abs()
  let by_up = (estimate - up).abs()
  let by_corner = (estimate - corner).abs()
  if by_left <= by_up && by_left <= by_corner {
    left
  } else if by_up <= by_corner {
    up
  } else {
    corner
  }
}
