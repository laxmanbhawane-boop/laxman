// @ts-nocheck -- carried over unchanged from the first prototype (vastu/index.html, shape()).
// It builds SVG markup for a furniture symbol centred on 0,0, in feet. All inputs are
// numbers from the catalogue and colours checked by safeColour(), never free text.
// The typed entry point is symbolMarkup() at the bottom of this file.

function shape(d,W,H,c,k,P){const x=-W/2,y=-H/2,sw=1/k,st=`stroke="${P.line}" stroke-width="${sw}"`,m=Math.min(W,H);
const R=(a,b,w,h,f,ex='')=>`<rect x="${a}" y="${b}" width="${w}" height="${h}" fill="${f}" ${st} ${ex}/>`;
const D=(a,b,w,h)=>`<rect x="${a}" y="${b}" width="${w}" height="${h}" fill="#000" fill-opacity=".16"/>`;
const Ln=(a,b,c2,d2,ex='')=>`<line x1="${a}" y1="${b}" x2="${c2}" y2="${d2}" ${/(^|\s)stroke=/.test(ex)?'':`stroke="${P.line}"`} ${ex.includes('stroke-width')?'':`stroke-width="${sw}"`} ${ex}/>`;
const hit=`<rect x="${x-4/k}" y="${-Math.max(H,16/k)/2}" width="${W+8/k}" height="${Math.max(H,16/k)}" fill="transparent"/>`;
switch(d){
case'sofa':{let o=R(x,y,W,H,c,`rx="${m*.08}"`)+D(x,y,W,H*.3)+D(x,y,W*.12,H)+D(-x-W*.12,y,W*.12,H);const n=Math.max(1,Math.round(W/H));for(let i=1;i<n;i++){const lx=x+W*.12+i*W*.76/n;o+=Ln(lx,y+H*.3,lx,-y,'stroke-opacity=".5"')}return hit+o}
case'lsofa':return hit+`<path d="M${x} ${y}H${-x}V${y+H*.42}H${x+W*.36}V${-y}H${x}Z" fill="${c}" ${st}/>`+D(x,y,W,H*.13)+D(x,y,W*.12,H);
case'bed':{let o=R(x,y,W,H,'#f7f3ec')+D(x,y,W,H*.07);const n=W/H>.6?2:1,pw=W*.8/n;for(let i=0;i<n;i++)o+=R(x+W*.1+i*pw+.08,y+H*.1,pw-.16,H*.13,'#fff',`rx="${m*.05}"`);return hit+o+R(x,y+H*.32,W,H*.68,c)+Ln(x,y+H*.42,-x,y+H*.42,'stroke-opacity=".4"')}
case'table':{const ci=Math.min(1.4,m*.22),cs=ci*.85;let o='';const n=Math.max(1,Math.round((W-2*ci)/2.2));for(let i=0;i<n;i++){const cx=x+ci+(W-2*ci)*(i+.5)/n-cs/2;o+=R(cx,y,cs,cs*.9,'#e8d5bf',`rx="${cs*.2}"`)+R(cx,-y-cs*.9,cs,cs*.9,'#e8d5bf',`rx="${cs*.2}"`)}if(W/H>1.3)o+=R(x,-cs/2,cs*.9,cs,'#e8d5bf')+R(-x-cs*.9,-cs/2,cs*.9,cs,'#e8d5bf');return hit+o+R(x+ci,y+ci,W-2*ci,H-2*ci,c,`rx="${m*.04}"`)}
case'chair':return hit+R(x,y,W,H,c,`rx="${m*.15}"`)+D(x,y,W,H*.22);
case'stove':return hit+R(x,y,W,H,c,`rx="${m*.06}"`)+[-1,1].map(i=>`<circle cx="${i*W/4}" cy="0" r="${m*.25}" fill="none" stroke="#fff" stroke-width="${1.5/k}"/><circle cx="${i*W/4}" cy="0" r="${m*.1}" fill="none" stroke="#fff" stroke-width="${1/k}"/>`).join('');
case'sink':return hit+R(x,y,W,H,c)+`<rect x="${x+W*.15}" y="${y+H*.3}" width="${W*.7}" height="${H*.6}" rx="${m*.2}" fill="#e3f2fd" ${st}/><circle cx="0" cy="${y+H*.16}" r="${m*.07}" fill="${P.line}"/>`;
case'wc':return hit+R(x,y,W,H*.28,c,`rx="${m*.06}"`)+`<ellipse cx="0" cy="${y+H*.62}" rx="${W*.42}" ry="${H*.34}" fill="${c}" ${st}/><ellipse cx="0" cy="${y+H*.64}" rx="${W*.25}" ry="${H*.2}" fill="none" ${st}/>`;
case'iwc':return hit+R(x,y,W,H,c)+`<ellipse cx="0" cy="${y+H*.45}" rx="${W*.26}" ry="${H*.3}" fill="#e0e0e0" ${st}/>`+R(x+W*.08,-y-H*.22,W*.25,H*.16,'#e0e0e0')+R(-x-W*.33,-y-H*.22,W*.25,H*.16,'#e0e0e0');
case'shower':return hit+R(x,y,W,H,c)+Ln(x,y,-x,-y,'stroke-opacity=".4"')+Ln(-x,y,x,-y,'stroke-opacity=".4"')+`<circle r="${m*.12}" fill="#fff" ${st}/>`;
case'tub':return hit+R(x,y,W,H,c,`rx="${m*.15}"`)+`<rect x="${x+W*.06}" y="${y+H*.12}" width="${W*.88}" height="${H*.76}" rx="${m*.3}" fill="#fff" ${st}/>`;
case'wm':return hit+R(x,y,W,H,c,`rx="${m*.06}"`)+`<circle r="${m*.32}" fill="#e3f2fd" ${st}/>`;
case'door':return`<rect x="${x}" y="${-W}" width="${W}" height="${W+H/2}" fill="transparent"/><rect x="${x}" y="${y-.05}" width="${W}" height="${H+.1}" fill="${P.paper}"/>${Ln(x,y,x,-y)}${Ln(-x,y,-x,-y)}<path d="M${x} 0V${-W}A${W} ${W} 0 0 1 ${-x} 0" fill="none" stroke="${P.line}" stroke-width="${sw}" stroke-dasharray="${4/k} ${3/k}"/>${Ln(x,0,x,-W,`stroke-width="${2.5/k}"`)}`;
case'ddoor':{const h2=W/2;return`<rect x="${x}" y="${-h2}" width="${W}" height="${h2+H/2}" fill="transparent"/><rect x="${x}" y="${y-.05}" width="${W}" height="${H+.1}" fill="${P.paper}"/>${Ln(x,y,x,-y)}${Ln(-x,y,-x,-y)}<path d="M${x} 0V${-h2}A${h2} ${h2} 0 0 1 0 0M${-x} 0V${-h2}A${h2} ${h2} 0 0 0 0 0" fill="none" stroke="${P.line}" stroke-width="${sw}" stroke-dasharray="${4/k} ${3/k}"/>${Ln(x,0,x,-h2,`stroke-width="${2.5/k}"`)}${Ln(-x,0,-x,-h2,`stroke-width="${2.5/k}"`)}`}
case'window':return hit+R(x,y-.02,W,H+.04,P.paper)+R(x,y+H*.3,W,H*.4,c)+Ln(x,0,-x,0);
case'slide':return hit+R(x,y-.02,W,H+.04,P.paper)+R(x,y+H*.15,W*.55,H*.3,c)+R(-x-W*.55,-y-H*.45,W*.55,H*.3,c);
case'wall':return hit+R(x,y,W,H,P.wall);
case'col':return hit+R(x,y,W,H,'#616161')+Ln(x,y,-x,-y,'stroke="#fff"')+Ln(-x,y,x,-y,'stroke="#fff"');
case'stairs':{let o=R(x,y,W,H,c);const n=Math.max(2,Math.floor(H/.85));for(let i=1;i<n;i++)o+=Ln(x,y+i*H/n,-x,y+i*H/n);return hit+o+`<path d="M0 ${-y-H*.08}V${y+H*.1}M${-W*.15} ${y+H*.2}L0 ${y+H*.1}L${W*.15} ${y+H*.2}" fill="none" stroke="${P.line}" stroke-width="${1.5/k}"/>`}
case'duct':return hit+R(x,y,W,H,c)+Ln(x,y,-x,-y)+Ln(-x,y,x,-y);
case'ward':return hit+R(x,y,W,H,c)+D(x,y,W,H*.15)+Ln(0,y,0,-y)+`<circle cx="${-.12}" cy="${-y-H*.22}" r="${m*.05}" fill="#fff"/><circle cx="${.12}" cy="${-y-H*.22}" r="${m*.05}" fill="#fff"/>`;
case'mandir':return hit+R(x,y,W,H,c)+`<path d="M${x+W*.25} ${-y}V${y+H*.5}Q0 ${y-H*.1} ${-x-W*.25} ${y+H*.5}V${-y}" fill="#fff" fill-opacity=".55" stroke="#8a1c2b" stroke-width="${sw}"/>`;
case'plant':return`<circle r="${m/2}" fill="${c}" ${st}/>`+[0,72,144,216,288].map(a=>{const ex=Math.sin(a*Math.PI/180)*m*.22,ey=-Math.cos(a*Math.PI/180)*m*.22;return`<ellipse cx="${ex}" cy="${ey}" rx="${m*.14}" ry="${m*.08}" transform="rotate(${a+90} ${ex} ${ey})" fill="#2f7d45"/>`}).join('');
case'tv':return hit+R(x,y,W,H,c)+R(x+W*.08,y,W*.84,H*.3,'#1e1e1e');
case'fridge':return hit+R(x,y,W,H,c,`rx="${m*.05}"`)+D(x,y,W,H*.12)+Ln(x+W*.15,-y-H*.15,-x-W*.15,-y-H*.15);
case'lplat':return hit+`<path d="M${x} ${y}H${-x}V${-y}H${-x-2}V${y+2}H${x}Z" fill="${c}" ${st}/>`;
case'rug':return hit+R(x,y,W,H,c)+`<rect x="${x+m*.08}" y="${y+m*.08}" width="${W-m*.16}" height="${H-m*.16}" fill="none" ${st} stroke-dasharray="${3/k} ${3/k}"/>`;
case'fan':return`<circle r="${m/2}" fill="transparent"/><circle r="${m*.08}" fill="${c}" ${st}/>`+[0,120,240].map(a=>`<path d="M0 0L${Math.sin(a*Math.PI/180)*m*.48} ${-Math.cos(a*Math.PI/180)*m*.48}" stroke="${c}" stroke-width="${m*.12}" stroke-linecap="round"/>`).join('');
case'light':return`<circle r="${m/2}" fill="${c}" ${st}/>`+Ln(x,y,-x,-y)+Ln(-x,y,x,-y);
case'ac':return hit+R(x,y,W,H,c,`rx="${m*.2}"`)+Ln(x+W*.1,-y-H*.3,-x-W*.1,-y-H*.3);
case'aqua':return hit+R(x,y,W,H,c)+`<path d="M${-W*.15} 0q${W*.1} ${-H*.25} ${W*.25} 0q${-W*.15} ${H*.25} ${-W*.25} 0z" fill="#ff9800"/>`;
case'tank':return`<circle r="${m/2}" fill="${c}" ${st}/><circle r="${m*.15}" fill="none" ${st}/>`;
case'car':return hit+R(x,y,W,H,c,`rx="${m*.25}"`)+R(x+W*.12,y+H*.22,W*.76,H*.18,'#546e7a',`rx="${m*.08}"`)+R(x+W*.12,-y-H*.3,W*.76,H*.14,'#546e7a',`rx="${m*.08}"`);
case'sock':return hit+R(x,y,W,H,c,`rx="${m*.15}"`)+`<circle cx="${-W*.18}" cy="0" r="${m*.12}" fill="${P.line}"/><circle cx="${W*.18}" cy="0" r="${m*.12}" fill="${P.line}"/>`;
case'valve':return`<circle r="${m/2}" fill="${c}" ${st}/><path d="M${-m*.3} ${-m*.25}L${m*.3} ${m*.25}V${-m*.25}L${-m*.3} ${m*.25}Z" fill="#fff"/>`;
case'trap':return`<circle r="${m/2}" fill="${c}" ${st}/>`+[-.2,0,.2].map(v=>`<line x1="${-m*.35}" y1="${v*m}" x2="${m*.35}" y2="${v*m}" stroke="#fff" stroke-width="${1.2/k}"/>`).join('');
default:return hit+R(x,y,W,H,c,`rx="${m*.04}"`)}}

export interface SymbolPalette {
  line: string;
  paper: string;
  wall: string;
}

const HEX = /^#[0-9a-f]{3,8}$/i;
/** Only plain hex colours reach the markup. */
export const safeColour = (c: string | undefined, fallback = '#cfd8dc'): string => (c && HEX.test(c) ? c : fallback);

/**
 * SVG markup for a furniture symbol of kind `draw`, `w` wide and `d` deep in feet,
 * centred on 0,0 with its front towards +y. `pxPerFt` keeps line widths near 1 px.
 */
export function symbolMarkup(draw: string, w: number, d: number, colour: string, pxPerFt: number, pal: SymbolPalette): string {
  if (![w, d, pxPerFt].every((n) => Number.isFinite(n) && n > 0)) return '';
  return shape(draw, w, d, safeColour(colour), pxPerFt, pal);
}
