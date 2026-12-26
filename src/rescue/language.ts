import { worlds } from './worlds.ts'
import { prizes } from './rewards.ts'
import { discoveries } from './treasures.ts'

const fi:Record<string,string> = {
  'My reef':'Oma riutta', Pause:'Tauko', Sound:'Äänet', 'Undo move':'Peru siirto', Hint:'Vihje',
  'Daily rewards':'Päivän aarteet','Rescue the sea creatures':'Pelasta mereneläimet',
  'Tap a pink bubble!':'Napauta pinkkiä kuplaa!', 'Tap the pink pair':'Napauta pinkkiä paria',
  'Undo a move to try another path':'Peru siirto ja kokeile uudelleen',
  'Tap the arrows':'Napauta nuolia','Tap the bomb':'Napauta pommia','Tap the glowing group':'Napauta hohtavaa ryhmää',
  'All safe!':'Kaikki turvassa!', 'One more to go!':'Vielä yksi!', 'Rescue both fish':'Pelasta molemmat kalat',
  'Rescue both friends':'Pelasta molemmat', 'Tap matching colors':'Napauta samanvärisiä',
  'Groups of 3+ pop as they rise':'Kolme tai useampi poksahtaa noustessa',
  'Each tap uses one move':'Napautus vie yhden siirron',
  'Tap the bomb to pop nearby bubbles':'Pommi poksauttaa lähikuplat',
  'Bombs don’t match colors':'Pommi toimii väristä riippumatta',
  'Match twice to break through ice':'Riko jää kahdella osumalla',
  'Tap the arrows to clear a row and column':'Nuolet tyhjentävät rivin ja sarakkeen',
  'Pearl collected!':'Helmi kerätty!', 'Finish to earn your pearl!':'Voita kenttä ja saat helmen!',
  'Clear the way to the surface!':'Avaa tie pintaan!', 'Tap a matching pair':'Napauta samanväristä paria',
  'Rising match!':'Kuplat yhdistyvät!', 'Here they come!':'Täältä tullaan!', 'Golden pearl!':'Kultahelmi!', 'Nice work!':'Hienoa!',
  'Out of moves':'Siirrot loppuivat', 'Try again':'Yritä uudelleen', 'Undo last move':'Peru viime siirto',
  'Try linking colors for a combo.':'Yhdistä värejä ketjuksi.', 'Glow dive':'Valosukellus',
  'One tap. Start a chain!':'Aloita ketju yhdellä napautuksella!', 'Tap any bubble':'Napauta mitä vain kuplaa',
  'Longer chains light up your reef':'Pitkä ketju tuo valoja riutalle', 'Splash!':'Loiskis!', 'Beautiful!':'Upeaa!',
  'Perfect chain!':'Täysi ketju!', 'Tap to open':'Avaa arkku', 'Open treasure chest':'Avaa aarrearkku',
  'Added to my reef!':'Lisätty riutalle!', 'Perfect rescue!':'Täydellinen pelastus!',
  '+1 Golden pearl':'+1 kultahelmi', 'Now in your reef!':'Nyt riutallasi!', 'All 100 levels complete!':'Kaikki 100 kenttää läpi!',
  'Back to game':'Takaisin peliin', 'Back to my reef':'Takaisin riutalle', 'Discoveries':'Löydöt',
  'Treasures':'Aarteet','Friends':'Ystävät','Your rescued friends will swim here.':'Pelastamasi ystävät uivat täällä.',
  'Previous treasure':'Edellinen aarre','Next treasure':'Seuraava aarre','Use original':'Palauta tyyli','Use bubbles':'Valitse tyyli',
  Axolotl:'Aksolotli', Narwhal:'Sarvivalas','Sea bunny':'Meripupu',
  'Paused':'Tauko', 'Resume':'Jatka', Levels:'Kartta', Settings:'Asetukset', 'World map':'Maailmankartta',
  'How to play':'Peliohjeet', 'Restart level':'Aloita alusta',
  'Back':'Takaisin','Next dive':'Uusi sukellus',
  'Daily challenge':'Päivän pulma','Endless':'Loputon','Back to adventure':'Palaa seikkailuun','Play again':'Pelaa uudelleen',
  'Cloud backup':'Pilvitallennus','Back up your progress to your No Engines account?':'Tallenna edistymisesi No Engines -tilillesi?',
  'No Engines is unavailable. Reopen the game to reconnect.':'No Engines ei ole käytettävissä. Avaa peli uudelleen.',
  'Sign in to No Engines and reopen the game to back up your progress.':'Kirjaudu No Enginesiin ja avaa peli uudelleen, jotta voit varmuuskopioida edistymisesi.',
  'Backup unavailable. Reopen the game to reconnect.':'Varmuuskopiointi ei onnistu. Avaa peli uudelleen.',
  'Backup in progress.':'Varmuuskopiointi on käynnissä.',
  'Two saves found. Your local game was kept. Check your No Engines saves before restoring.':'Löytyi kaksi tallennusta. Paikallinen peli säilyi. Tarkista No Enginesin tallennukset ennen palautusta.',
  'Device save unavailable. Please try again.':'Laitteen tallennus ei ole käytettävissä. Yritä uudelleen.',
  'Play a turn first, then try again.':'Tee ensin siirto ja yritä uudelleen.',
  'Saves differ. Check your No Engines saves before continuing.':'Tallennukset eroavat toisistaan. Tarkista No Enginesin tallennukset ennen jatkamista.',
  'Backup requested. Check No Engines for its status.':'Varmuuskopiointia pyydettiin. Tarkista sen tila No Enginesissä.',
  'Backup cancelled.':'Varmuuskopiointi peruttiin.',
  'Backup not confirmed. Your local progress is unchanged.':'Varmuuskopiointia ei vahvistettu. Paikallinen edistymisesi säilyi.',
  'Back up':'Tallenna','Previous area':'Edellinen alue','Next area':'Seuraava alue',
  'Pink':'Pinkki','Yellow':'Keltainen','Turquoise':'Turkoosi','Purple':'Violetti','Green':'Vihreä',
  'Bomb':'Pommi','Giant':'Nuolikupla','Shell':'Simpukka','Rainbow':'Sateenkaari',
  goldfish:'Kultakala', puffer:'Pallokala', turtle:'Kilpikonna', octopus:'Mustekala', jelly:'Meduusa',
  dolphin:'Delfiini', crab:'Rapu', ray:'Rausku', seahorse:'Merihevonen', whale:'Valas',
  'Pop bubbles beside the shell':'Poksauta kuplia simpukan vierestä',
}
function names(original:string[],localized:string[]) {
  original.forEach((name,i)=>fi[name]=localized[i])
}
names(worlds,['Aurinkoriutta','Sininen laguuni','Levämeri','Hylkylahti','Kristalliluolat',
  'Hohtava syvänne','Helmipuutarha','Jäälahti','Hehkuriutta','Tähtimeri'])
names(prizes,['Tähtikuplat','Kilpikonnan pesä','Valashai','Valosimpukka','Iltaruskon koralli',
  'Merihevosten puutarha','Kuukuplat','Merirosvolaiva','Kuningasrapu','Salaluola','Jääkoralli',
  'Jättisimpukka','Aurinkokuplat','Delfiiniperhe','Ametistirausku','Merenalainen tulivuori',
  'Tähtikoralli','Meduusametsä','Kultamustekala','Merilohikäärmeen valtakunta'])
names(discoveries.map(d=>d.name),['Valasperhe','Kilpikonnan poikaset','Kultamerihevonen','Hohtorausku',
  'Ametistimustekala','Helmisimpukka','Valkoinen delfiini','Tulimeritähti','Tähtimeduusa','Tarujen merilohikäärme'])

export function translate(text:string): string {
  return fi[text] ?? text
    .replace(/^Level (\d+) in (.*)$/,(_,n,world)=>`${fi[world]} / ${n}`)
    .replace(/^Level (\d+) treasure$/,'Kentän $1 aarre')
    .replace(/^Level (\d+)$/,'Kenttä $1')
    .replace(/^Rescue all (\d+) friends$/,'Pelasta kaikki $1')
    .replace(/^Rescue (\d+) more$/,'Pelasta vielä $1')
    .replace(/^Bonus for saving (\d+) in one tap$/,'Lisäpalkinto, kun pelastat $1 kerralla')
    .replace(/^(\d+) together!$/,'$1 yhdessä!')
    .replace(/^(\d+) more$/,'Vielä $1')
    .replace(/^×(\d+) Combo!$/,'×$1 ketju!')
    .replace(/^1 move$/,'1 siirto').replace(/^(\d+) moves$/,'$1 siirtoa')
    .replace(/^Beat level (\d+) in (\d+) moves$/,'Läpäise kenttä $1 enintään $2 siirrolla')
    .replace(/^Earn 3 stars in (\d+) moves?$/,'Saat 3 tähteä $1 siirrolla')
    .replace(/^(\d+) levels? until a new discovery!$/,'Uusi löytö $1 kentän päästä!')
    .replace(/^(.*) joined your reef!$/,(_,name)=>`${fi[name]} saapui riutalle!`)
    .replace(/^One more pearl for (.*)!$/,(_,name)=>`Vielä yksi helmi avaa hahmon ${fi[name]}!`)
    .replace(/^(\d+) of 3 stars$/,'$1 tähteä kolmesta')
    .replace(/^(Frozen )?(\w+), row (\d+), column (\d+)$/,(_,ice,c,y,x)=>`${ice?'Jäässä, ':''}${fi[c]}, rivi ${y}, sarake ${x}`)
}

// Translate individual text nodes to keep the artwork, controls and animation targets intact.
export function localize(el: HTMLElement) {
  const nodes = document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  for (let node=nodes.nextNode();node;node=nodes.nextNode()) {
    const text = node.nodeValue!, label=text.trim()
    if (label) node.nodeValue=text.replace(label,translate(label))
  }
  el.querySelectorAll<HTMLElement>('[aria-label],[title]').forEach(item=>{
    for (const attr of ['aria-label','title']) {
      const label=item.getAttribute(attr)
      if (label) item.setAttribute(attr,translate(label))
    }
  })
}
