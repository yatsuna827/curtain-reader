///|
test "homography maps the four corners and inverts" {
  let photo : FixedArray[Double] = [100, 50, 620, 80, 600, 470, 90, 440]
  let to_photo = Homography(from=anchors, to=photo)
  let to_game = Homography(from=photo, to=anchors)
  fn close(a : Double, b : Double) {
    (a - b).abs() < 1.0e-6
  }

  for i in 0..<4 {
    let (x, y) = to_photo.apply(anchors[i * 2], anchors[i * 2 + 1])
    assert_true(close(x, photo[i * 2]) && close(y, photo[i * 2 + 1]))
  }
  let (px, py) = to_photo.apply(40.5, 50.25)
  let (x, y) = to_game.apply(px, py)
  assert_true(close(x, 40.5) && close(y, 50.25))
}

///|
test "homography rejects degenerate corners" {
  let line : FixedArray[Double] = [0, 0, 1, 1, 2, 2, 3, 3]
  let rejected = try Homography(from=line, to=anchors) catch {
    Unsolvable => true
  } noraise {
    _ => false
  }
  assert_true(rejected)
}

///|
test "climb finds a maximum" {
  let values : FixedArray[Double] = [0, 0]
  let score = climb(values, steps=[1, 1], halvings=10, v => {
    -(v[0] - 3.25).abs() - (v[1] + 1.5).abs()
  })
  assert_true(score > -0.01)
}

///|
test "window picture is well formed" {
  for row in base_rows {
    assert_eq(row.length(), BASE_WIDTH)
  }
  for color in base_colors {
    assert_true(color >= 0 && color < palette.length())
  }
  inspect(base_color(14, 30), content="0")
}

///|
test "curtains mirror each other" {
  inspect(column_to_x(side=0, 0), content="32")
  inspect(column_to_x(side=1, 0), content="63")
  inspect(refs.length(), content="1748")
}
