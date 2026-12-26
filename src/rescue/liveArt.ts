// Chrome repaints a whole SVG for every frame of an animation inside it. Stacking each
// moving part as its own picture lets the compositor move them without repainting.
export type Shade = {y?: string; blur: number; color: string}
const parts='.tail,.fin,.eye,.tendrils,.spots,.lid,.lock,.lootGlow'
let filters=0

export function layerArt(svg: SVGSVGElement, ...shades: Shade[]) {
  const {width,height}=svg.viewBox.baseVal
  // A landscape has too many moving parts to split. Only its glow is kept still.
  const whole=svg.matches('.landmark')
  const leaves=(root:Element)=>[...root.querySelectorAll('*')].filter(el=>!el.children.length)
  const all=leaves(svg)
  const picture=(keep:(leaf:Element)=>boolean) => {
    const copy=svg.cloneNode(true) as SVGSVGElement
    leaves(copy).forEach((leaf,i)=>{ if(!keep(all[i]))leaf.remove() })
    copy.querySelectorAll(whole ? '[class]' : parts).forEach(el=>el.classList.remove(...el.classList))
    copy.removeAttribute('class')
    return copy
  }
  // Its own tag name, so that rules for spans inside buttons and dialogs do not hit it.
  const stack=document.createElement('live-art')
  stack.className='liveArt'
  stack.style.aspectRatio=`${width}/${height}`

  // A shadow or glow is painted once. The tail moves too much for that, so it carries its own.
  for(const shade of shades){
    const back=picture(leaf=>!leaf.closest('.tail')), id=`shade${++filters}`
    back.style.filter=`url(#${id})`
    if(shade.y)back.style.translate='0 '+shade.y
    back.insertAdjacentHTML('afterbegin',`<filter id="${id}" x="-.3" y="-.3" width="1.6" height="1.6">
      <feGaussianBlur in="SourceAlpha" stdDeviation="${shade.blur}" result="soft"/>
      <feFlood flood-color="${shade.color}"/><feComposite in2="soft" operator="in"/></filter>`)
    stack.append(back)
  }

  const toArt=svg.getScreenCTM()!.inverse()
  for(let i=0;i<all.length && !whole;){
    const part=all[i].closest<SVGGraphicsElement>(parts), first=i
    while(i<all.length && all[i].closest(parts)===part)i++
    const run=new Set(all.slice(first,i)), layer=picture(leaf=>run.has(leaf))
    stack.append(layer)
    if(!part)continue
    if(part.matches('.tail'))for(const leaf of leaves(layer))
      (leaf as SVGElement).style.filter=shades.filter(s=>!s.y).map(s=>`drop-shadow(0 0 ${s.blur}px ${s.color})`).join(' ')
    if(part.matches('.spots,.lootGlow')){
      const glow=layer.cloneNode(true) as SVGSVGElement
      glow.classList.add(part.matches('.spots') ? 'shine' : 'flare')
      stack.append(glow)
      continue
    }
    const box=part.getBBox(), at=(part.parentElement as Element as SVGGraphicsElement).getScreenCTM()!
    const pivot=new DOMPoint(box.x+box.width*(part.matches('.tail')?1:.5),box.y+box.height*(part.matches('.lid')?1:.5)).matrixTransform(toArt.multiply(at))
    layer.classList.add(...part.classList)
    layer.style.transformOrigin=`${pivot.x/width*100}% ${pivot.y/height*100}%`
  }
  svg.replaceWith(stack)
  if(whole)stack.append(svg)
}
