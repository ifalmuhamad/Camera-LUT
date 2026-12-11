// @ts-nocheck
let selectedLut = 'cinematic';
let isProcessing = false;

function selectCard(card) {
  if (isProcessing) return;
  document.querySelectorAll('.lut-card').forEach(c => c.classList.remove('active'));
  card.classList.add('active');
  selectedLut = card.dataset.lut;
}

// ==========================================
// 1. NIGHT CINEMATIC PRO
// ==========================================
function transformCinematic(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const smooth=(x)=>{x=clamp(x);return x*x*(3-2*x);};
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  const c=x=>0.72*x+0.28*smooth(x);
  r=c(r);g=c(g);b=c(b);

  let L=lum(r,g,b);
  const sh=Math.pow(clamp(1-L*2.6),1.4);
  r+=0.014*sh*(1-r); g+=0.010*sh*(1-g); b+=0.058*sh*(1-b);
  const teal=clamp((0.32-L)*3.2)*clamp(L*5);
  r-=0.012*teal*r;

  L=lum(r,g,b);
  const hi=Math.pow(clamp((L-0.34)*2.3),1.25);
  r+=0.105*hi*(1-r); g+=0.060*hi*(1-g); b-=0.042*hi*b;

  L=lum(r,g,b);
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  const sat=(mx-mn)/(mx+1e-6);
  const vib=0.13*Math.pow(1-sat,1.4);
  r=L+(r-L)*(1+vib); g=L+(g-L)*(1+vib*0.85); b=L+(b-L)*(1+vib*1.15);

  const L2=lum(r,g,b);
  const ds=0.20*Math.pow(clamp(1-L2*4),2);
  r=L2+(r-L2)*(1-ds); g=L2+(g-L2)*(1-ds); b=L2+(b-L2)*(1-ds);

  const shoulder=(x,k=0.65)=>{x=clamp(x);if(x<=k)return x;const t=(x-k)/(1-k);return k+(1-k)*(1-Math.pow(1-t,1.8));};
  return [shoulder(r),shoulder(g),shoulder(b)];
}

// ==========================================
// 2. IPHONE NATURAL
// ==========================================
function transformIphone(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  const hdr=(x)=>{
    x=clamp(x); x=0.03+x*0.97;
    if(x>0.7){ const t=(x-0.7)/0.3; x=0.7+0.3*(1-Math.pow(1-t,2.0)); }
    return x;
  };
  
  r=hdr(r); g=hdr(g); b=hdr(b);
  let L=lum(r,g,b);

  const shadowMask=Math.pow(clamp(1-L*2.0),1.5);
  r-=0.008*shadowMask; g+=0.002*shadowMask; b+=0.012*shadowMask;

  const hiMask=Math.pow(clamp((L-0.6)*2.5),1.2);
  r-=0.025*hiMask; g-=0.010*hiMask;

  if(r>g&&g>b&&L>0.2&&L<0.8){
    const skinMask=clamp((r-b)*3.0)*clamp(1.0-Math.abs(L-0.5)*2.0);
    r-=0.010*skinMask*(r-L); g-=0.005*skinMask*(g-L);
  }

  L=lum(r,g,b);
  const sat=1.08;
  r=L+(r-L)*sat; g=L+(g-L)*sat; b=L+(b-L)*sat;

  const L2=lum(r,g,b);
  const desat=0.25*Math.pow(clamp(1-L2*3.0),2);
  r=L2+(r-L2)*(1-desat); g=L2+(g-L2)*(1-desat); b=L2+(b-L2)*(1-desat);

  return [clamp(r),clamp(g),clamp(b)];
}

// ==========================================
// 3. UNIVERSAL CRISP
// ==========================================
function transformCrisp(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  
  const clarity = (x) => {
    x = clamp(x); const pivot = 0.5; const contrast = 1.30;
    let val = pivot + (x - pivot) * contrast;
    if (val > 0.85) { const t = (val - 0.85) / 0.15; val = 0.85 + 0.15 * (1 - Math.pow(1 - t, 2.0)); }
    if (val < 0.15) { const t = val / 0.15; val = 0.15 * (t * t * (3 - 2 * t)); }
    return clamp(val);
  };

  r = clarity(r); g = clarity(g); b = clarity(b);
  let L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sat = 1.12;
  r = L + (r - L) * sat; g = L + (g - L) * sat; b = L + (b - L) * sat;
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 4. HUMAN EYE PERCEPTION
// ==========================================
function transformHuman(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  const logCurve = (x) => {
    x = clamp(x);
    const adapted = Math.log1p(x * 4.0) / Math.log1p(4.0); 
    const rolloff = adapted > 0.75 ? 0.75 + 0.25 * (1 - Math.exp(-(adapted - 0.75) * 4)) : adapted;
    return clamp(rolloff);
  };

  r = logCurve(r); g = logCurve(g); b = logCurve(b);
  let L = lum(r,g,b);
  const sat = 0.98; 
  r = L + (r - L) * sat; g = L + (g - L) * sat; b = L + (b - L) * sat;

  L = lum(r,g,b);
  const midtone = clamp(1.0 - Math.abs(L - 0.5) * 2.0);
  const pop = 0.04 * midtone;
  r += (r - L) * pop; g += (g - L) * pop; b += (b - L) * pop;
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 5. CYBERPUNK NEON
// ==========================================
function transformCyberpunk(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  const c = (x) => clamp((x - 0.5) * 1.4 + 0.5);
  r=c(r); g=c(g); b=c(b);
  
  let L = lum(r,g,b);
  const sh = Math.pow(clamp(1 - L * 2.5), 1.5);
  r -= 0.05 * sh; g += 0.02 * sh; b += 0.15 * sh;
  
  L = lum(r,g,b);
  const hi = Math.pow(clamp((L - 0.4) * 2), 1.2);
  r += 0.12 * hi; g -= 0.08 * hi; b += 0.05 * hi;
  
  L = lum(r,g,b);
  r = L + (r - L) * 1.3; g = L + (g - L) * 1.2; b = L + (b - L) * 1.3;
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 6. GOLDEN HOUR SUNSET
// ==========================================
function transformSunset(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  let L = lum(r,g,b);
  r += 0.08 * (1 - r); 
  g += 0.03 * (1 - g);
  b -= 0.06 * b;
  
  const hi = Math.pow(clamp((L - 0.3) * 1.5), 1.2);
  r += 0.10 * hi; g += 0.02 * hi; b -= 0.08 * hi;
  
  const sh = Math.pow(clamp(1 - L * 2), 1.5);
  r += 0.02 * sh; b += 0.05 * sh;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 7. LUSH GREENERY
// ==========================================
function transformGreenery(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  
  const isGreen = clamp((g - r) * 3) * clamp((g - b) * 3);
  g += 0.12 * isGreen * (1 - g);
  r -= 0.03 * isGreen * r;
  
  const c = (x) => clamp((x - 0.5) * 1.1 + 0.5);
  r=c(r); g=c(g); b=c(b);
  
  let L = 0.2126*r + 0.7152*g + 0.0722*b;
  const hi = clamp((L - 0.7) * 3);
  r += 0.02 * hi; g += 0.02 * hi; b += 0.02 * hi;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 8. PASTEL DREAM
// ==========================================
function transformPastel(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  
  const lift = (x) => 0.12 + x * 0.80;
  r = lift(r); g = lift(g); b = lift(b);
  
  r += 0.02; b += 0.03; 
  
  let L = 0.2126*r + 0.7152*g + 0.0722*b;
  r = L + (r - L) * 0.85; g = L + (g - L) * 0.85; b = L + (b - L) * 0.85;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 9. CLEAR SKY BLUE
// ==========================================
function transformSky(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  let L = lum(r,g,b);
  const hi = clamp((L - 0.4) * 2);
  b += 0.10 * hi * (1 - b);
  g += 0.03 * hi * (1 - g);
  
  const c = (x) => clamp((x - 0.5) * 1.15 + 0.5);
  r=c(r); g=c(g); b=c(b);
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 10. MOODY FOREST
// ==========================================
function transformForest(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  const c = (x) => clamp(x * 0.85);
  r=c(r); g=c(g); b=c(b);
  
  let L = lum(r,g,b);
  const sh = Math.pow(clamp(1 - L * 2.5), 1.5);
  r -= 0.04 * sh; g += 0.01 * sh; b += 0.05 * sh;
  
  r -= 0.05;
  
  L = lum(r,g,b);
  r = L + (r - L) * 0.9; g = L + (g - L) * 0.9; b = L + (b - L) * 0.9;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 11. TEAL & ORANGE
// ==========================================
function transformTealOrange(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  let L = lum(r,g,b);
  const sh = Math.pow(clamp(1 - L * 2), 1.5);
  r -= 0.06 * sh; b += 0.08 * sh;
  
  const hi = Math.pow(clamp((L - 0.3) * 1.8), 1.2);
  r += 0.10 * hi; g += 0.04 * hi; b -= 0.08 * hi;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 12. VINTAGE FILM
// ==========================================
function transformVintage(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  
  const curve = (x) => 0.1 + x * 0.85;
  r = curve(r); g = curve(g); b = curve(b);
  
  r += 0.04; g += 0.02;
  
  let L = 0.2126*r + 0.7152*g + 0.0722*b;
  r = L + (r - L) * 0.8; g = L + (g - L) * 0.8; b = L + (b - L) * 0.8;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 13. FADED MATTE
// ==========================================
function transformMatte(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  
  const matte = (x) => 0.15 + x * 0.75;
  r = matte(r); g = matte(g); b = matte(b);
  
  let L = 0.2126*r + 0.7152*g + 0.0722*b;
  r = L + (r - L) * 0.9; g = L + (g - L) * 0.9; b = L + (b - L) * 0.9;
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// 14. WARM PORTRAIT
// ==========================================
function transformWarm(r,g,b){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const lum=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
  
  r += 0.05 * (1 - r);
  b -= 0.03 * b;
  
  let L = lum(r,g,b);
  if(r > g && g > b && L > 0.2 && L < 0.9) {
    const skin = clamp((r - b) * 3);
    r += 0.02 * skin; g += 0.01 * skin;
    b += 0.02 * skin;
  }
  
  const c = (x) => clamp((x - 0.5) * 1.05 + 0.5);
  r=c(r); g=c(g); b=c(b);
  
  return [clamp(r), clamp(g), clamp(b)];
}

// ==========================================
// GENERATOR FILE CUBE (Proses Download)
// ==========================================
async function generateLUT() {
  if (isProcessing) return;
  isProcessing = true;
  
  const btn = document.getElementById('downloadBtn');
  const status = document.getElementById('status');
  const size = parseInt(document.getElementById('size').value, 10);
  
  btn.disabled = true;
  btn.textContent = 'Processing...';
  status.textContent = 'Preparing data...';
  
  try {
    const total = size * size * size;
    const d = size - 1;
    
    const lutMap = {
      'cinematic': { title: 'Night Cinematic Pro', file: 'NightCinematicPro', fn: transformCinematic },
      'iphone': { title: 'iPhone Night Mode', file: 'iPhoneNightMode', fn: transformIphone },
      'crisp': { title: 'Universal Crisp & Clear', file: 'UniversalCrisp', fn: transformCrisp },
      'human': { title: 'Human Eye Perception', file: 'HumanEyePerception', fn: transformHuman },
      'cyberpunk': { title: 'Cyberpunk Neon', file: 'CyberpunkNeon', fn: transformCyberpunk },
      'sunset': { title: 'Golden Hour Sunset', file: 'GoldenHourSunset', fn: transformSunset },
      'greenery': { title: 'Lush Greenery', file: 'LushGreenery', fn: transformGreenery },
      'pastel': { title: 'Pastel Dream', file: 'PastelDream', fn: transformPastel },
      'sky': { title: 'Clear Sky Blue', file: 'ClearSkyBlue', fn: transformSky },
      'forest': { title: 'Moody Forest', file: 'MoodyForest', fn: transformForest },
      'tealorange': { title: 'Teal & Orange', file: 'TealAndOrange', fn: transformTealOrange },
      'vintage': { title: 'Vintage Film', file: 'VintageFilm', fn: transformVintage },
      'matte': { title: 'Faded Matte', file: 'FadedMatte', fn: transformMatte },
      'warm': { title: 'Warm Portrait', file: 'WarmPortrait', fn: transformWarm }
    };
    
    const selected = lutMap[selectedLut] || lutMap['cinematic'];
    
    const header = [
      `TITLE "${selected.title}"`, '',
      `LUT_3D_SIZE ${size}`,
      'DOMAIN_MIN 0.0 0.0 0.0',
      'DOMAIN_MAX 1.0 1.0 1.0', ''
    ];
    
    const rows = new Array(total);
    let idx = 0;

    for (let bi = 0; bi < size; bi++) {
      const B = bi / d;
      for (let gi = 0; gi < size; gi++) {
        const G = gi / d;
        for (let ri = 0; ri < size; ri++) {
          const R = ri / d;
          const [rr, gg, bb] = selected.fn(R, G, B);
          rows[idx++] = rr.toFixed(6) + ' ' + gg.toFixed(6) + ' ' + bb.toFixed(6);
        }
      }
      
      if (size === 64 && bi % 8 === 0) {
        status.textContent = `Processing... ${Math.round((bi + 1) / size * 100)}%`;
        await new Promise(r => setTimeout(r, 0));
      }
    }

    status.textContent = 'Generating file...';
    await new Promise(r => setTimeout(r, 50));

    const blob = new Blob([header.join('\n') + '\n' + rows.join('\n') + '\n'], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected.file}_${size}.cube`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    
    status.textContent = '✓ Downloaded successfully!';
  } catch (error) {
    status.textContent = 'Error: ' + error.message;
  } finally {
    isProcessing = false;
    btn.disabled = false;
    btn.textContent = 'Download .CUBE';
  }
}

// Menjalankan fungsi saat tombol diklik
document.getElementById('downloadBtn').addEventListener('click', generateLUT);