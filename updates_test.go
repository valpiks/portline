package main

import "testing"

func TestIsNewerVersion(t *testing.T) {
	tests := []struct {
		name    string
		latest  string
		current string
		want    bool
	}{
		{name: "patch update", latest: "1.0.1", current: "1.0.0", want: true},
		{name: "minor update", latest: "1.1.0", current: "1.0.9", want: true},
		{name: "same version", latest: "1.0.0", current: "1.0.0", want: false},
		{name: "current newer", latest: "1.0.0", current: "1.0.1", want: false},
		{name: "v prefix", latest: "v2.0.0", current: "1.9.9", want: true},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := isNewerVersion(test.latest, test.current); got != test.want {
				t.Fatalf("isNewerVersion(%q, %q) = %v, want %v", test.latest, test.current, got, test.want)
			}
		})
	}
}
