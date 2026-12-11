(function(){
"use strict";
var $=function(i){return document.getElementById(i)};
function num(v){var n=parseFloat(String(v).replace(/[$,\s]/g,''));return isFinite(n)?n:NaN}
function money(n){return n.toLocaleString('en-US',{style:'currency',currency:'USD'})}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function lines(t){return String(t).split(/\r?\n/).map(function(s){return s.trim()}).filter(Boolean)}
function bind(ids,fn){ids.forEach(function(i){var e=$(i);if(e){e.addEventListener('input',fn);e.addEventListener('change',fn)}});fn()}
function msg(t,cls){var r=$('res');r.className='res'+(cls?' '+cls:'');r.innerHTML=t}
var kind=document.body.getAttribute('data-tool');

if(kind==='dues'){
 var calc=function(){
  var b=num($('budget').value),r=num($('reserve').value||0),mode=$('mode').value;
  $('sharesbox').style.display=mode==='shares'?'block':'none';
  $('unitsbox').style.display=mode==='equal'?'block':'none';
  if(!(b>=0)||!(r>=0)){return msg('Enter the yearly budget as a number.','warn')}
  var total=b+r,cents=Math.round(total*100),sh;
  if(mode==='equal'){var n=Math.floor(num($('units').value));if(!(n>=1)){return msg('Enter the number of units.','warn')}sh=[];for(var i=0;i<n;i++)sh.push(1)}
  else{sh=lines($('shares').value).map(function(l){var p=l.split(/[,\t]/);return num(p[p.length-1])});
   if(!sh.length){return msg('Enter one share per line, such as each unit&rsquo;s square feet.','warn')}
   if(sh.some(function(x){return !(x>0)})){return msg('Every line needs a number above zero.','warn')}}
  var sum=sh.reduce(function(a,c){return a+c},0),yr=sh.map(function(s){return Math.floor(cents*s/sum)});
  var left=cents-yr.reduce(function(a,c){return a+c},0);
  for(var k=0;k<left;k++)yr[k%yr.length]++; // spread leftover cents so the total matches exactly
  var mo=yr.map(function(c){return c/100/12});
  var h='<b>'+money(total)+' a year across '+sh.length+' unit'+(sh.length>1?'s':'')+' = '+money(total/12)+' a month in all</b>';
  if(mode==='equal'){h+='Each unit pays about <b style="display:inline">'+money(mo[0])+'</b> a month ('+money(yr[0]/100)+' a year).'}
  else{h+='<table class="plans"><tr><th>Unit</th><th>Share</th><th>Per month</th><th>Per year</th></tr>';
   sh.forEach(function(s,i){h+='<tr><td>'+(i+1)+'</td><td>'+(s/sum*100).toFixed(2)+'%</td><td>'+money(mo[i])+'</td><td>'+money(yr[i]/100)+'</td></tr>'});h+='</table>'}
  msg(h);
 };
 bind(['budget','reserve','mode','units','shares'],calc);
}

if(kind==='reserve'){
 var calc2=function(){
  var bal=num($('balance').value||0),rows=lines($('comps').value),cost=0,annual=0,funded=0,bad=0,ok=0,list='';
  if(!(bal>=0)){return msg('Enter the current reserve balance as a number, or 0.','warn')}
  rows.forEach(function(l){var p=l.split(',').map(function(x){return x.trim()});
   var c=num(p[1]),life=num(p[2]),left=num(p[3]);
   if(p.length<4||!(c>=0)||!(life>0)||!(left>=0)||left>life){bad++;return}
   ok++;cost+=c;annual+=c/life;funded+=c*(life-left)/life;
   list+='<tr><td>'+esc(p[0])+'</td><td>'+money(c)+'</td><td>'+money(c/life)+'</td></tr>'});
  if(!ok){return msg('Add one component per line: name, cost, useful life in years, years left. Example: <code>Roof, 120000, 20, 8</code>','warn')}
  var u=Math.floor(num($('units').value||0)),pct=funded>0?bal/funded*100:NaN;
  var h='<b>Set aside about '+money(annual)+' a year</b>';
  if(u>=1)h+='That is about '+money(annual/u/12)+' per unit per month across '+u+' units.<br>';
  h+='Fully funded balance today: '+money(funded)+'. Your balance: '+money(bal)+(isFinite(pct)?' ('+pct.toFixed(0)+'% funded)':'')+'.';
  if(isFinite(pct)&&bal<funded)h+=' Shortfall: '+money(funded-bal)+'.';
  h+='<table class="plans"><tr><th>Component</th><th>Cost</th><th>Per year</th></tr>'+list+'</table>';
  if(bad)h+='<span class="fine">'+bad+' line'+(bad>1?'s were':' was')+' skipped: each needs name, cost, life and years left, and years left can&rsquo;t be more than the life.</span>';
  msg(h);
 };
 bind(['balance','comps','units'],calc2);
}

if(kind==='latefee'){
 var calc3=function(){
  var amt=num($('amount').value),grace=Math.floor(num($('grace').value||0)),fee=num($('fee').value),cap=num($('cap').value||''),mode=$('mode').value;
  $('feelab').textContent=mode==='pct'?'Fee (% of the amount due, each period)':'Fee ($)';
  var d1=$('due').value,d2=$('asof').value;
  if(!d1||!d2||!(amt>=0)||!(fee>=0)||!(grace>=0)){return msg('Fill in the amount, the dates and the fee.','warn')}
  var days=Math.round((Date.parse(d2)-Date.parse(d1))/864e5)-grace;
  if(days<=0){return msg('<b>No late fee yet</b>The payment is not past the grace period.','ok')}
  var periods=mode==='once'?1:1+Math.floor((days-1)/30);
  var each=mode==='pct'?amt*fee/100:fee,total=each*periods,capped=false;
  if(cap>0&&total>cap){total=cap;capped=true}
  msg('<b>Late fees: '+money(total)+'</b>'+days+' day'+(days>1?'s':'')+' past the grace period, '+periods+' fee period'+(periods>1?'s':'')+' at '+money(each)+' each'+(capped?', limited by your cap':'')+'.<br>Amount plus fees: '+money(amt+total)+'.','bad');
 };
 var t=new Date(),iso=function(d){return d.toISOString().slice(0,10)};
 $('asof').value=iso(t);
 bind(['amount','due','asof','grace','fee','cap','mode'],calc3);
}
})();
