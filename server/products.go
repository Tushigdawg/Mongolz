// Список товаров в формате JSON: GET /api/products
package main

import (
	"encoding/json"
	"net/http"
)

type Product struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	Category    string `json:"category"`
	Price       int    `json:"price"`
	IsAvailable bool   `json:"isAvailable"`
}

var products = []Product{
	{1, "Шахматный набор ручной работы «Степь», в тканой скрутке", "culture", 6900, true},
	{2, "Шкатулка с серебряной отделкой и всадником на крышке", "silver", 38900, true},
	{3, "Морин хуур — монгольская «конская скрипка» с резной головой коня", "culture", 54900, true},
	{4, "Гутулы — традиционные монгольские сапоги с узором и бирюзовой отделкой", "accessories", 18900, true},
	{5, "Кожаный пояс с двумя латунными пряжками и цветными вставками", "accessories", 9900, true},
	{6, "Серьги «Улзий» — бесконечный узел, серебро с фианитами", "silver", 24900, true},
	{7, "Рубашка в монгольском стиле с золотой вышивкой на манжетах", "clothing", 8900, true},
	{8, "Женский дээл из синего жаккарда с меховой отделкой", "clothing", 46900, true},
	{9, "Мужской дээл тёмно-синий с узорным поясом", "clothing", 32900, true},
	{10, "Шапка-малгай с мехом и бирюзовой парчой", "accessories", 12900, true},
}

func productsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	json.NewEncoder(w).Encode(products)
}
