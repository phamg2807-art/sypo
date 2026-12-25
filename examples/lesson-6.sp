app "Exam"
remember score = 3
screen {
	show "Score: {score}"
	if score >= 5 {
		show "You passed"
	} else {
		show "Try again"
	}
	button "Add a point" {
		score = score + 1
	}
}
