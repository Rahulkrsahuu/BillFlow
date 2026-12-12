const crypto=require('node:crypto');
const MAX=1_000_000_000_000;
const states=new Set(['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','26','27','29','30','31','32','33','34','35','36','37','38']);
const ut=new Set(['04','26','31','35','38']);
const whole=new Set(['pcs','box','pack']);
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function integer(v,label,max=MAX){if(!Number.isSafeInteger(v)||v<0||v>max)fail('Invalid '+label);return v;}
function round(n,d){return Number((n+d/2n)/d);}
function mul(a,b,d){return round(BigInt(a)*BigInt(b),BigInt(d));}
function string(v,label,max){if(v===undefined)return '';if(typeof v!=='string'||v.trim().length>max)fail('Invalid '+label);return v.trim();}
function quote(cart,products,store,input={}){
 if(!cart?.lines?.length)fail('Cart is empty',409);
 if(input.revision!==cart.revision)fail('Cart changed. Refresh and review.',409);
 const tax=store.taxSettings||{}, regular=tax.registrationType==='regular', inclusive=tax.pricingType!=='exclusive';
 const origin=regular?String(tax.gstin||'').slice(0,2):'';
 const place=string(input.placeOfSupply,'place of supply',2)||origin;
 if(regular&&(!states.has(origin)||!states.has(place)))fail('Configure GSTIN and a valid place-of-supply state code.');
 const mode=!regular?'none':place!==origin?'igst':ut.has(origin)?'utgst':'sgst';
 const discounts=input.lineDiscounts??{};if(!discounts||typeof discounts!=='object'||Array.isArray(discounts))fail('Invalid line discounts');
 const ids=new Set(cart.lines.map(l=>String(l.productId)));if(Object.keys(discounts).some(id=>!ids.has(id)))fail('Cart changed. Review discounts.',409);
 const map=new Map(products.map(p=>[String(p._id),p]));
 const lines=cart.lines.map(l=>{const id=String(l.productId),p=map.get(id);if(!p||!p.isActive||p.stockMilli<l.quantityMilli)fail('Product unavailable or insufficient stock: '+l.name,409);
 const qty=integer(l.quantityMilli,'quantity');if(!qty||whole.has(p.unit)&&qty%1000)fail('Invalid product quantity');
 const price=integer(p.sellingPricePaise,'price');const gross=integer(mul(price,qty,1000),'line value');const discount=integer(discounts[id]??0,'line discount');if(discount>gross)fail('Discount exceeds product value');
 const rate=regular?integer(p.taxRateBp??0,'tax rate',10000):0;
 return {productId:id,name:p.name,barcode:p.barcode,sku:p.sku,hsn:p.hsn||'',unit:p.unit,quantityMilli:qty,sellingPricePaise:price,taxRateBp:rate,grossPaise:gross,lineDiscountPaise:discount,remaining:gross-discount};});
 const gross=integer(lines.reduce((s,l)=>s+l.grossPaise,0),'subtotal');const lineDiscount=lines.reduce((s,l)=>s+l.lineDiscountPaise,0);const base=gross-lineDiscount;
 const billDiscount=integer(input.billDiscountPaise??0,'bill discount');if(billDiscount>base)fail('Bill discount exceeds subtotal');
 // Allocate exactly using cumulative integer division, preserving the final paise.
 let running=0, allocated=0;for(const l of lines){running+=l.remaining;const next=base?Number(BigInt(billDiscount)*BigInt(running)/BigInt(base)):0;l.billDiscountPaise=next-allocated;allocated=next;const net=l.remaining-l.billDiscountPaise;delete l.remaining;
 l.taxablePaise=regular&&inclusive?mul(net,10000,10000+l.taxRateBp):net;
 l.taxPaise=regular?(inclusive?net-l.taxablePaise:mul(net,l.taxRateBp,10000)):0;
 l.igstPaise=mode==='igst'?l.taxPaise:0;l.cgstPaise=['sgst','utgst'].includes(mode)?Math.floor(l.taxPaise/2):0;l.sgstPaise=mode==='sgst'?l.taxPaise-l.cgstPaise:0;l.utgstPaise=mode==='utgst'?l.taxPaise-l.cgstPaise:0;l.totalPaise=l.taxablePaise+l.taxPaise;
 }
 const sum=k=>lines.reduce((s,l)=>s+l[k],0);const beforeRound=integer(sum('totalPaise'),'total');const total=store.invoiceSettings?.roundOff?mul(beforeRound,1,100)*100:beforeRound;
 const result={cartId:String(cart._id),revision:cart.revision,registrationType:tax.registrationType||'none',pricingType:inclusive?'inclusive':'exclusive',placeOfSupply:place,taxMode:mode,lines,subtotalPaise:gross,lineDiscountPaise:lineDiscount,billDiscountPaise:billDiscount,discountPaise:lineDiscount+billDiscount,taxablePaise:sum('taxablePaise'),taxPaise:sum('taxPaise'),cgstPaise:sum('cgstPaise'),sgstPaise:sum('sgstPaise'),utgstPaise:sum('utgstPaise'),igstPaise:sum('igstPaise'),roundOffPaise:total-beforeRound,totalPaise:total};
 result.quoteToken=crypto.createHash('sha256').update(JSON.stringify([String(store._id),String(store.updatedAt),result])).digest('hex');return result;
}
function payments(input,total,settings={}){
 if(!Array.isArray(input)||input.length>3)fail('Invalid payment methods');const seen=new Set();let paid=0;const rows=input.map(p=>{if(!p||!['cash','upi','card'].includes(p.method)||seen.has(p.method)||!(settings[p.method]??(p.method!=='card')))fail('Payment method unavailable or duplicated');seen.add(p.method);const amountPaise=integer(p.amountPaise,'payment');if(!amountPaise)fail('Payment amount must be positive');const tenderedPaise=p.method==='cash'?integer(p.tenderedPaise??amountPaise,'cash received'):amountPaise;if(tenderedPaise<amountPaise)fail('Cash received is insufficient');paid+=amountPaise;return {method:p.method,amountPaise,tenderedPaise,changePaise:tenderedPaise-amountPaise,reference:string(p.reference,'payment reference',100)};});if(paid!==total)fail('Payments must equal the bill total');return rows;
}
function customer(v={}){if(!v||typeof v!=='object'||Array.isArray(v))fail('Invalid customer');const gstin=string(v.gstin,'customer GSTIN',15).toUpperCase();if(gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))fail('Invalid customer GSTIN format');return {name:string(v.name,'customer name',120),phone:string(v.phone,'phone',25),address:string(v.address,'address',500),gstin};}
function fiscalYear(date){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'numeric'}).formatToParts(date);const y=Number(parts.find(p=>p.type==='year').value),m=Number(parts.find(p=>p.type==='month').value);return m>=4?y:y-1;}
function invoiceNumber(prefix,year,seq){prefix=prefix||'INV';if(!/^[A-Za-z0-9-]{1,8}$/.test(prefix))fail('Invalid invoice prefix');const suffix=String(year).slice(-2);const n=String(seq).padStart(4,'0');const result=`${prefix}/${suffix}/${n}`;if(result.length>16)fail('Invoice series exhausted. Configure a shorter prefix.',409);return result;}
module.exports={quote,payments,customer,fiscalYear,invoiceNumber,fail};
