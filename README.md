# Btk. Kalkulátor – GitHub Pages

A kalkulátor önálló, statikus webalkalmazás. A látogatóknak nincs szükségük GitHub- vagy ChatGPT-fiókra. A jogszabályhely keresése és a számítás helyben fut a böngészőben; sem az ügyadatok, sem a keresési kifejezések nem kerülnek a szerverre. A GitHub Pages általános hozzáférési naplózása ettől független.

## Üzembe helyezés GitHub Pages-en

1. Jelentkezz be a saját GitHub-fiókodba. A Free csomagban hozz létre egy **Public** tárolót, pl. `btk-kalkulator` néven. Csak akkor töltsd fel a csomagot, ha elfogadod, hogy a forráskód és a nyilvános Btk.-adatbázis bárki számára látható lesz. A ZIP nem tartalmaz ügyadatokat, jelszavakat, Git-történetet vagy korábbi tárhelyhez tartozó titkokat.
2. Csomagold ki a ZIP-et. Töltsd fel a projekt teljes tartalmát, **a rejtett .github mappát is**, a tároló `main` ágára. GitHub webes felületén a fájlokat/mappákat töltsd fel, ne a ZIP-et egyetlen fájlként. Ha a rejtett mappa nem tölthető fel, hozd létre külön a `.github/workflows/btk-pages.yml` fájlt és másold bele a csomagban lévő tartalmat.
3. Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**.
4. Actions → **Btk. ellenőrzés és közzététel** → Run workflow → main. Ha szükséges, engedélyezd az Actions-futtatást és a tároló írását. Ne adj meg API-kulcsot vagy bankkártyát ehhez a Free csomaghoz.
5. A futás végén a Pages felület megmutatja a nyilvános címet. Általában `https://<GitHub-felhasználóneved>.github.io/btk-kalkulator/` formátumú. Ezt lehet bárkinek elküldeni.
6. Nyisd meg a címet kijelentkezett vagy privát böngészőben. Ellenőrizd pl. a `370. § (2) a)` és `373. § (3) a)` jogszabályhelyeket; teszteld a három számítási módot.

## Napi jogszabályfrissítés

Az Actions naponta 05:07 UTC-kor (magyar idő szerint 06:07 télen, 07:07 nyáron) fut. A GitHub ütemezése késhet. A feladat a hivatalos Nemzeti Jogszabálytár aktuális Btk.-szövegét és a szükséges szövegblokkokat tölti le, érvényességi ellenőrzést végez, megőrzi a korábbi szövegállapotot az `archive/` mappában, és közzéteszi a `docs/law.json` új változatát. Az utolsó sikeres ellenőrzés ideje megjelenik az oldalon, a sikertelen lekérést látható figyelmeztetés jelzi. Ha a számítási szabályokhoz tartozó Btk.-helyek megváltoznak, a kalkulátor megtagadja a számítást, amíg szakértői felülvizsgálat nem történt.

A Magyar Közlönyben kihirdetett, még nem hatályos módosítások külön automatikus elemzése nincs megvalósítva. Ugrópont található az oldalon a hivatalos Közlönyhöz; az aktuális hatályos Btk.-t az NJT alapján követi. Az NJT elérhetősége és HTML-szerkezete változhat. GitHub Pages és a napi feladat éles fiókbeli futását a tulajdonosnak be kell kapcsolnia és ellenőriznie.

A GitHub a nyilvános inaktív repository-k ütemezéseit 60 nap után leállíthatja; a napi ellenőrzés a valós frissítési időpontot vagy a hibát bejegyzi. Ettől függetlenül a repository Actions futásait időszakosan ellenőrizni kell.

## Helyi teszt

Node.js 24 vagy újabb:
```sh
node scripts/test.mjs
node scripts/refresh-law.mjs
node scripts/test.mjs
```
A `docs/` könyvtár bármely statikus webszerverrel kiszolgálható. Ne a fájlkezelőből nyisd meg (a modulokhoz HTTP szükséges).

## Jogi korlátok

Tájékoztató kalkulátor. A gépi szövegfelismerést és a tételkeretet mindig a jogszabály alapján ellenőrizni kell. Az összbüntetésben a napra bontott eredmény matematikai számítás 30 napos hónappal, nem a bírósági tartam vagy szabadulási időpont. Az elkövetés és elbírálás időbeli hatályának, különleges minősítéseknek és korábbi Btk.-változatoknak a teljes körű automatikus kezelése nem része ennek a változatnak.

## Hivatalos források

- [Nemzeti Jogszabálytár – Btk.](https://njt.jog.gov.hu/jogszabaly/2012-100-00-00)
- [Magyar Közlöny](https://magyarkozlony.hu/)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
