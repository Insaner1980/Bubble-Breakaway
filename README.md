# Bubble Breakaway

Finnvekin yhden pelaajan selainpeli. [Avaa Lagoon ilman verkkoyhteyttä](output/Bubble-Breakaway-Lagoon.html).

Pelasta eläimet 100 kentässä napauttamalla vähintään kahta samanväristä, sivuiltaan koskettavaa kuplaa. Voit esikatsella ryhmää viemällä hiiren osoittimen sen päälle tai pitämällä sormea ryhmän päällä 0,3 sekuntia. Nousevat vähintään kolmen kuplan ryhmät poksahtavat itsestään. U peruu siirron, H näyttää vihjeen ja P avaa taukovalikon. Oletuskieli on englanti. Asetuksissa valittu suomi säilyy tallennuksessa.

Päivän pulma ja lahja vaihtuvat keskiyöllä UTC-ajassa. Keskeneräinen pulma säilyy, kunnes se pelataan loppuun tai aloitetaan alusta. Kaikkien sadan kentän jälkeen avautuu loputon pelitila.

[PROJECT.md](PROJECT.md) sisältää pelisäännöt, palkinnot, tallennukset, kehitysohjeet, jakelupaketit sekä kaikkien kenttien ratkaisut englanniksi. [Julkaisuaineisto](distribution/lagoon/submission.md) sisältää kuvaukset, kuvat ja videot.

## Kehitys

Asenna riippuvuudet komennolla `npm ci` ja käynnistä kehityspalvelin komennolla `npm run dev`. Tarkista lähdekoodi komennoilla `npm run typecheck` ja `npm test`.

Rakenna jakelupaketit komennoilla `npm run package` ja `npm run package:noengines`. Testaa ne komennolla `npm run qa`. Rakenna erillinen HTML komennolla `node --experimental-strip-types scripts/rescue.mjs` ja tarkista se komennolla `node --experimental-strip-types scripts/lagoon-browser.mjs`.
