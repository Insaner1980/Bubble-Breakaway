import { animals } from './animals.ts'

// Layers of swimmers.webp in original SVG paint order. Pivots are percentages
// of the viewBox, so fins and eyes keep their anchors at every display size.
type Part = [string,number,number] | null
export const layers: Record<typeof animals[number], Part[]> = {
  goldfish:[['tail',39.5,53.1],null,['eye',71,42.9],null,['fin',43.4,61.2],null],
  puffer:[['fin',19,50],null,['fin',39.4,63],['eye',61.5,43.8],null],
  turtle:[null,['fin',48.1,72.4],null,['eye',81.3,42.5],null],
  octopus:[['tendrils',49.6,71.8],null,['fin',50,33.4],null,['eye',34.4,43.8],['eye',65.6,43.8],null],
  jelly:[['tendrils',50.1,68.8],null,['eye',40.6,36.3],['eye',63.5,36.3],null],
  dolphin:[['tail',22.9,68.2],null,['fin',45.3,71.3],['eye',69.8,42.5],null],
  crab:[['tendrils',50,66.3],['fin',50.2,34.4],null,['eye',34.4,48.8],['eye',65.6,48.8],null],
  ray:[null,['fin',47.9,70.5],null,['eye',69.8,43.8],null],
  seahorse:[['fin',32.2,58.2],null,['eye',62.5,31.3],null],
  whale:[['fin',18,42.5],null,['fin',47.9,72.6],null,['eye',75,45],null],
}

// Painted area of each 256 px cell, shadow first. Empty margins need no drawing.
export const bounds: Record<typeof animals[number], number[][]> = {
  goldfish:[[0,17,256,231],[1,70,105,199],[53,34,244,214],[147,75,217,152],[188,143,231,175],[82,128,140,173],[118,93,146,122]],
  puffer:[[0,17,252,231],[18,88,80,168],[22,30,239,218],[77,137,125,174],[135,89,180,140],[170,133,206,153]],
  turtle:[[0,42,256,229],[6,60,197,185],[88,138,159,213],[144,69,248,170],[185,86,231,138],[170,133,206,153]],
  octopus:[[0,16,256,241],[15,124,239,225],[44,34,212,190],[10,64,246,121],[72,53,130,88],[65,89,111,140],[145,89,191,140],[49,57,207,149]],
  jelly:[[28,20,234,241],[58,110,198,226],[45,38,216,155],[81,73,127,124],[140,73,185,124],[118,105,149,122]],
  dolphin:[[0,22,256,223],[3,126,61,208],[36,40,256,188],[83,142,149,205],[156,86,201,138],[108,75,164,100]],
  crab:[[0,42,256,236],[8,104,248,221],[0,53,256,135],[47,87,209,201],[65,100,111,151],[145,100,191,151],[49,134,207,160]],
  ray:[[0,28,253,230],[9,46,242,181],[51,131,194,212],[64,70,222,200],[156,89,201,140],[170,133,206,153]],
  seahorse:[[37,13,256,248],[53,114,112,177],[69,24,239,230],[137,62,183,114],[113,92,196,124]],
  whale:[[0,13,256,220],[7,67,85,157],[38,66,242,196],[94,150,152,203],[108,29,172,66],[169,92,215,143],[170,133,206,153]],
}
export const shape = (kind: typeof animals[number]) => kind==='goldfish' ? 124/98 : 96/80

export function swimmer(kind: typeof animals[number]) {
  const body = document.createElement('span')
  body.className = 'swimBody'
  const ratio = shape(kind)
  body.style.aspectRatio = String(ratio)
  const row=animals.indexOf(kind)
  for(const [col,part] of [null,...layers[kind]].entries()){
    const layer=document.createElement('span')
    layer.style.backgroundPosition=`${col*100/9}% ${row*100/9}%`
    layer.style.height=ratio*100+'%'
    layer.style.top=(1-ratio)*50+'%'
    if (part) {
      layer.className=part[0]
      layer.style.transformOrigin=`${part[1]}% ${50+(part[2]-50)/ratio}%`
    }
    body.append(layer)
  }
  return body
}
