# Bugs

Nächste freie ID: BUG-037

Stand: 30.11.2026. Von der KI geprüft und mit Aruns Zustimmung dokumentiert.
Die Einträge sind in Gruppen aufgeteilt, die zeigen, wann ein Bug gefixt werden soll. Innerhalb jeder Gruppe sind sie nach Schweregrad und danach nach Auswirkung und Erreichbarkeit sortiert. BUG-017 bleibt auf Aruns Wunsch als Hosting-Hinweis bestehen.

Die Backend-Routen lassen sich importieren. Am 30.11.2026 wurden die Routenfunktionen direkt aufgerufen: `rooms` startet leer, Erstellen, Beitreten mit Leerzeichen um die RoomID und `/createCards` funktionieren, ein Raum hat danach den Zähler `tenStack` und die Liste `stacks[farbe]["tenStack"]` (BUG-027). Die CORS-Freigabe wurde am 27.11. über eine ASGI-Preflight-Anfrage geprüft. BUG-027 bleibt ein Verdachtsfall. BUG-018 und BUG-022 stehen in Gruppe 5, weil sie in der Praxis nicht auslösbar sind.

## 1. Unabhängig vom Umbau, jederzeit fixbar

Login-Seite, Backend und Projektdateien. Der Umbau der Spielseite ändert daran nichts. Sortiert nach Dringlichkeit.

Zurzeit keine offenen Bugs.

## 2. Teil des fetch-Umbaus der Spielseite

Nicht einzeln fixen. Diese Bugs liegen in dem Code, der beim Umbau auf fetch neu geschrieben wird, oder im Datenmodell, das dafür sowieso festgelegt werden muss. Nach dem Umbau mit einem Bug Check prüfen, was noch übrig ist.

### BUG-029: Fehlender CARDS-Export verhindert das Laden der Spielseite

- **Schweregrad:** Kritisch
- **Aufwand:** 3 von 5
- **Typ:** Bug
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-26
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `frontend/rules.js`, Zeile 5, Import von `CARDS`
  - `frontend/main.js`, Zeile 8, Import des Regelmoduls
  - `frontend/create-stack.js`, Zeilen 1 bis 199, Modul ohne den bisherigen `CARDS`-Export
- **Was ist das Problem:** `main.js` wird nicht ausgeführt. Spielaufbau und Klickaktionen starten nicht.
- **Wieso tritt es auf:** Die lokale Kartenliste wurde aus `create-stack.js` entfernt. `rules.js` importiert sie weiterhin als benannten Export, weshalb schon das Verknüpfen der Module scheitert.
- **Wann tritt es auf:** Bei jedem Laden von `game.html`. Die betroffenen Dateien sind seit dem 27.11. unverändert; damals mit Node reproduziert: Das angeforderte Modul bietet keinen Export namens `CARDS`.
- **Wie schwierig zu fixen:** Regelprüfung und Bereitstellung der Kartendaten betreffen mehrere Module und die Umstellung auf Backend-Daten.

### BUG-025: Spielstart verwendet die entfernte Funktion und die alte Stapel-Schnittstelle

- **Schweregrad:** Kritisch
- **Aufwand:** 3 von 5
- **Typ:** Bug
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-21
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `frontend/main.js`, Zeilen 38 bis 44, 71 bis 73 und 118 bis 120, Spielaufbau und Klick-Handler
  - `frontend/create-stack.js`, Zeilen 48 bis 175, Funktion `createDOMStack(owner, roomId)`
- **Was ist das Problem:** Die Spielseite kann ihre Stapel weiterhin nicht aufbauen. Die Anbindung in `main.js` ist falsch.
- **Wieso tritt es auf:** `main.js` ruft die entfernte Funktion `createStartStack()` auf. Danach übergibt es drei Kartenarrays an `createDOMStack()`, das jetzt `owner` und `roomId` erwartet. Die Klick-Handler greifen weiter auf `playerStartStacks` zu, aber `createDOMStack()` gibt keine Stapel zurück.
- **Wann tritt es auf:** Nach Behebung des vorgelagerten Modulfehlers BUG-029 würde der Spielstart in Zeile 38 mit einem TypeError abbrechen. Der direkte Modulimport bestätigte am 27.11.: `createStartStack` ist `undefined`; die Dateien sind seither unverändert.
- **Wie schwierig zu fixen:** Mehrere Aufrufstellen und die asynchrone Datenübergabe zwischen Aufbau und Klick-Handlern sind betroffen.

### BUG-031: Handkartenbilder erhalten dieselbe DOM-ID

- **Schweregrad:** Klein
- **Aufwand:** 1 von 5
- **Typ:** Bug
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-26
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `frontend/create-stack.js`, Zeilen 60 und 144, Spielerschleife in `createDOMStack()`
- **Was ist das Problem:** Bei mehreren Spielern ist `handCardsBackgroundImage` nicht eindeutig. Ein Zugriff über diese ID kann die Bilder nicht getrennt zuordnen. Aktuell verwendet kein Spielcode diese ID zur Auswahl.
- **Wieso tritt es auf:** Die Schleife erstellt für jeden Spieler ein Bild mit demselben festen ID-Wert.
- **Wann tritt es auf:** Beim Aufbau mit mindestens zwei Spielern. Ein Test mit simulierten Backend-Daten und DOM ergab zwei Bilder mit derselben ID; der normale Spielstart ist noch blockiert.
- **Wie schwierig zu fixen:** Eine ID-Zuweisung; derzeit existieren keine davon abhängigen Zugriffe.

### BUG-027: Zehnerstapel steht doppelt im Raum (Zähler und Kartenliste)

- **Schweregrad:** Klein
- **Aufwand:** 3 von 5
- **Typ:** Bug
- **Status:** Verdacht
- **Gefunden am:** 2026-11-21
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `backend/connection/routes.py`, Zeilen 85 bis 98, Funktion `create_cards()`
  - `backend/connection/routes.py`, Zeilen 42 und 68, `join_room()` und `create_room()` (`"tenStack": {farbe: 10}`)
- **Was ist das Problem:** Nach `/createCards` führt ein Raum den Zehnerstapel zweimal: als Zähler `room["tenStack"][farbe]` und als Kartenliste `room["stacks"][farbe]["tenStack"]`. Code, der später Karten vom Zehnerstapel spielt, muss beide aktualisieren, sonst laufen sie auseinander. Der frühere Teil mit den Karten-IDs in den Beispielräumen ist erledigt, weil `rooms` jetzt leer startet.
- **Wieso tritt es auf:** Der Zähler `tenStack` stammt aus der Zeit vor `stacks` und wird von `create_room()`/`join_room()` weiterhin angelegt. `create_cards()` legt zusätzlich die Kartenliste an.
- **Wann tritt es auf:** **Dafür:** Am 30.11. per direktem Aufruf geprüft: Raum mit Blau erstellen, Pink beitreten, `/createCards` → der Raum enthält `tenStack: {"blue": 10, "pink": 10}` und in `stacks` je eine Liste mit 10 Karten. **Dagegen:** Zurzeit verändert noch kein Code den Zähler oder die Liste (`countCards()` wird von keiner Route verwendet), deshalb ist noch kein Auseinanderlaufen beobachtbar. Der Spielstart ist ausserdem blockiert (BUG-025, BUG-029).
- **Wie schwierig zu fixen:** Das Datenmodell eines Raums muss zuerst festgelegt werden. Betroffen sind drei Routen und `countCards()` in der Spiellogik.

## 3. Brauchen zuerst ein Konzept

Vor dem Fixen muss entschieden werden, wann ein Spiel startet, wer es starten darf, wie ein Spieler einen Raum verlässt und wann ein Raum endet. Die drei Bugs hängen zusammen.

### BUG-033: „Geh zurück in die Lobby“ meldet den Spieler im Backend nicht ab

- **Schweregrad:** Mittel
- **Aufwand:** 4 von 5
- **Typ:** Bug / Edge Case
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-27
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `frontend/login.js`, Zeilen 40 bis 50, Funktion `joinOtherLobby()`
  - `frontend/login.js`, Zeilen 155 bis 157, Klick-Listener von `returnToStartScreen`
  - `backend/connection/routes.py`, Zeilen 38 bis 47, Funktion `join_room()` (409 bei bereits vergebener Farbe)
- **Was ist das Problem:** Nach „Geh zurück in die Lobby“ sieht der Spieler wieder das Formular, ist im Backend aber weiterhin mit seiner Farbe im Raum eingetragen. Tritt er demselben Raum mit derselben Farbe erneut bei, bekommt er `409 „Diese Farbe ist bereits gewählt.“` (der Dialog zeigt `409: Diese Farbe ist bereits gewählt.`). Die Farbe bleibt für alle anderen blockiert, und ein erstellter Raum bleibt mit dem Spieler bestehen. Wird später `/createCards` aufgerufen, bekommt der verlassene Spieler trotzdem Stapel.
- **Wieso tritt es auf:** `joinOtherLobby()` blendet nur die Elemente um. Es gibt keine Anfrage ans Backend und keine Route, die eine Farbe wieder aus `playerColors` entfernt.
- **Wann tritt es auf:** Raum `915681` mit Blau erstellen, mit Pink beitreten, „Geh zurück in die Lobby“, erneut mit Pink beitreten → `409`; `playerColors` bleibt `["blue", "pink"]`. Am 27.11. per direktem Aufruf von `join_room()` reproduziert; die Logik ist am 30.11. unverändert.
- **Wie schwierig zu fixen:** Frontend und Backend sind betroffen, und es fehlt ein Konzept, wie ein Spieler einen Raum verlässt (inkl. was mit leeren Räumen und schon verteilten Stapeln passiert, siehe BUG-021 und BUG-026).

### BUG-026: `/createCards` mischt beliebig oft neu, später beigetretene Spieler haben keine Stapel

- **Schweregrad:** Mittel
- **Aufwand:** 4 von 5
- **Typ:** Bug / Edge Case / Security
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-21
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `backend/connection/routes.py`, Zeilen 75 bis 103, Funktion `create_cards()`
  - `backend/connection/routes.py`, Zeilen 38 bis 43, Funktion `join_room()`
- **Was ist das Problem:**
  1. Jeder Aufruf von `/createCards` mischt die Stapel **aller** Spieler im Raum neu und überschreibt die alten. Mitten im Spiel würde damit der ganze Spielstand zurückgesetzt. Jeder, der die RoomID kennt, kann das auslösen.
  2. Wer nach `/createCards` noch mit `/joinRoom` beitritt, steht in `playerColors`, hat aber keinen Eintrag in `stacks`.
- **Wieso tritt es auf:** `create_cards()` prüft nur, ob der Raum existiert, nicht ob die Karten schon verteilt wurden. `join_room()` prüft nicht, ob das Spiel schon begonnen hat.
- **Wann tritt es auf:** Raum mit Blau erstellen, Pink beitreten, `/createCards`, dann Grün beitreten → Beitritt erfolgreich, `stacks` enthält nur `blue` und `pink`. Der Aufruf liegt in `frontend/create-stack.js`, Zeilen 11 bis 26, Funktion `fetchStacks()`. Der Wartescreen startet das Spiel pro Spieler einzeln; sobald die Spielseite läuft (BUG-029, BUG-025), würde jeder Spieler beim Aufbau `/createCards` aufrufen und damit die Stapel aller anderen neu mischen.
- **Wie schwierig zu fixen:** Es fehlt ein Konzept, wann ein Spiel startet und wer es starten darf (z. B. Zustand „wartet auf Spieler“ und „läuft“). Das betrifft beide Routen und das Frontend (Wartescreen, Start-Button nur für den Ersteller).

### BUG-021: Räume werden nie gelöscht, `create_room()` kann endlos laufen

- **Schweregrad:** Mittel
- **Aufwand:** 4 von 5
- **Typ:** Security / Edge Case
- **Status:** Bestätigt
- **Gefunden am:** 2026-11-20
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `backend/connection/routes.py`, Zeilen 60 bis 68, Funktion `create_room()`
  - `backend/memory.py`, Zeile 177, `rooms`
- **Was ist das Problem:** Jeder Aufruf von `/createRoom` legt einen Raum in `memory.rooms` an, der nie wieder entfernt wird. Wer den Endpunkt oft aufruft, lässt den Speicher des Servers wachsen (Denial of Service). Sind alle 1 000 000 IDs vergeben, findet die `while`-Schleife keine freie ID mehr und läuft endlos; schon vorher wird sie immer langsamer. Mit `/createCards` wächst jeder Raum zusätzlich um 40 Karten pro Spieler. Durch die CORS-Freigabe für alle Origins (BUG-017) kann das auch eine fremde Website im Browser eines Besuchers auslösen.
- **Wieso tritt es auf:** Es gibt kein Limit, keine Begrenzung pro Client und kein Aufräumen leerer oder beendeter Räume. Die Schleife hat keine Abbruchbedingung ausser „freie ID gefunden“.
- **Wann tritt es auf:** Zurzeit nur, wenn jemand den Server gezielt mit Anfragen flutet. Läuft das Backend nur lokal, ist es kaum erreichbar; sobald es öffentlich erreichbar ist, schon.
- **Wie schwierig zu fixen:** Es fehlt bisher ein Konzept, wann ein Raum endet (Spiel vorbei, alle Spieler weg, Zeit abgelaufen). Das muss zuerst entschieden werden und betrifft später auch das Spiel selbst. Missbrauch durch viele Anfragen ist ausserdem schwer zu testen.

## 4. Vor dem Hosting

Lokal kein Problem, muss aber vor einer Veröffentlichung erledigt sein.

### BUG-017: API-Adresse und CORS vor dem Hosting anpassen, CORS gibt zurzeit jeden Origin frei

- **Schweregrad:** Kritisch (bei unveränderter Veröffentlichung; lokal funktionsfähig)
- **Aufwand:** 2 von 5
- **Typ:** Bug / Security
- **Status:** Für die lokale Entwicklung funktionsfähig; Anpassung vor dem Hosting offen
- **Gefunden am:** 2026-11-20
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `backend/connection/routes.py`, Zeilen 16 bis 23, Konfiguration der `CORSMiddleware` (`allow_origins=["*"]`)
  - `frontend/login.js`, Zeilen 88 und 124, `backendFetch("http://localhost:8000/...")` in den beiden Event-Listenern
  - `frontend/create-stack.js`, Zeile 12, `backendFetch("http://localhost:8000/createCards")` in `fetchStacks()`
- **Lokal:** Frontend unter `http://localhost:5500`, Backend auf Port 8000. Seit dem 27.11.2026 gibt die CORS-Middleware jeden Origin frei (`*`), damit funktioniert jetzt auch `127.0.0.1:5500`.
- **Was ist das Problem:**
  1. Bei einer unveränderten Veröffentlichung würden die API-Anfragen weiterhin an den Computer des jeweiligen Besuchers gehen.
  2. Mit `allow_origins=["*"]` darf jede beliebige Website im Browser eines Besuchers Anfragen an das Backend schicken und die Antworten lesen, z. B. Räume anlegen oder mit einer bekannten RoomID `/createCards` auslösen (siehe BUG-026). Der Kommentar in Zeile 17 vermerkt zwar die nötige Anpassung, die Freigabe ist aber breiter als für die lokale Entwicklung nötig.
     Der Eintrag bleibt auf ausdrücklichen Wunsch von Arun als Erinnerung für das Hosting bestehen.
- **Wieso tritt es auf:**
  1. `localhost` bezeichnet im Browser den Computer des Besuchers, nicht den Server, auf dem die Website gehostet wird.
  2. Der Wert `*` erlaubt jedem Origin den Zugriff. Am 27.11. per ASGI-Preflight geprüft: `http://localhost:5500`, `http://127.0.0.1:5500` und `https://fremde-seite.example` erhalten alle `200` mit `access-control-allow-origin: *`.
- **Wann tritt es auf:** Wenn die Website mit den aktuellen Einstellungen veröffentlicht wird, oder lokal, wenn bei laufendem Backend im selben Browser eine fremde Seite geöffnet ist, die Anfragen an `localhost:8000` schickt. Da das Backend noch keine Anmeldung hat, ist der zusätzliche Schaden derzeit gering.
- **Wie schwierig zu fixen:** Wenige Stellen in Frontend und Backend, deren Einstellungen von der noch festzulegenden Hosting-Konfiguration abhängen. Aufwand 2 von 5, weil Adressen, Weiterleitung und Browser-Origin zusammenpassen müssen.

## 5. In der Praxis nicht auslösbar, mögliche zukünftige Fehler

Diese Fehler lassen sich mit dem aktuellen Aufbau praktisch nicht auslösen. Sie können erst relevant werden, wenn sich etwas ändert (z. B. Hosting, viele Nutzer, Proxy). Sortiert nach Dringlichkeit.

### BUG-018: Fehlerantwort ohne JSON zeigt keinen Dialog (zurzeit nicht erreichbar)

- **Schweregrad:** Klein
- **Aufwand:** 2 von 5
- **Typ:** Edge Case
- **Status:** Verdacht (möglicher zukünftiger Fehler)
- **Gefunden am:** 2026-11-20
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `frontend/login.js`, Zeile 107, Submit-Listener von `loginForm`, `await response.json()` im `else`-Zweig
  - `frontend/login.js`, Zeile 141, Klick-Listener von `createRoomButton`, `await response.json()` im `else`-Zweig
- **Was ist das Problem:** Kommt vom Backend eine Fehlerantwort, deren Inhalt kein JSON ist, sieht der Spieler keinen Dialog, sondern nur einen Fehler in der Konsole. Der Fall „Backend nicht erreichbar“ ist dagegen gelöst: `backendFetch()` in `frontend/fetch.js` fängt ihn ab und zeigt einen Dialog.
- **Wieso tritt es auf:** In beiden `else`-Zweigen wird immer `await response.json()` aufgerufen. Ist der Inhalt kein JSON, wirft `json()` einen `SyntaxError`, und `showModal()` wird nie erreicht.
- **Wann tritt es auf:** Zurzeit praktisch nicht. **Dafür:** Ein Absturz im Backend (z. B. ein unerwarteter `KeyError`) liefert `500 Internal Server Error` als reinen Text. **Dagegen:** Diese Antwort entsteht ausserhalb der `CORSMiddleware` und hat deshalb keine CORS-Header. Der Browser blockiert sie, `fetch` wirft eine Exception, und `backendFetch()` zeigt den Dialog. Alle `HTTPException`s und 422-Antworten von FastAPI sind JSON. Erreichbar würde der Fall erst, wenn z. B. ein anderes Programm auf Port 8000 läuft, ein Proxy vor das Backend kommt oder ein eigener Exception-Handler Text zurückgibt. Die CORS-Begründung ist aus dem Aufbau von FastAPI/Starlette abgeleitet und nicht im Browser geprüft.
- **Wie schwierig zu fixen:** Zwei gleich aufgebaute Stellen in einer Datei. Man muss verstehen, wann `response.json()` eine Exception wirft statt einen Wert zu liefern, und entscheiden, was der Spieler bei einer unlesbaren Antwort sieht.

### BUG-022: Gleichzeitige Anfragen können dieselbe Farbe doppelt vergeben

- **Schweregrad:** Klein
- **Aufwand:** 3 von 5
- **Typ:** Edge Case
- **Status:** Verdacht (möglicher zukünftiger Fehler)
- **Gefunden am:** 2026-11-20
- **Zuletzt geprüft:** 2026-11-30
- **Betroffen:**
  - `backend/connection/routes.py`, Zeilen 39 bis 42, Funktion `join_room()`
  - `backend/connection/routes.py`, Zeilen 61 bis 68, Funktion `create_room()`
- **Was ist das Problem:** Zwei Spieler, die fast gleichzeitig mit derselben Farbe demselben Raum beitreten, könnten beide angenommen werden. `playerColors` enthält die Farbe dann doppelt. Ähnlich könnten zwei gleichzeitige `create_room()` dieselbe ID bekommen.
- **Wieso tritt es auf:** Die Routen sind normale `def`-Funktionen; FastAPI führt sie parallel in einem Threadpool aus. Prüfen (`not in playerColors`) und Eintragen (`append`) sind zwei getrennte Schritte ohne Lock.
- **Wann tritt es auf:** In der Praxis nicht. Zwischen Prüfen und Eintragen liegen nur wenige Mikrosekunden; zwei Spieler müssten genau in diesem Moment ankommen. Anfragen von Menschen kommen über das Netzwerk mit Millisekunden Abstand an, bis dahin ist die erste Anfrage fertig und die zweite bekommt korrekt `409`. Relevant würde es erst bei sehr vielen gleichzeitigen Anfragen (Lasttest, öffentliches Hosting mit vielen Nutzern). **Dafür:** Check-then-act ohne Lock ist ein klassisches Race-Muster. **Dagegen:** Der Abschnitt ist kurz und gleichzeitiges Fehlverhalten wurde nicht reproduziert. Die konkrete Thread-Zeitplanung ist nicht geprüft; der GIL allein garantiert hier keine atomare Operation.
- **Wie schwierig zu fixen:** Wenige Stellen, aber Nebenläufigkeit ist schwer zu verstehen und noch schwerer zu testen, weil der Fehler kaum reproduzierbar ist. Ob ein Fix wirkt, sieht man nicht einfach durch Ausprobieren.
