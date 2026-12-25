app "About me"
remember age = 17 // Sypo works out: Number
remember name: Text = "Linh" // You say: Text
screen {
	show "{name} is {age}"
	button "Birthday" {
		age = age + 1 // Try changing this to: age = "seventeen"
	}
}
