// JavaScriptから呼ぶ関数。allocate → set_pixel を全ピクセル分 → extract の順に呼び、結果を1つずつ取り出す。

///|
/// 1ドットがこのピクセル数より小さければ、ぼけを考慮して読み取る
const SMALL_DOT : Double = 5

///|
const MIN_CORRELATION : Double = 0.85

///|
const AMBIGUOUS : Double = 0.2

///|
priv struct State {
  mut photo : Photo
  mut location : Location
  mut to_photo : Homography?
  mut readings : Array[Reading]
}

///|
fn State::State() -> State {
  {
    photo: { width: 0, height: 0, pixels: [], },
    location: { corners: anchors, score: 0, },
    to_photo: None,
    readings: [],
  }
}

///|
let state : State = State()

///|
#export_name("allocate")
pub fn allocate(width : Int32, height : Int32) -> Unit {
  state.photo = { width, height, pixels: FixedArray::make(width * height, 0), }
  state.location = { corners: anchors, score: 0, }
  state.to_photo = None
  state.readings = []
}

///|
/// rgbは0xRRGGBB
#export_name("set_pixel")
pub fn set_pixel(index : Int32, rgb : Int32) -> Unit {
  state.photo.pixels[index] = rgb
}

///|
/// ノイズを読み取る。窓が見つからなければfalse
#export_name("extract")
pub fn extract() -> Bool {
  let photo = state.photo
  guard photo.width > 0 && photo.height > 0 && locate(photo) is Some(found) else {
    return false
  }
  state.location = found
  // 相関がNaNの場合もここで弾く
  guard found.score >= MIN_CORRELATION else { return false }
  try {
    let (location, readings) = if dot_size(found.corners) < SMALL_DOT {
      decode_blurred(photo, found)
    } else {
      (found, decode_large(photo, found.corners))
    }
    state.to_photo = Some(Homography(from=anchors, to=location.corners))
    state.location = location
    state.readings = readings
    true
  } catch {
    Unsolvable => false
  }
}

///|
#export_name("score")
pub fn score() -> Double {
  state.location.score
}

///|
/// ノイズの黒いドットか。columnは左カーテン基準
#export_name("is_noise")
pub fn is_noise(row : Int32, column : Int32) -> Bool {
  !(state.readings[row * COLUMNS + column].value >= 0.5)
}

///|
/// 判定に自信がないドットか。値が求まらない(NaN)場合や、左右で判定が食い違う場合も含む
#export_name("is_uncertain")
pub fn is_uncertain(row : Int32, column : Int32) -> Bool {
  let { value, left, right, } = state.readings[row * COLUMNS + column]
  !((value - 0.5).abs() >= AMBIGUOUS) || (left < 0.5) != (right < 0.5)
}

///|
/// ゲーム画面の座標(x, y)に写っている色。窓を正面から見た形に補正して表示するのに使う
#export_name("crop_pixel")
pub fn crop_pixel(x : Double, y : Double) -> Int32 {
  guard state.to_photo is Some(map) else { return 0 }
  let (px, py) = map.apply(x, y)
  state.photo.at(px.floor().to_int(), py.floor().to_int())
}
