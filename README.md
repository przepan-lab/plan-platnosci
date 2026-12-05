# Plan płatności

Prosta aplikacja do planowania płatności i przeglądania historii. Kod pochodzi z opublikowanej wersji 18 w ChatGPT Sites.

**[Otwórz Plan płatności](https://przepan-lab.github.io/plan-platnosci/)**

## Uruchomienie lokalne

W katalogu repozytorium uruchom poniższe polecenie. Wystarczy Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
```

Otwórz [http://127.0.0.1:8765/](http://127.0.0.1:8765/). Aplikacja zapisuje plan i historię w przeglądarce dla danego adresu. Do przenoszenia danych służą przyciski **Zapisz kopię** i **Wczytaj kopię**. Kopie JSON i eksporty CSV przechowuj poza repozytorium.

## Publikacja

W ustawieniach GitHub Pages wybierz **Deploy from a branch**, gałąź **main** i katalog **/docs**. Po włączeniu Pages każda zmiana aplikacji zapisana w `main` automatycznie aktualizuje stronę.

## Instalacja na Androidzie

Otwórz stronę GitHub Pages w przeglądarce, w której używasz planu. W menu wybierz **Dodaj do ekranu głównego** lub **Zainstaluj aplikację** i potwierdź instalację. Po pierwszym pełnym załadowaniu online aplikacja może działać także offline.
