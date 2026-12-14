// Проверка заявки на сервере: POST /api/request
package main

import (
	"net/http"
	"net/mail"
	"strings"
	"unicode/utf8"
)

func requestHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Нужен метод POST", http.StatusMethodNotAllowed)
		return
	}
	name := strings.TrimSpace(r.FormValue("name"))
	_, err := mail.ParseAddress(r.FormValue("email"))
	if utf8.RuneCountInString(name) < 2 || err != nil || len(r.FormValue("phone")) < 10 {
		http.Error(w, "Проверьте поля формы", http.StatusBadRequest)
		return
	}
	w.Write([]byte("Заявка принята сервером."))
}
