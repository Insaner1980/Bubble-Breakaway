import type { Level } from './rules.ts'

function stage(columns: string, fish: string, limit: number, best: number, bonus = 2): Level & { bonus: number } {
  return { board: columns.split(' '), fish: Array.from(fish, Number), limit, best, bonus, giants: false }
}

// The bonus is the number of friends freed by one tap, including its whole chain.
export const lagoonLevels = [
  stage('R R R', '02', 0, 1),
  stage('BR BR B B', '03', 0, 2),
  stage('Y Y RY RY', '03', 0, 1),
  stage('RY RY BY BY', '03', 4, 2),
  // The small pink pairs are worth saving or popping before the large turquoise group.
  stage('RBBB RBBB BYYB BYYB YBBR YBBR', '0245', 5, 2, 3),
  stage('RBBVR RBBVR RYBBY RYBBY BBVVV BBVVV', '0245', 5, 3, 3),
  // A big cascade as a breather before introducing bombs.
  stage('YYVYYY YYVYYY YYRRBR BYRRBR BYRYYY BYRYYY', '0124', 5, 2, 3),
  stage('YYBY YYBY YV!R YVYR VRRB VRRB', '135', 5, 3),
  stage('YVVYY YVV!Y RRBRR VRBRR VRYRR VRYRR', '245', 5, 3),
  stage('BVRYB BVRYB YBBVB YBBVB YBBVB VY!BB VYRBB', '01356', 7, 4, 3),

  // Blue Lagoon. Breaks at 11 and 16 give room to try different opening groups.
  stage('VVBRV VVBRV BYRVY BYRVY BYRVY YVBYY YVBYY', '02456', 7, 4, 3),
  stage('VBYYBB VBYYBB RYVVRB RYVVRB RYVVRB VBYYRV VBYYRV', '0135', 7, 4),
  stage('VYRYY V!RYY RVYYV RVYYV RVYYV YBRBB YBRBB', '02356', 6, 3, 3),
  stage('YVVBR YVYBR YVYBR BRBRB BRBRB RVBYV RVBYV', '1246', 7, 4, 3),
  stage('RBRYB RBRYB VYRBR VYRBR VYRBR YVY!V YVYRV', '02356', 7, 3, 3),
  stage('BVBYBV BVBYBV VRVVRV VRVVRV VRVVRV VVYB!Y VVYBVY', '01245', 7, 4, 3),
  stage('BVRVBV BVRVBV RYRVVY RYRVVY RYRVVY BYRYBV BYRYBV', '1246', 8, 4, 3),
  stage('YVBYV YVBYV BRRRV BRRRV BRRRV Y!BBR YVBBR', '0256', 7, 5),
  stage('VBYYVY VBYYVY YRYBBR YRYBBR YRYBBR BBRYVR BBRYVR', '01246', 8, 4, 3),
  stage('VYBVY VYBVY RRRRY RRRRY VBRRY VBVB!Y VBVBYY', '02356', 7, 4, 4),

  // Kelp Forest adds a fifth color. Level 26 opens with a short chain on the left.
  stage('GVGRBB GVGRB GVGRB YBVGYG YBVGYG VGVYYR VGVYYR', '01256', 6, 3, 3),
  stage('YRRVRB YRRVRB YRRVRBB RBVYYBB RBVYYB RBVYYB YBYGBR YBYGBR', '01356', 7, 4, 3),
  stage('VRVVBV VRVVBV VRVVBV BBGYGB BBGYGB YVVRBG YVVRBG YVVRBG', '02357', 6, 4, 3),
  stage('BGVYGY BGVYGY VRRRGR VRRRGR VRRRGR Y!RGGV YBRGGV', '0135', 7, 4, 3),
  stage('BYRVYR BYRVYR RBYGBB RBYGBB VVVYYR VVVYYR VVVYYR', '01256', 8, 5, 3),
  stage('BGGRV BGGRV BGGRV RVVBG RVVBG VGBRY VGBRY', '02456', 7, 4, 3),
  stage('GVGBR GVGBR RYGRY RYGRY RYGRY VBV!R VBVVR', '0256', 8, 4),
  stage('RGBGBG RGBGBG BVYVB BVYVB BVYVB RBGRRB RBGRRB', '02456', 7, 4, 3),
  stage('VRYBR VRYBR BGGBB BGGB BGGB BRVYR BRVYR', '01356', 8, 5, 4),
  stage('VRYVYR VRYVYR GGRGGG GGRGG GGRGGG GYBVYB GYBVYB', '01346', 8, 5, 3),

  // Shipwreck Cove
  stage('RGBRV RGBRV RGBRV BVBGR BVBGR RGYVV RGyVV RGyVV', '02357', 7, 4, 3),
  stage('BVrGGV BVrGGV BVRGGV BVyBYB BVyBYB RRGRVV RRGRV', '02356', 8, 5, 3),
  stage('YRGYR YRGYR YRGYR VYgBB VYgBB GBRYR GBRYR', '0135', 7, 4, 3),
  stage('YBRBRV YBRBRV YBRBRV RgGBGG RgGBGG vRYVRR vRYVRR', '3456', 8, 5),
  stage('BBbGY BBbGY VYRVB VYRVB RBGGY RBG!Y RBGGY', '01246', 8, 4, 4),
  stage('BVGRrB BVGRrB BVGRRB BYYGGV BYYGGV gVBRYY gVBRYY', '01346', 8, 5, 3),
  stage('YRByY YRByY VRVVY VRVVY VRVVY GYBbG GYBbG', '01346', 8, 4, 3),
  stage('gVYBV gVYBV RBrBG RBrBG VRYVR VRYVR VRYVR', '01356', 9, 5, 3),
  stage('BVBGBG BVBGbG BVBGbG VYYGyR VYYGyR RBBbBY RBBbBY', '01346', 8, 5, 3),
  stage('VgYBB VgYB VgYBB rRRvV rRRvV GYBGY GYBGY', '0246', 9, 6, 3),

  // Crystal Caves
  stage('RVVRY RVVRY RVVR@ BBYGB BBYGB RVRBY RVRBY', '13456', 7, 4, 3),
  stage('YYBYV YYBYV BryBR BryBR YVbGG YVbGG YVbGG', '0135', 7, 5, 3),
  stage('YBYRR YB!RR YBYRR RGYGG RGYGG yRGVY yRGVY', '0246', 7, 4, 3),
  stage('VgVYR VgVYR YRBBR YRBBR YRBBR RGGRV RGGRV', '0246', 8, 4, 3),
  stage('rYVYG rYVYG rYVYG bVGGR bVGG@ GBRYY GBRY GBRY', '02467', 6, 4, 3),
  stage('VYRGV VYRGV VYRGV GBVBG GBVBG YGRYR YGRYR', '13456', 7, 4, 3),
  stage('YGGVBG YG!VBG YGGVBG GGBRGR GGBRGR BYBYVY BYBYVY', '3456', 7, 4, 3),
  stage('GYBY GYByB GYByB bBRVG bBRVG VyYVV VyYVV VyYVV', '012467', 8, 5, 3),
  stage('VVRGRY VVRGRY VVRGRY BVYYGR BVYY@R BVYYGR yGRBYV yGRBYV', '0247', 7, 5, 3),
  stage('RGVRV RGVRV BvBYB BvBYB BvBYB RgGRV RgGRV', '01346', 8, 4, 4),

  // Glowing Depths
  stage('BRBRR BRBRR BRBRR VvY!G VvYVG RgvGR RgvGR', '01346', 8, 4, 3),
  stage('GBYRVG GBYRVG RVRBBR RVRBBR RVRBBR vVYBGV vVYBGV', '01346', 9, 5, 3),
  stage('GVRRGR GVRRGR GVRRGR bYrBB@ bYrBBB BVGVGB BVGVGB', '1256', 6, 4),
  stage('GBBVR GBBVR vYvGG vYvGG vYvGG BGBYR BGBYR', '0246', 8, 6, 3),
  stage('VGGYR VGGYR RvBVG RvBVG RvBVG YVRYY YVRY! YVRYY', '1356', 6, 4, 3),
  stage('RBggB RBggB VBggB VYRrR VYRrR VRgBY VRgBY', '01346', 9, 7, 3),
  stage('YYRGY YYRG! YYRGY VvBBV VvB@V BrVGB BrVGB', '02456', 7, 4, 3),
  stage('YYRYVB YYRYVB gbYVVR gbYVVR RGVBBG RGVBBG RGVBBG', '01256', 7, 4, 3),
  stage('YbYvV YbYvV BvRRG BvRRG YgYGB YgYGB YgYGB', '0135', 8, 5, 3),
  stage('VBRRV VBRRV VBRRV YGvGV YGvGV VBRYV VBrYV VBrYV', '1246', 7, 4, 3),

  // Pearl Gardens
  stage('RGBGY RGBGY yGRRG yGRRG yG@RG VRYGY VRYGY VRYGY', '01356', 7, 4, 3),
  stage('BBgVR BBgVR BBgVR RYVGG RYVGG BgYRB BgYRB', '01346', 9, 5, 3),
  stage('BRGRG BRGRG GYVBG GYVBG GYVBG rGYbV rGYbV rGYbV', '1357', 7, 4, 3),
  stage('bYYRB bYYRB GVvRB GVvRB BBYRV BBYRV BBYRV', '01246', 7, 4, 3),
  stage('RB@VB RBYV! RBYVB VBGYY VBGYY VyGRV VyGRV', '03456', 7, 4, 3),
  stage('BVYYY BVYYY BVYYY vVbVB vVbVB yGBRG yGBRG YGBRG', '01356', 7, 4, 3),
  stage('RGBRG RGBRG YVYvV yVYvV ygYvB ygYVB ygYVB', '0135', 8, 6),
  stage('RGVBYB RGVBYB RYGBBV RYGBBV gRRGYR gRRGYR gRRGYR', '01256', 7, 4, 3),
  stage('VRYbR VRYbR VRYbR bGVVR bGVVR bG@VR RVYV! RVYVY', '02357', 7, 4, 3),
  stage('YVYBRV YVYBRV YYRGYG YYRGYG vBBBVB vBBBVB vBBBVB', '0256', 8, 6),

  // Polar Bay
  stage('BBYgY BBYgY gRBVR gRBVR VRyyV VRyyV VRyyV', '02456', 8, 5, 4),
  stage('BVGRBV BVGRBV YYYVGY YYYVGY BGVRRR BGVRRR BGVRRR', '0134', 8, 5, 3),
  stage('GRRGR GRRGR yBV@V yBVVV yBVVV RRbYB RRbYB RRbYB', '0247', 7, 4, 3),
  stage('YBVVY YBVVY YBVVY RVYgY RVYgY bRVBB bRVBB bRVBB', '0247', 8, 5, 4),
  stage('vVYbBR vVYbBR brVYBB brVYBB VrGGGR VrGGGR VRGGGR', '01256', 7, 5, 4),
  stage('VBBgR VBBgR BrVVG BrVVG BrVVG VBbRV VBbRV', '01245', 8, 6, 4),
  stage('YVGYY YV@YY RbvBR RbvBR RbvBR YyRGY YyRGY', '1246', 7, 5, 4),
  stage('YBRYY YBRYY gYVGV gYVGV vGVYR vGVYR vGVYR', '0246', 8, 5, 4),
  stage('GVBYVV GVBYVV GVBYVV yGRGRR yGRGRR VByGGR VByGGR', '01245', 7, 4, 4),
  stage('BYRRRY BYRRR rVbGYV rVbGYV rVbGYV BBYBvR BBYBvR', '1246', 7, 5, 4),

  // Ember Reef
  stage('vBRVY vBRVY YYBBB YY@BB GrVYB GrVYB GrVYB', '01346', 7, 4, 4),
  stage('vYBGV vYBGV BBRYR BBRYR YVGBG YVGBG YVGBG', '01346', 7, 5, 4),
  stage('RRBRY RRBRY RRBRY VbvVG VbvVG GYRYR GYRYR GYRYR', '1357', 7, 4, 4),
  stage('GVVBG GVVBG bYRrR bYRrR vBByV vBByV vBByV', '0246', 8, 5),
  stage('RYVRgG RYVRgG gGBYbB gGBYbB gGBYbB VGRgbG VGRgbG', '01246', 9, 5, 3),
  stage('GRGR@ GRGRR GRGRR ByVBV ByVBV VRBYY VRBYY', '0256', 6, 4, 3),
  stage('yBrVY yBrVY yBrVY VBGyB VBGyB rRBRR rRBRR', '01356', 8, 5, 3),
  stage('RVBbGR RVBbGR GVRBRG GVRBR GVRBR YbYVRR YbYVRR', '0135', 8, 5, 4),
  stage('RVBBR RVBBR bYRGY bYRGY bYRGY rVYVB rVYVB', '01245', 8, 4, 3),
  stage('YvYGV YvYGV YvYGV BVBVV BVBVV RYgRY RYgRY', '01256', 8, 6, 3),

  // Starfall Sea
  stage('VbGGR VbGGR ybvvV ybvvV ybvvV GVYB GVYBR', '0135', 8, 5, 3),
  stage('VGbRB VGbRB VGbRB GrVB@ GrVBB vRBGB vRBGB', '01256', 7, 4, 4),
  stage('GYRGB GYRGB GYRGB ByRBV ByRBV GRVYG GRVYG', '01245', 7, 5, 4),
  stage('vYVVG vYVVG vYVVG YRbVR YRbVR RVrRG RVrRG', '0256', 7, 5),
  stage('VRVRG VRVRG VRVRG YGVBV YGVBV gYRgY gYRgY', '01246', 7, 4, 4),
  stage('GRbYB GRbYB yyGRR yyGRR yy@RR VGRRV VGRRV', '01245', 8, 5, 4),
  stage('vBYYG vBYYG vBYYG gRvGG gRvGG YgBBB YgBBB', '01346', 7, 4, 4),
  stage('RVgGvY RVgGvY GYBGBB GYBGBB GYBGBB YVVBRV YVVBRV', '0124', 7, 4, 4),
  stage('RrgRVR RrgRVR GVvYGG GVvYGG YGVYRV YGVYRV YGVYRV', '0256', 7, 4, 3),
  stage('BYvRYB BYvRYB RVVRVV R!VRVV RVVRVV yGRBVG yGRBVG yGRBVG', '012467', 8, 4),
]

// Old taps refer to positions on the previous boards. Keep those layouts until
// the player finishes or restarts, with the extra two moves on level 26 as well.
export const firstLagoonLevels = lagoonLevels.slice()
firstLagoonLevels[23] = stage('BGVYGY BGVYGY VRRRYR VRRRYR VRRRYR Y!RGGV YBRGGV', '0135', 7, 4, 3)
firstLagoonLevels[25] = stage('BYBYYB BYBYYB BYBYYB RGGYYVV RGGYYVV RGGYYV BVVRBR BVVRBR', '01357', 7, 3, 3)
firstLagoonLevels[26] = stage('VVRGYV VVRGYV VBBBGG VBBBGG VBBBBG RRYVYR RRYVYR', '0256', 8, 4)
firstLagoonLevels[38] = stage('YYVBV YYVbV YYVbV GrGVV GrGVV VYVY! VYVYB', '01256', 6, 4, 3)
firstLagoonLevels[42] = stage('Bv!VB BvRVB yvVBY yvVBY yvVBY brRBV brRBV', '0256', 10, 6, 3)
firstLagoonLevels[43] = stage('YvBRbB YvBRbB BRVVGV BRVVGV BRVVGV GVRVGB GVRVGB', '0124', 7, 4, 3)
firstLagoonLevels[44] = stage('RGGYY RGGYY RGGYY VYBVG VY@VG GGRbR GGRbR', '01246', 7, 5, 3)
firstLagoonLevels[56] = stage('BrYB! BrYBR YVVGB YVVGB YVV@B RbYYR RbYYR RbYYR', '01357', 8, 5, 3)
firstLagoonLevels[64] = stage('VVRVBB VVRVBB @VRVBB RBYYGG RBYYGG BGYRVB BGYRVB', '02456', 7, 5, 3)
firstLagoonLevels[68] = stage('VRYVB VRYVB VRYVB YBBGB YBBGB YBB@B bYvBY bYvBY', '01257', 8, 4, 3)
firstLagoonLevels[93] = stage('YBRVgY YBRVgY RYBRBY RYBRBY RYBRBY BVRRrV BVRRrV', '0124', 8, 4)
