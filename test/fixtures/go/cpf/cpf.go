package cpf

import (
	"errors"
	"time"
)

// IsValid reports whether cpf is valid.
func IsValid(cpf string) bool { return len(cpf) == 11 }

// Format formats a CPF.
func Format(cpf string) (string, error) {
	if len(cpf) != 11 {
		return "", errors.New("invalid")
	}
	return cpf, nil
}

// Validate is the old name.
//
// Deprecated: use IsValid.
func Validate(cpf string) bool { return IsValid(cpf) }

func Join(sep string, parts ...string) string { return sep }

func Lookup(code int) (*string, bool) { return nil, false }

// DueOptions are the options of Due.
type DueOptions struct {
	UF   string
	Days int
	Skip map[string]bool
}

// DueInfo is what Due returns.
type DueInfo struct {
	Date  time.Time
	UF    string
	Skips int
	Note  *string
}

func Due(from time.Time, opts ...DueOptions) *DueInfo {
	if len(opts) == 0 {
		return &DueInfo{Date: from}
	}
	o := opts[0]
	return &DueInfo{Date: from.AddDate(0, 0, o.Days), UF: o.UF, Skips: len(o.Skip)}
}

func private() {}

type T struct{}

func (T) Method() {}
