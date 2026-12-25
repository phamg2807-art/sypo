app "Counter"
remember count = 0
screen {
	show "Taps so far: {count}"
	button "Tap here" {
		count = count + 1
	}
}
