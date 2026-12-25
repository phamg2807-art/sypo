app "Greeting"
remember nickname: maybe Text = nothing
screen {
	if nickname has name {
		show "Hi, {name}"
	} else {
		show "Hi there"
	}
	button "Use a nickname" {
		nickname = "Bi"
	}
	button "Forget it" {
		nickname = nothing
	}
}
