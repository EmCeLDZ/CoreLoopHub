# CoreLoop Project Hub

Centralny hub organizacyjny i portal społecznościowy inicjatywy gamedevowej **CoreLoop Project**.
Stworzony pod pracę po godzinach i w weekendy w Unreal Engine — małe gry, atomowe zadania 2–4h, Pull System, logika Anti-Blocker (48–72h) oraz zero korpo-Scruma.

---

## Funkcjonalności

- **Landing Page (`/`):** manifest zasad CoreLoop Project (niezależny od silnika), pasek statystyk na żywo, schemat Workflow v1.0 oraz podgląd 3 startowych koncepcji Cyklu #1.
- **Centrum Operacyjne (`/centrum`):** codzienny pulpit pracy — Twoje zadania W TOKU, szybki pull dopasowanych zadań 2–4h, **Mapa Mentorstwa** (kto do kogo jest przypisany + oczekujący na parę) oraz macierz **Kto co teraz robi**.
- **Centralny Magazyn Assetów (`/assety`):** hierarchia 6 katalogów per projekt (`01_Concept_2D_UI` .. `06_Buildy_Playtesty`), wersjonowanie, statusy (`WIP` → `Do przeglądu` → `Zatwierdzone`), dodawanie linków oraz bezpieczny serwerowy upload na **1 TB Google Drive**.
- **Kreator i Karta Postaci RPG (`/postac`):** logowanie Google, wybór klasy głównej i pobocznych (w tym UE5, Unity, Godot), 6 statystyk RPG na wykresie radarowym (`recharts`), drzewko skilli, dostępność godzinowa i tryb Mentora / Wdrożenia.
- **Katalog Ekipy (`/ekipa`):** Pasek Balansu Ekipy z zaznaczeniem luk w rolach, zaawansowane filtrowanie oraz modalne Karty Postaci (widoczne dla zalogowanych członków).
- **Tablica Projektów (`/projekty`) i Strona Projektu (`/projekty/[slug]`):** 3 projekty startowe (*Schron / Brama*, *Ostatnia Wieża*, *Strefa 0*), zapisywanie się rolą, wizualizacja 30-sekundowego Core Loopu, Team Slots, Tablica Atomowych Zadań (`DO WZIĘCIA`, `W TOKU`, `GOTOWE`) z alertami Anti-Blocker 48h/72h, handoffem przy zwalnianiu i akcją `Force Unlock` dla admina.
- **Centralny Hub (`/hub`):** ankiety w czasie rzeczywistym, wydarzenia z RSVP, przypięte ogłoszenia oraz sekcja Ewolucji Workflow (v1.0 → v2.0).
- **Panel Admina (`/admin`):** zarządzanie rolami (`member` / `pm` / `admin`), lista zadań zagrożonych blokadą oraz seedowanie danych startowych.

---

## Integracja 1 TB Google Drive dla Magazynu Assetów (`/assety`)

Bezpośredni upload plików z aplikacji działa po stronie serwera (`/api/drive/upload`) i używa zakresu OAuth `https://www.googleapis.com/auth/drive.file`, dzięki czemu aplikacja ma dostęp **wyłącznie** do plików, które sama utworzy wewnątrz wskazanego folderu `GOOGLE_DRIVE_ROOT_FOLDER_ID`.

1. Na Dysku Google (`michal.cias92@gmail.com`) utwórz folder główny np. `CoreLoop_Assets` i skopiuj jego ID z paska adresu (ciąg po `/folders/`).
2. W Google Cloud Console włącz **Google Drive API**.
3. Utwórz **OAuth 2.0 Client ID (Web application)** i wygeneruj `refresh_token` ze scope `https://www.googleapis.com/auth/drive.file`.
4. Dodaj 4 zmienne jako **Secrets** w Firebase App Hosting (lub w `.env.local` lokalnie — nigdy nie commituj ich do repozytorium!):
   ```env
   GOOGLE_DRIVE_CLIENT_ID=...
   GOOGLE_DRIVE_CLIENT_SECRET=...
   GOOGLE_DRIVE_REFRESH_TOKEN=...
   GOOGLE_DRIVE_ROOT_FOLDER_ID=...
   ```
   *(Zabezpieczenia: weryfikacja tokenu Firebase Auth, allowlista bezpiecznych rozszerzeń gamedevowych bez `.exe`/skryptów, direct resumable upload do 5 GB z dziennym limitem bezpieczeństwa 30 plików / 10 GB na użytkownika.)*

---

## Opcjonalne powiadomienia na Discorda (`DISCORD_WEBHOOK_URL`)

Aby Hub automatycznie wysyłał krótkie karty o nowych assetach, ukończonych zadaniach, handoffach, ankietach i ogłoszeniach:
1. Na wybranym kanale Discorda utwórz Webhook (*Edytuj kanał → Integracje → Webhooki → Nowy webhook*).
2. Dodaj jego adres jako zmienną serwerową `DISCORD_WEBHOOK_URL` (lokalnie w `.env.local` lub w Firebase App Hosting Environment/Secrets).
3. Gdy zmienna nie jest ustawiona, endpoint `/api/notify/discord` działa bezbłędnie jako no-op.

---

## Uruchomienie lokalne

1. Zainstaluj zależności:
   ```bash
   npm install
   ```
2. Uruchom serwer deweloperski:
   ```bash
   npm run dev
   ```
3. Otwórz [http://localhost:3000](http://localhost:3000).

> **Tryb Podglądu Demo (Read-Only):** jeśli nie utworzysz pliku `.env.local`, aplikacja automatycznie uruchomi się w trybie podglądu z pełnymi danymi startowymi (`src/lib/seedData.ts`) oraz banerem z instrukcją konfiguracji Firebase.

---

## Konfiguracja Firebase (Google Auth + Cloud Firestore)

1. Wejdź do [Firebase Console](https://console.firebase.google.com/) i utwórz nowy projekt.
2. W sekcji **Authentication → Sign-in method** włącz dostawcę **Google** (dodaj `localhost` oraz swoją domenę produkcyjną do *Authorized domains*).
3. W sekcji **Firestore Database** utwórz bazę w trybie produkcyjnym.
4. Skopiuj zawartość pliku `firestore.rules` z tego repozytorium do zakładki **Firestore Database → Rules** i opublikuj reguły.
5. W ustawieniach projektu Firebase dodaj aplikację Web (`</>`), skopiuj konfigurację SDK i zapisz ją jako `.env.local` na podstawie `.env.local.example`:

   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   NEXT_PUBLIC_ADMIN_EMAILS=twoj.email@gmail.com
   ```

---

## Przypisanie pierwszego konta Administratora i Seedowanie danych

1. Wpisz swój adres email Google w zmiennej `NEXT_PUBLIC_ADMIN_EMAILS` w pliku `.env.local` (odblokowuje dostęp do widoku `/admin` w interfejsie).
2. Zrestartuj `npm run dev` i kliknij **Zaloguj przez Google**.
3. Przy pierwszym logowaniu dokument `users/{uid}` zostanie utworzony automatycznie z rolą `appRole: "member"` (zgodnie z zasadą najmniejszych uprawnień w `firestore.rules`, klient nie może sam sobie nadać roli admina).
4. Aby reguły bezpieczeństwa `firestore.rules` zezwalały na operacje administracyjne (tworzenie projektów, przypinanie ogłoszeń, `Force Unlock`, seedowanie), otwórz **Firebase Console → Firestore Database → `users/{twoj_uid}`** i zmień pole `appRole` z `"member"` na `"admin"`.
5. Wejdź na `/admin` i kliknij **Zaseeduj puste**, aby zapisać do Firestore 3 projekty startowe, przykładowe zadania, ankiety, wydarzenia, ogłoszenia i retrospektywy.

---

## Weryfikacja produkcyjna

```bash
npm run lint
npm run build
```
