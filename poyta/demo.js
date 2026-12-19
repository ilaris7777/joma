const $=id=>document.getElementById(id);
const names=['Ilari','Omaquu','Nirmo','Minttu','Jere','Lumi','Paju','Matti','Helmi','Pate','Aino','Sisu','Otso','Nova'];
const choices=['piimä','kossupiimä','olut','glögi','lonkero','kossu','kahvi','gin tonic','piimäkossu','punaviini','mojito','neipa','vesi'];
const done=new Set();
const bar=JomaPoyta.luo($('room'),{onToggle(id,state){
 if(state)done.add(id);else done.delete(id);
 bar.kuittaa(id,state);
}});
function table(value) {
 const n=Math.max(1,Math.min(2000,Math.floor(+value)||1));
 $('count').value=n;
 const list=Array.from({length:n},(_,i)=>({id:String(i),name:names[i]||'Pelaaja '+(i+1),drinkName:choices[i],done:done.has(String(i))}));
 bar.aseta(list,{cap:+$('cap').value});
 for(const b of document.querySelectorAll('.presets button'))b.setAttribute('aria-pressed',+b.textContent===n);
}
$('settings').onsubmit=e=>{e.preventDefault();table($('count').value);};
$('count').onchange=$('cap').onchange=()=>table($('count').value);
$('more').onclick=()=>table(+$('count').value+1);
$('less').onclick=()=>table(+$('count').value-1);
for(const button of document.querySelectorAll('.presets button'))button.onclick=()=>table(button.textContent);
$('toggle').onclick=()=>{
 const hidden=document.body.classList.toggle('clean');
 $('toggle').textContent=hidden?'Näytä säädöt':'Piilota säädöt';
 $('toggle').setAttribute('aria-pressed',hidden);
};
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='ArrowRight')bar.sivulle(bar.tieto().page+1);
 if(e.key==='ArrowLeft')bar.sivulle(bar.tieto().page-1);
 if(e.key==='Escape'&&document.body.classList.contains('clean'))$('toggle').click();
});
table($('count').value);
