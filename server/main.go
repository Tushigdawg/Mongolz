// Сервер: раздаёт сайт и два API-адреса.
package main

import (
	"log"
	"net/http"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/products", productsHandler)
	mux.HandleFunc("/api/request", requestHandler)
	// Раздаём файлы из текущей папки (запускать из папки проекта).
	mux.Handle("/", http.FileServer(http.Dir(".")))

	log.Println("Сайт: http://localhost:8080")
	log.Fatal(http.ListenAndServe("localhost:8080", mux))
}
